import { onRequest } from 'firebase-functions/v2/https'
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { compute, fail } from './checkout.js'
import { publicSettings, readSettings, writeSettings } from './settings.js'
import { createWebOrder, deleteAdminOrder, findCheckout, requestHash, saveAdminOrder } from './orders.js'

initializeApp()
const db = getFirestore()
const recent = new Map()
function throttle(ip) {
  // 單一執行個體的基本節流，正式營運可另設全域防濫用機制。
  const key = String(ip || 'unknown').slice(0, 100)
  const now = Date.now()
  if (recent.size > 10000) for (const [k, v] of recent) if (v.until < now) recent.delete(k)
  if (recent.size > 20000 && !recent.has(key)) fail('請稍後再試', 429)
  const entry = recent.get(key)
  if (!entry || entry.until < now) recent.set(key, { count: 1, until: now + 60000 })
  else if (++entry.count > 60) fail('操作太頻繁，請稍後再試', 429)
}
async function requireAdmin(req) {
  const token = req.get('X-Firebase-ID-Token')
  if (!token) fail('請先登入管理後台', 401)
  let user
  try { user = await getAuth().verifyIdToken(token, true) }
  catch { fail('登入已失效，請重新登入', 401) }
  const admin = await db.doc(`admins/${user.uid}`).get()
  if (!admin.exists || admin.data()?.enabled !== true) fail('此帳號沒有管理員權限', 403)
  return user
}
async function checkout(body) {
  if (!['quote', 'create'].includes(body.action)) fail('無效的操作')
  const { requestId, ...content } = body
  const fingerprint = requestHash(content)
  if (body.action === 'create') {
    const previous = await findCheckout(db, requestId, fingerprint)
    if (previous) return previous
  }
  const settings = await readSettings(db)
  if (!settings) fail('店家尚未發布訂購設定', 503)
  const price = compute(body, settings.value, body.action === 'quote')
  if (body.action === 'quote') return {
    subtotal: price.subtotal, discount: price.discount, total: price.total,
    shipping_fee: price.shipping.fee, promo: price.result,
  }
  const order = {
    origin: 'web', name: price.customer.name, phone: price.customer.phone,
    line: price.customer.line, shipping: price.customer.shipping, date: price.customer.date,
    address: price.customer.address, note: price.customer.note, custom: price.customer.custom,
    items: price.items.map(p => ({ id:p.id, name:p.name, size:p.size, sizeId:p.sizeId, quantity:p.quantity, price:p.price })),
    addons: price.addons, addonAnswers: price.addonAnswers, giftItems: price.gifts,
    giftSelections: price.gifts.reduce((all, gift) => {
      if (!all[gift.ruleId]) all[gift.ruleId] = {}
      all[gift.ruleId][gift.name] = gift.quantity
      return all
    }, {}),
    activities: price.result.activities, promoCode: price.code,
    subtotal: price.subtotal, shippingFee: price.shipping.fee, discount: price.discount,
    total: price.total, shippingPending: price.shipping.pending === true,
    paymentMethodId: price.selectedPayment.id, paymentMethodName: price.selectedPayment.title,
    orderStatus: 'pending', paymentStatus: 'unpaid',
  }
  return createWebOrder(db, order, requestId, fingerprint)
}
async function adminOperation(body, user) {
  switch (body.action) {
    case 'whoami': return { id: user.uid, email: user.email || '' }
    case 'settings.read': return { settings: await readSettings(db) }
    case 'settings.write': return await writeSettings(db, body.settings, body.revision)
    case 'orders.list': {
      const rows = await db.collection('orders').orderBy('createdAt', 'desc').limit(500).get()
      return { orders: rows.docs.map(doc => doc.data()) }
    }
    case 'orders.save': return { order: await saveAdminOrder(db, body.order, body.newId) }
    case 'orders.delete': await deleteAdminOrder(db, body.id, body.version); return { ok: true }
    default: fail('無效的管理操作')
  }
}

export const api = onRequest({ region: 'asia-east1', maxInstances: 10, timeoutSeconds: 60, memory: '512MiB' }, async (req, res) => {
  res.set('Cache-Control', 'no-store, private')
  res.set('X-Content-Type-Options', 'nosniff')
  try {
    const path = req.path.replace(/^\/api(?=\/|$)/, '') || '/'
    if (path === '/catalog' && req.method === 'GET') {
      const settings = await readSettings(db)
      if (!settings) fail('店家尚未發布訂購設定，暫時無法下單', 503)
      return res.status(200).json({ catalog: publicSettings(settings.value) })
    }
    if (req.method !== 'POST') fail('不支援此請求', 405)
    if (!req.is('application/json') || !req.body || typeof req.body !== 'object' || Array.isArray(req.body)) fail('請求格式不正確')
    if (path === '/checkout') {
      if ((req.rawBody?.length || 0) > 30000) fail('訂單內容過大', 413)
      throttle(req.ip)
      return res.status(200).json(await checkout(req.body))
    }
    if (path === '/admin') {
      if ((req.rawBody?.length || 0) > 6 * 1024 * 1024) fail('管理資料過大', 413)
      const user = await requireAdmin(req)
      return res.status(200).json(await adminOperation(req.body, user))
    }
    fail('找不到此服務', 404)
  } catch (error) {
    const status = Number(error.status) || 500
    if (status >= 500) console.error('API error:', error.code || error.name || 'unknown')
    return res.status(status).json({ error: status === 500 ? '服務暫時無法使用，請稍後再試' : error.message })
  }
})
