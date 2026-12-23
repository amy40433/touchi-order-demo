import { createHash, randomUUID } from 'node:crypto'
import { fail, taiwanDate } from './checkout.js'

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i
const cleanJson = value => JSON.parse(JSON.stringify(value))
const orderRef = (db, id) => db.doc(`orders/${id}`)
export const validId = id => typeof id === 'string' && uuid.test(id)
export function requestHash(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex')
}
function numberFor(date, sequence) {
  const [year, month, day] = date.split('-')
  return `TC${String(Number(year) % 1000).padStart(3, '0')}${month}${day}${String(sequence).padStart(3, '0')}`
}

async function allocate(tx, db, date) {
  const ref = db.doc(`orderCounters/${date}`)
  const snap = await tx.get(ref)
  const sequence = (snap.exists ? Number(snap.data().lastSequence) : 0) + 1
  if (!Number.isInteger(sequence) || sequence > 999) fail('今日訂單編號已達上限，請聯絡店家', 503)
  tx.set(ref, { lastSequence: sequence })
  return numberFor(date, sequence)
}

export async function createWebOrder(db, order, requestId, fingerprint) {
  if (!validId(requestId)) fail('缺少有效的送單識別碼')
  const id = randomUUID()
  const now = new Date()
  return db.runTransaction(async tx => {
    const key = db.doc(`checkoutRequests/${requestId}`)
    const previous = await tx.get(key)
    if (previous.exists) {
      if (previous.data().fingerprint !== fingerprint) fail('送單識別碼已使用', 409)
      return previous.data().result
    }
    const publicNumber = await allocate(tx, db, taiwanDate(now))
    const result = { public_number: publicNumber, total: order.total, shipping_pending: order.shippingPending }
    const record = cleanJson({ ...order, id: publicNumber, _dbId: id, _version: 1, createdAt: now.toISOString() })
    tx.set(orderRef(db, id), record)
    tx.set(key, { fingerprint, result })
    return result
  })
}

export async function findCheckout(db, requestId, fingerprint) {
  if (!validId(requestId)) fail('缺少有效的送單識別碼')
  const snap = await db.doc(`checkoutRequests/${requestId}`).get()
  if (!snap.exists) return null
  if (snap.data().fingerprint !== fingerprint) fail('送單識別碼已使用', 409)
  return snap.data().result
}

export async function saveAdminOrder(db, input, newId) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail('訂單格式不正確')
  if (Buffer.byteLength(JSON.stringify(input), 'utf8') > 150000) fail('訂單資料過大')
  const existing = Boolean(input._dbId)
  const id = existing ? input._dbId : newId
  if (!validId(id)) fail('訂單識別碼無效')
  if (!['pending','confirmed','shipped'].includes(input.orderStatus) ||
      !['unpaid','paid','refunded'].includes(input.paymentStatus)) fail('訂單狀態無效')
  return db.runTransaction(async tx => {
    const ref = orderRef(db, id)
    const snap = await tx.get(ref)
    if (existing && !snap.exists) fail('此訂單已被刪除，請重新載入', 404)
    // 同一筆新增請求重試時沿用已建立的訂單。
    if (!existing && snap.exists) return snap.data()
    if (existing && Number(input._version || 0) !== Number(snap.data()._version || 0)) {
      fail('此訂單已被其他人修改，請重新載入後再編輯', 409)
    }
    const old = snap.exists ? snap.data() : null
    const now = new Date()
    const publicNumber = old?.id || await allocate(tx, db, taiwanDate(now))
    const record = cleanJson({
      ...input, id: publicNumber, _dbId: id, _version: (old?._version || 0) + 1,
      createdAt: old?.createdAt || now.toISOString(), updatedAt: now.toISOString(),
    })
    tx.set(ref, record)
    return record
  })
}

export async function deleteAdminOrder(db, id, version) {
  if (!validId(id)) fail('訂單識別碼無效')
  await db.runTransaction(async tx => {
    const ref = orderRef(db, id)
    const snap = await tx.get(ref)
    if (!snap.exists) fail('訂單不存在', 404)
    if (Number(version || 0) !== Number(snap.data()._version || 0)) fail('訂單已變更，請重新載入', 409)
    tx.delete(ref)
  })
}
