export const settings = {
  products: [{ id: 'plain', categoryId: 'cake', name: '原味', visible: true,
    variants: [{ id: 'plain-6', sizeId: 'size-6', price: 700, enabled: true }] }],
  categories: [{ id: 'cake', name: '巴斯克', visible: true }],
  sizes: [{ id: 'size-6', name: '6 吋', value: 6, enabled: true }],
  dates: [{ value: '2099-12-31', visible: true }],
  candles: [],
  paymentMethods: [{ id: 'bank', title: '轉帳', type: 'manual', enabled: true }],
  shippingRules: [{ id: 'two', fee: 180, sizeRanges: [{ sizeId: 'size-6', min: 2, max: 2 }] }],
  promoRules: [{ id: 'private', code: 'SAVE50', autoApply: false, enabled: true,
    conditionType: 'amount', benefitType: 'fixed', minSubtotal: 1000, amount: 50,
    tiers: [{ minSubtotal: 1000, amount: 50 }] }],
  addonGroups: [{ id: 'plates', title: '餐盤', type: 'select-quantity', unitPrice: 15, maxQuantity: 6 }],
  steps: [], fields: [], discountOrder: ['private'],
}
export const request = {
  quantities: { 'plain-6': 2 }, addonAnswers: { plates: '2' },
  customer: { name: '測試客人', phone: '0912345678', line: '測試',
    shipping: 'delivery', date: '2099-12-31', address: '台中市測試路 1 號', custom: {} },
  paymentMethodId: 'bank', promoCode: 'SAVE50', giftSelections: {},
}
