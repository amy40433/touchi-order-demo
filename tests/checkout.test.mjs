import test from 'node:test'
import assert from 'node:assert/strict'
import { compute, taiwanDate } from '../functions/checkout.js'
import { publicSettings, validateSettings } from '../functions/settings.js'
import { requestHash } from '../functions/orders.js'
import { settings, request } from './fixtures.mjs'

test('伺服器重算商品、加購、運費與私密優惠碼', () => {
  const result = compute({ ...request, total: 1 }, settings)
  assert.equal(result.subtotal, 1430)
  assert.equal(result.discount, 50)
  assert.equal(result.shipping.fee, 180)
  assert.equal(result.total, 1560)
  assert.equal(result.addonAnswers.plates, '2')
})
test('拒絕不存在的商品、負數、重複加購與無效付款方式', () => {
  for (const patch of [
    { quantities: { fake: 1 } }, { quantities: { 'plain-6': -1 } },
    { addonAnswers: { plates: ['2', '2'] } }, { paymentMethodId: 'fake' },
    { promoCode: 'FAKE' },
  ]) assert.throws(() => compute({ ...request, ...patch }, settings))
})
test('自訂複選計價及文字加購', () => {
  const config = structuredClone(settings)
  config.fields = [{ id: 'extras', type: 'checkbox', required: true, options: [{ label: '卡片', price: 20 }] }]
  config.addonGroups.push({ id: 'message', title: '留言', type: 'text' })
  const input = structuredClone(request)
  input.customer.custom = { extras: ['卡片'], injected: '不應保存' }
  input.addonAnswers.message = '生日快樂'
  const result = compute(input, config)
  assert.equal(result.total, 1580)
  assert.deepEqual(result.customer.custom, { extras: ['卡片'] })
  assert.equal(result.addonAnswers.message, '生日快樂')
})
test('公開設定隱藏手動優惠碼、停用商品與未公開欄位', () => {
  const config = structuredClone(settings)
  config.products.push({ id: 'hidden', visible: false, categoryId: 'cake' })
  config.promoRules.push({ id: 'auto', code: 'SECRET', autoApply: true, stackRuleIds: ['private', 'auto'], ruleConfig: { secret: true } })
  config.discountOrder.push('auto')
  config.paymentMethods[0].secret = 'private'
  const publicConfig = publicSettings(config)
  assert.equal(publicConfig.products.length, 1)
  assert.equal(publicConfig.promoRules.length, 1)
  assert.equal(publicConfig.promoRules[0].code, '')
  assert.deepEqual(publicConfig.promoRules[0].stackRuleIds, ['auto'])
  assert.deepEqual(publicConfig.discountOrder, ['auto'])
  assert.equal(publicConfig.paymentMethods[0].secret, undefined)
  assert.doesNotMatch(JSON.stringify(publicConfig), /SAVE50|SECRET|ruleConfig/)
})
test('設定白名單與台灣日期', () => {
  assert.equal(validateSettings({ ...settings, orders: ['private'] }).orders, undefined)
  assert.throws(() => validateSettings({ products: [] }))
  assert.equal(taiwanDate(new Date('2026-12-21T16:00:00Z')), '2026-12-22')
  assert.equal(requestHash(request), requestHash(structuredClone(request)))
})
