// 展示版資料儲存：localStorage 只限同一瀏覽器，不是正式資料庫。
import { reactive } from 'vue'
import { products, candles, availableDates } from './shop.js'
import { shippingRules, promoRules, promoCategory } from './rules.js'

const KEY = 'touchi-admin-demo-v5' // 沿用 V5/V6 本機資料，避免更新後資料消失
const clone = (x) => JSON.parse(JSON.stringify(x))
const seed = {
  products: clone(products).map(p => ({ ...p, categoryId: 'basque', variants: [{ id: p.id + '-6', size: 6, sizeId: 'size-6', price: p.price, enabled: true }, { id: p.id + '-4', size: 4, sizeId: 'size-4', price: '', enabled: false }] })), candles: clone(candles), dates: clone(availableDates.map(d => ({ ...d, visible: true }))),
  categories: [{ id: 'basque', name: '巴斯克', hideTitle: true, visible: true }],
  sizes: [{ id: 'size-6', name: '6 吋', value: 6, enabled: true }, { id: 'size-4', name: '4 吋', value: 4, enabled: true }],
  paymentMethods: [
    { id: 'bank-transfer', title: '銀行轉帳（人工確認）', note: '訂單送出後，我們會透過 LINE 確認金額並提供匯款資訊。', enabled: true, type: 'manual', provider: 'manual' },
    { id: 'jkopay', title: '街口支付', note: '目前需先透過 LINE 與店家確認付款方式；尚未串接街口線上付款 API。', enabled: false, type: 'online', provider: 'jkopay' },
  ],
  paymentInstructionsTitle: '下一步透過 LINE 確認',
  paymentInstructionsText: '訂單送出後，我們將透過 LINE 與您聯繫，確認配送安排與最終金額，再提供付款資訊；完成付款後訂單才算成立。',
  followupTitle: '訂單後續如何確認？',
  followupText: '請務必確認您填寫的聯絡資訊正確，訂單送出後，若需要修改訂單，請透過 LINE 與我們聯繫。',
  discountOrder: [], shippingRules: clone(shippingRules), promoRules: clone(promoRules).map(r => ({ ...r, id: r.code, title: r.type === 'gift' ? '滿盒數贈' : '金額折扣', startAt: '', endAt: '' })), platePrice: 15, plateMax: 6,
  // 加購題目：前後台共用這份資料。空白價格代表不顯示價格。
  addonGroups: [
    {
      id: 'candle', title: '是否需要蠟燭？', type: 'image-radio', visible: true, required: false,
      options: clone(candles).map(c => ({ ...c, price: c.id === 'none' ? '' : String(c.price), visible: true }))
    },
    {
      id: 'plates', title: '是否加購餐盤？', type: 'select-quantity', unitPrice: '15', maxQuantity: 20, visible: true, required: false,
      options: Array.from({ length: 7 }, (_, n) => ({ id: String(n), name: n === 0 ? '不需要餐盤' : `${n} 組`, price: n === 0 ? '' : String(n * 15), visible: true }))
    }
  ],
  steps: [
    { id: 1, title: '選擇蛋糕', englishSubtitle: 'STEP / CAKES', heading: '今天想偷吃什麼？', description: '挑選喜歡的口味，自由調整數量。' },
    { id: 2, title: '加購選項', englishSubtitle: 'STEP 02 / EXTRAS', heading: '讓甜點多一點儀式感', description: '加購蠟燭、餐盤，讓每一次偷吃都更剛好。' },
    { id: 3, title: '訂購資訊', englishSubtitle: 'STEP / CONTACT', heading: '留下你的訂購資訊', description: '我們會使用這些資訊確認訂單及安排取貨。' },
    { id: 4, title: '確認訂單', englishSubtitle: 'STEP 04 / REVIEW', heading: '再確認一次訂單吧！', description: '請確認訂購內容及聯絡資訊。' }
  ],
  fields: [
    { id: 'name', type: 'text', title: '訂購人姓名', required: true, visible: true, system: true, step: 3 },
    { id: 'phone', type: 'text', title: '聯絡電話', required: true, visible: true, system: true, step: 3 },
    { id: 'line', type: 'text', title: 'LINE 名稱', required: true, visible: true, system: true, step: 3 },
    { id: 'shipping', type: 'radio', title: '取貨方式', required: true, visible: true, system: true, step: 3, options: [{ label: '面交／自取' }, { label: '黑貓冷藏宅配' }] },
    { id: 'address', type: 'text', title: '宅配地址', required: true, visible: true, system: true, step: 3 },
    { id: 'date', type: 'date', title: '希望到貨日期', required: true, visible: true, system: true, step: 3 },
    { id: 'note', type: 'textarea', title: '備註', required: false, visible: true, system: true, step: 3 }
  ],
  orders: [
    { id: '20261112001', createdAt: '2026-11-12T10:40:00', name: '陳小姐（示範）', phone: '0912000001', line: '小陳', shipping: 'delivery', date: '2026-11-19', address: '臺中市西區（測試地址）', items: [{ id: 'original', name: '原味', size: 6, quantity: 2, price: 680 }, { id: 'tieguanyin', name: '鐵觀音', size: 6, quantity: 1, price: 720 }], candle: '不需要蠟燭', plates: 0, subtotal: 2080, shippingFee: 240, discount: 0, total: 2320, note: '', orderStatus: 'confirmed', paymentStatus: 'paid' },
    { id: '20261112002', createdAt: '2026-11-12T11:30:00', name: '林先生（示範）', phone: '0912000002', line: '阿林', shipping: 'pickup', date: '2026-11-19', address: '', items: [{ id: 'earlgrey', name: '伯爵', size: 6, quantity: 2, price: 720 }], candle: '生日帽蠟燭', plates: 1, subtotal: 1470, shippingFee: 0, discount: 0, total: 1470, note: '', orderStatus: 'confirmed', paymentStatus: 'paid' },
    { id: '20261112003', createdAt: '2026-11-12T13:10:00', name: '張小姐（示範）', phone: '0912000003', line: 'Mimi', shipping: 'pickup', date: '2026-11-26', address: '', items: [{ id: 'lemon', name: '檸檬', size: 6, quantity: 1, price: 710 }], candle: '不需要蠟燭', plates: 0, subtotal: 710, shippingFee: 0, discount: 0, total: 710, note: '', orderStatus: 'pending', paymentStatus: 'unpaid' }
  ]
}
let stored = {}
try { stored = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('touchi-admin-demo-v2') || localStorage.getItem('touchi-admin-demo-v1') || '{}') || {} } catch { stored = {} }
// 雲端模式的訂單一律從 Firebase 載入。
if (import.meta.env.VITE_CHECKOUT_MODE !== 'local') stored.orders = []
// 舊示範訂單轉成日期＋三碼流水號；正式訂單的原編號不變。
if (stored.orders) for (const order of stored.orders) {
  const m = String(order.id).match(/^DEMO-(\d+)$/)
  if (m) { const date = (order.createdAt || '2026-11-12').slice(0, 10).replaceAll('-', ''); order.id = date + String(Number(m[1])).padStart(3, '0') }
}
// 兼容舊展示資料：原先餐盤以各組數逐項設定，改用單價 × 數量。
if (stored.fields) stored.fields.forEach(f => { if (f.id === 'date' && f.type === 'select') f.type = 'date'; else if (f.type === 'select-options') f.type = 'select' })
if (stored.addonGroups) stored.addonGroups.forEach(group => { if (group.type === 'select-options') group.type = 'select' })
if (stored.products) stored.products.forEach(p => { p.categoryId ||= 'basque' })
if (!stored.categories) stored.categories = [{ id: 'basque', name: '巴斯克', hideTitle: true, visible: true }]
if (!stored.sizes) stored.sizes = clone(seed.sizes)
if (stored.promoRules) stored.promoRules.forEach(r => {
  r.title ??= r.type === 'gift' ? '滿盒數贈' : '金額折扣'; r.id ??= r.code
  r.conditionType ??= (r.type === 'gift' ? 'quantity' : 'amount')
  r.benefitType ??= (r.type === 'gift' ? 'gift' : 'fixed')
  r.discountRate ??= 95
  r.giftName ??= r.gift || ''
  r.giftSize ??= ''
  r.giftQuantity ??= 1
  r.autoApply ??= false
  r.conditions ??= [{ sizeId: 'size-6', min: Number(r.min6 || 0) }, { sizeId: 'size-4', min: Number(r.min4 || 0) }].filter(c => c.min > 0)
})
if (stored.addonGroups) {
  const plates = stored.addonGroups.find(group => group.id === 'plates')
  if (plates && plates.type === 'select') {
    plates.type = 'select-quantity'
    plates.unitPrice = String(stored.platePrice ?? 15)
    plates.maxQuantity = Number(stored.plateMax || 20)
  }
}
// 兼容 V4：把每個口味的單一尺寸資料，轉成一個口味底下多個尺寸。
if (stored.products && stored.products.some(p => !p.variants)) {
  const flavorMap = new Map()
  for (const p of stored.products) {
    const key = p.name.trim().toLowerCase()
    const variant = { id: p.id + '-' + (p.size || 6), size: Number(p.size || 6), price: p.price, enabled: p.visible !== false }
    if (!flavorMap.has(key)) flavorMap.set(key, { ...p, variants: [] })
    const flavor = flavorMap.get(key)
    if (!flavor.variants.some(v => v.size === variant.size)) flavor.variants.push(variant)
  }
  stored.products = [...flavorMap.values()]
}
// 兼容 V7：尺寸共用尺寸清單，舊運費盒數規則轉換為可擴充條件。
const allSizes = stored.sizes || seed.sizes
if (stored.products) stored.products.forEach(p => (p.variants || []).forEach(v => {
  const size = allSizes.find(s => Number(s.value) === Number(v.size))
  v.sizeId ??= size?.id || 'size-' + v.size
}))
if (stored.shippingRules) stored.shippingRules.forEach(r => {
  r.sizeRanges ??= [
    { sizeId: 'size-6', min: r.min6 ?? 0, max: r.max6 ?? null },
    { sizeId: 'size-4', min: r.min4 ?? 0, max: r.max4 ?? null }
  ]
})
export const store = reactive({
  ...clone(seed), ...stored,
  addonGroups: stored.addonGroups || clone(seed.addonGroups),
  paymentMethods: (stored.paymentMethods || clone(seed.paymentMethods)).map(m => ({ ...m, type: m.type || (m.provider && m.provider !== 'manual' ? 'online' : 'manual') })),
  steps: stored.steps || clone(seed.steps),
  categories: stored.categories || clone(seed.categories),
  sizes: stored.sizes || clone(seed.sizes)
})
// 舊版 localStorage 的步驟沒有英文副標題，補回原始顯示文字供後台編輯。
const defaultEnglishSubtitles = {
  1: 'STEP / CAKES',
  2: 'STEP 02 / EXTRAS',
  3: 'STEP / CONTACT',
  4: 'STEP 04 / REVIEW',
}
store.steps.forEach(step => {
  step.englishSubtitle ??= defaultEnglishSubtitles[step.id] ?? ''
})
// 確保舊版／預設活動資料都可以被 V8 的彈性規則編輯器讀取。
store.promoRules.forEach(r => {
  r.id ??= r.code || 'promo-' + Math.random().toString(36).slice(2, 8)
  r.conditionType ??= (r.type === 'gift' ? 'quantity' : 'amount')
  r.benefitType ??= (r.type === 'gift' ? 'gift' : 'fixed')
  r.conditions ??= [{ sizeId: 'size-6', min: Number(r.min6 || 0) }, { sizeId: 'size-4', min: Number(r.min4 || 0) }].filter(c => c.min > 0)
  r.giftKind ??= 'other'
  r.giftName ??= r.gift || ''
  r.giftQuantity ??= 1
  r.giftSize ??= ''
  r.discountRate ??= 95
  r.autoApply ??= false
  r.stackMode ??= 'none'
  // 取代其他活動是獨立授權，不由「不可併用」自動觸發。
  r.replaceOtherPromos ??= false
  r.tiers ??= []
  r.repeatGift ??= false
  r.giftLimit ??= null
  r.giftFlavors ??= []
  r.stackCategories ??= []
  r.specialItems ??= []
  r.comboA ??= []
  r.comboB ??= []
  r.comboPrice ??= 1399
  r.comboRepeat ??= true
  if (['special', 'combo'].includes(r.conditionType)) r.autoApply = true
})
// 將 V18 以「優惠類型」儲存的指定併用轉為以實際活動 ID 儲存，保留舊設定。
store.promoRules.forEach(rule => {
  if (rule.stackMode === 'custom' && !Array.isArray(rule.stackRuleIds)) {
    rule.stackRuleIds = store.promoRules.filter(other => other.id !== rule.id &&
      (rule.stackCategories || []).includes(promoCategory(other))).map(other => other.id)
  }
})
store.products.forEach(p => (p.variants || []).forEach(v => { v.sizeId ??= store.sizes.find(sz => Number(sz.value) === Number(v.size))?.id || '' }))
export const orderStatuses = [{ value: 'pending', label: '待確認' }, { value: 'confirmed', label: '已確認' }, { value: 'shipped', label: '已出貨' }]
export const paymentStatuses = [{ value: 'unpaid', label: '未付款' }, { value: 'paid', label: '已付款' }, { value: 'refunded', label: '已退款' }]
export function saveStore() {
  try {
    // 雲端模式只在記憶體保留管理資料，避免客人個資與優惠碼寫入瀏覽器。
    const cloudMode = import.meta.env.VITE_CHECKOUT_MODE !== 'local'
    if (!cloudMode) localStorage.setItem(KEY, JSON.stringify(store))
    syncFront()
    return true
  } catch (err) { console.error('本機資料儲存失敗', err); return false }
}
export function resetDemo() { Object.assign(store, clone(seed)); saveStore() }
export function syncFront() {
  // 前台仍以「每種尺寸一項 SKU」計算數量；商品管理則只需管理一個口味。
  products.splice(0, products.length, ...store.products.filter(p => p.visible !== false && store.categories.find(c => c.id === (p.categoryId || 'basque'))?.visible !== false).flatMap(p => (p.variants || []).filter(v => v.enabled !== false && v.price !== '' && v.price != null).map(v => ({ id: v.id, flavorId: p.id, name: p.name, description: p.description, image: p.image, newArrivalLabel: p.newArrivalLabel || '', size: store.sizes.find(s => s.id === v.sizeId)?.name || v.size, sizeValue: store.sizes.find(s => s.id === v.sizeId)?.value ?? v.size, sizeId: v.sizeId, price: Number(v.price) }))))
  candles.splice(0, candles.length, ...(store.addonGroups.find(g => g.id === 'candle')?.options || []).filter(x => x.visible !== false).map(clone))
  availableDates.splice(0, availableDates.length, ...store.dates.filter(x => x.visible !== false && x.value).map(clone))
  shippingRules.splice(0, shippingRules.length, ...store.shippingRules.filter(x => x.visible !== false).map(clone))
  promoRules.splice(0, promoRules.length, ...store.promoRules.map(clone))
}
syncFront()
export function addTestOrder(order) { store.orders.unshift(order); saveStore() }

// 本機測試與後台新增時的暫時編號；正式存入 Firebase 後由資料庫換成正確流水號。
export function nextOrderId(date = new Date()) {
  const today = new Date(date.getTime() + 8 * 3600000).toISOString().slice(0, 10).replaceAll('-', '')
  const prefix = `TC${today}`
  const used = store.orders.filter(o => String(o.id).startsWith(prefix))
    .map(o => Number(String(o.id).slice(prefix.length))).filter(Number.isFinite)
  return prefix + String(Math.max(0, ...used) + 1).padStart(3, '0')
}
