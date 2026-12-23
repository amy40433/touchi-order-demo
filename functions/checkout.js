import { cakeBoxCounts, calculateShipping, calculatePricePromotions, calculatePromo } from './pricing.js'
import { getAddonOptions } from './addonOptions.js'
export const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }) }
const okMoney = x => x !== null && x !== '' && Number.isFinite(Number(x)) && Number(x) >= 0 && Number(x) <= 1000000
const safeString = (x, max = 250) => String(x ?? '').trim().slice(0, max)
export function taiwanDate(date = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date).map(p => [p.type, p.value]))
  return `${parts.year}-${parts.month}-${parts.day}`
}
export function compute(raw, config, isQuote = false) {
  const quantities = raw.quantities
  if (!quantities || typeof quantities !== 'object' || Array.isArray(quantities)) fail('未提供商品數量')
  const categories = config.categories || []
  const sizes = config.sizes || []
  const sku = (config.products || []).filter((p) => p.visible !== false &&
    categories.some((c) => c.id === p.categoryId && c.visible !== false))
    .flatMap((p) => (p.variants || []).filter((v) => v.enabled !== false && v.price !== '' && okMoney(v.price) &&
      sizes.some((s) => s.id === v.sizeId && s.enabled !== false))
      .map((v) => ({ id: v.id, name: p.name, flavorId: p.id, sizeId: v.sizeId,
        size: sizes.find((s) => s.id === v.sizeId)?.name, price: Number(v.price) })))
  const byId = new Map(sku.map((p) => [p.id, p]))
  const clean = {}
  let qtyTotal = 0
  for (const [id, rawQty] of Object.entries(quantities)) {
    const n = Number(rawQty)
    if (!Number.isInteger(n) || n < 0 || n > 30 || (n > 0 && !byId.has(id))) fail('商品數量或規格無效')
    if (n) { clean[id] = n; qtyTotal += n }
  }
  if (!qtyTotal || qtyTotal > 60) fail('請選擇有效數量的商品')
  const customer = raw.customer
  if (!customer || typeof customer !== 'object') fail('請填寫訂購資訊')
  const name = safeString(customer.name, 80)
  const phone = safeString(customer.phone, 30).replace(/[\s-]/g, '')
  const shippingMethod = customer.shipping === 'delivery' ? 'delivery' : customer.shipping === 'pickup' ? 'pickup' : null
  const date = safeString(customer.date, 10)
  const address = safeString(customer.address, 300)
  const line = safeString(customer.line, 80)
  if (name.length < 1 || !/^09\d{8}$/.test(phone) || !shippingMethod || !/^\d{4}-\d{2}-\d{2}$/.test(date)) fail('訂購人、電話、取貨方式或日期不正確')
  if (shippingMethod === 'delivery' && address.length < 5) fail('請填寫完整宅配地址')
  const today = taiwanDate()
  if (date < today) fail('選擇的日期已過期')
  if (!(config.dates || []).some((d) => d.value === date && d.visible !== false)) fail('選擇的日期已不開放')
  for (const field of (config.fields || []).filter((f) => f.visible !== false && f.system && f.required)) {
    if (field.id === 'address' && shippingMethod !== 'delivery') continue
    const fieldValue = field.id === 'shipping' ? shippingMethod : field.id === 'name' ? name : field.id === 'phone' ? phone :
      field.id === 'line' ? line : field.id === 'date' ? date : field.id === 'address' ? address : safeString(customer[field.id])
    if (!fieldValue) fail(`請填寫${field.title || field.id}`)
  }
  const selectedPayment = (config.paymentMethods || []).find((x) => x.id === raw.paymentMethodId && x.enabled !== false)
  const paymentType = selectedPayment?.type || (selectedPayment?.provider && selectedPayment.provider !== 'manual' ? 'online' : 'manual')
  if (!selectedPayment || paymentType !== 'manual') fail('付款方式尚未開放，請選擇人工轉帳')
  const inputAnswers = raw.addonAnswers && typeof raw.addonAnswers === 'object' ? raw.addonAnswers : {}
  const addons = []
  const addonAnswers = {}
  let addonsTotal = 0
  for (const group of (config.addonGroups || []).filter((g) => g.visible !== false)) {
    const picked = inputAnswers[group.id]
    if (group.required && (picked == null || picked === '' || (Array.isArray(picked) && !picked.length))) fail(`請選擇${group.title}`)
    if (picked == null || picked === '') continue
    if (['text', 'textarea', 'date'].includes(group.type)) {
      const value = safeString(picked, 500)
      if (group.type === 'date' && !(group.dates || []).some(d => d.visible !== false && d.value === value)) fail('加購日期無效')
      addonAnswers[group.id] = value
      if (value) addons.push({ groupId: group.id, title: group.title, name: value, price: 0 })
      continue
    }
    const ids = Array.isArray(picked) ? picked : picked == null || picked === '' ? [] : [picked]
    if (ids.length > 25 || new Set(ids.map(String)).size !== ids.length) fail('加購選項無效')
    addonAnswers[group.id] = Array.isArray(picked) ? ids.map(String) : String(picked)
    for (const rawId of ids) {
      const id = String(rawId)
      const option = getAddonOptions(group).find(opt => String(opt.id) === id)
      if (!option) fail('加購選項已失效')
      const price = option.price === '' || option.price == null ? 0 : Number(option.price)
      if (!okMoney(price)) fail('加購價格異常')
      addonsTotal += price
      addons.push({ groupId: group.id, title: group.title, name: option.name || option.label, price })
    }
  }
  const rawCustom = customer.custom && typeof customer.custom === 'object' ? customer.custom : {}
  const custom = {}
  for (const field of (config.fields || []).filter((f) => f.visible !== false && !f.system)) {
    const rawAnswer = rawCustom[field.id]
    const answer = field.type === 'checkbox'
      ? (Array.isArray(rawAnswer) ? [...new Set(rawAnswer.map(x => safeString(x, 200)))] : [])
      : safeString(rawAnswer, 200)
    if (field.required && !answer.length) fail(`請填寫${field.title}`)
    if (!answer.length) continue
    custom[field.id] = answer
    if (field.type === 'select-quantity') {
      const m = answer.match(/^(\d+) 組$/)
      if (!m && answer !== '不需要') fail('自訂加購數量無效')
      if (m) { const n = Number(m[1]); if (n > Number(field.maxQuantity || 0)) fail('自訂加購數量無效'); const price = n * Number(field.unitPrice || 0); if (!okMoney(price)) fail('加購價格異常'); addonsTotal += price; addons.push({ title: field.title, name: answer, price }) }
    } else if (field.type === 'checkbox') {
      for (const label of answer) {
        const opt = (field.options || []).find(o => o.label === label)
        if (!opt) fail('自訂選項已失效')
        const price = Number(opt.price || 0)
        if (!okMoney(price)) fail('加購價格異常')
        addonsTotal += price
        addons.push({ title: field.title, name: label, price })
      }
    } else {
      const opt = (field.options || []).find((o) => o.label === answer)
      if (['select', 'select-options', 'radio', 'image-radio'].includes(field.type) && !opt) fail('自訂選項已失效')
      if (opt && opt.price != null && opt.price !== '') { const price = Number(opt.price); if (!okMoney(price)) fail('加購價格異常'); addonsTotal += price; addons.push({ title: field.title, name: answer, price }) }
    }
  }
  const rules = config.promoRules || []
  const counts = cakeBoxCounts(sku, clean)
  const shipping = calculateShipping(shippingMethod, counts, config.shippingRules || [])
  // 未知運費保留 NULL；不能讓前端提供自訂運費。
  const code = safeString(raw.promoCode, 60)
  let priceInfo = calculatePricePromotions(sku, clean, rules)
  // 和前台相同：允許「取代其他優惠」的有效優惠碼排除商品特價。
  const exclusive = rules.find((r) => r.enabled !== false && r.autoApply !== true &&
    r.replaceOtherPromos === true && String(r.code || '').toUpperCase() === code.toUpperCase())
  if (exclusive && calculatePromo(code, priceInfo.original + addonsTotal, counts, [exclusive]).status === 'valid') {
    priceInfo = calculatePricePromotions(sku, clean, [])
  }
  const base = priceInfo.subtotal + addonsTotal
  const result = calculatePromo(code, base, counts, rules, {
    discountOrder: config.discountOrder || [], amountSubtotal: priceInfo.amountSubtotal + addonsTotal,
    discountableSubtotal: priceInfo.discountableSubtotal + addonsTotal,
    quantityCounts: priceInfo.normalCounts, quantityDiscountCounts: priceInfo.quantityDiscountCounts,
    allowedCategories: priceInfo.allowedCategories, hasPricePromo: priceInfo.activities.length > 0,
    priceInfo, addonTotal: addonsTotal,
  })
  if (code && result.status !== 'valid') fail(result.message || '優惠碼無效')
  const groups = result.gifts.filter((g) => g.kind === 'cake')
  const selections = raw.giftSelections && typeof raw.giftSelections === 'object' ? raw.giftSelections : {}
  const gifts = []
  for (const group of groups) {
    const choice = selections[group.ruleId] || {}
    let n = 0
    for (const [flavor, value] of Object.entries(choice)) {
      if (!group.flavors.includes(flavor) || !Number.isInteger(Number(value)) || Number(value) < 0) fail('贈品口味無效')
      if (Number(value)) { gifts.push({ name: flavor, sizeId: group.sizeId, quantity: Number(value), ruleId: group.ruleId }); n += Number(value) }
    }
    if (!isQuote && n !== Number(group.quantity)) fail('請選滿贈品口味與數量')
  }
  const subtotal = priceInfo.original + addonsTotal
  const discount = priceInfo.priceDiscount + result.discount
  const total = Math.max(0, subtotal - discount + (shipping.fee ?? 0))
  if (!okMoney(total) || total > 1000000) fail('訂單金額超過限制')
  const items = sku.filter((p) => clean[p.id]).map((p) => ({ ...p, quantity: clean[p.id] }))
  return { customer: { name, phone, line, date, address, note: safeString(customer.note, 1000), shipping: shippingMethod, custom },
    items, addons, addonAnswers, gifts, code, shipping, selectedPayment, subtotal, discount,
    total, result, priceInfo, counts }
}

