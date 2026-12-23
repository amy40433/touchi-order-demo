import { randomUUID } from 'node:crypto'
import { fail } from './checkout.js'

export const SETTING_FIELDS = [
  'products', 'categories', 'sizes', 'dates', 'candles', 'paymentMethods',
  'paymentInstructionsTitle', 'paymentInstructionsText', 'followupTitle',
  'followupText', 'discountOrder', 'shippingRules', 'promoRules',
  'platePrice', 'plateMax', 'addonGroups', 'steps', 'fields',
]
const PUBLIC_FIELDS = SETTING_FIELDS
const MAX_BYTES = 5 * 1024 * 1024
const CHUNK_BYTES = 350000
const manifestRef = db => db.doc('settings/site')
const chunkRef = (db, revision, index) => db.doc(`settingChunks/${revision}-${index}`)
let cachedSettings = null

export function validateSettings(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail('設定格式不正確')
  const settings = Object.fromEntries(SETTING_FIELDS.filter(k => Object.hasOwn(input, k)).map(k => [k, input[k]]))
  for (const field of ['products','categories','sizes','dates','paymentMethods','shippingRules','promoRules','addonGroups','steps','fields']) {
    if (!Array.isArray(settings[field])) fail(`設定欄位 ${field} 格式不正確`)
  }
  if (Buffer.byteLength(JSON.stringify(settings), 'utf8') > MAX_BYTES) fail('設定超過 5 MB，請先縮小圖片')
  return settings
}

export function publicSettings(settings) {
  if (!settings) return null
  const result = Object.fromEntries(PUBLIC_FIELDS.filter(k => Object.hasOwn(settings, k)).map(k => [k, settings[k]]))
  result.categories = (settings.categories || []).filter(c => c.visible !== false)
  const categoryIds = new Set(result.categories.map(c => c.id))
  result.sizes = (settings.sizes || []).filter(s => s.enabled !== false)
  const sizeIds = new Set(result.sizes.map(s => s.id))
  result.products = (settings.products || []).filter(p => p.visible !== false && categoryIds.has(p.categoryId))
    .map(p => ({ ...p, variants: (p.variants || []).filter(v => v.enabled !== false && sizeIds.has(v.sizeId)) }))
  const automatic = (settings.promoRules || []).filter(r => r.enabled !== false && r.autoApply === true)
  const publicIds = new Set(automatic.map(r => r.id))
  result.promoRules = automatic.map(({ ruleConfig, ...rule }) => ({
    ...rule, code: '',
    ...(Array.isArray(rule.stackRuleIds) ? { stackRuleIds: rule.stackRuleIds.filter(id => publicIds.has(id)) } : {}),
  }))
  result.discountOrder = (settings.discountOrder || []).filter(id => publicIds.has(id))
  result.paymentMethods = (settings.paymentMethods || []).filter(m => m.enabled !== false)
    .map(({ id, title, note, type, provider, enabled, paymentImage }) => ({ id, title, note, type, provider, enabled, paymentImage }))
  result.dates = (settings.dates || []).filter(d => d.visible !== false)
  result.shippingRules = (settings.shippingRules || []).filter(r => r.visible !== false)
  result.addonGroups = (settings.addonGroups || []).filter(g => g.visible !== false)
  result.fields = (settings.fields || []).filter(f => f.visible !== false)
  return result
}

// Firestore 單一文件有大小限制。以同一交易更新分段與索引，避免讀到半套設定。
export async function readSettings(db) {
  // 每次確認版本，內容未變時可重用執行個體內已讀取的設定。
  const current = await manifestRef(db).get()
  if (!current.exists) return null
  if (cachedSettings && cachedSettings.revision === current.data().revision) return cachedSettings
  const settings = await db.runTransaction(async tx => {
    const manifest = await tx.get(manifestRef(db))
    if (!manifest.exists) return null
    const { revision, count, updatedAt } = manifest.data()
    if (!revision || !Number.isInteger(count) || count < 1 || count > 25) fail('雲端設定索引損毀', 503)
    const chunks = await tx.getAll(...Array.from({ length: count }, (_, i) => chunkRef(db, revision, i)))
    if (chunks.some(c => !c.exists)) fail('雲端設定不完整', 503)
    const bytes = Buffer.concat(chunks.map(c => Buffer.from(c.data().payload, 'base64')))
    return { value: JSON.parse(bytes.toString('utf8')), updatedAt, revision }
  })
  if (settings) cachedSettings = settings
  return settings
}

export async function writeSettings(db, input, expectedRevision) {
  const value = validateSettings(input)
  const bytes = Buffer.from(JSON.stringify(value), 'utf8')
  const revision = randomUUID()
  const chunks = []
  for (let offset = 0; offset < bytes.length; offset += CHUNK_BYTES) {
    chunks.push(bytes.subarray(offset, offset + CHUNK_BYTES).toString('base64'))
  }
  const updatedAt = new Date().toISOString()
  await db.runTransaction(async tx => {
    const old = await tx.get(manifestRef(db))
    const previous = old.exists ? old.data() : null
    if ((previous?.revision || null) !== (expectedRevision || null)) {
      fail('設定已被其他人更新，請重新載入後再儲存', 409)
    }
    if (previous?.revision && Number.isInteger(previous.count) && previous.count <= 25) {
      for (let i = 0; i < previous.count; i++) tx.delete(chunkRef(db, previous.revision, i))
    }
    chunks.forEach((payload, i) => tx.set(chunkRef(db, revision, i), { payload }))
    tx.set(manifestRef(db), { revision, count: chunks.length, updatedAt })
  })
  return { updatedAt, revision }
}
