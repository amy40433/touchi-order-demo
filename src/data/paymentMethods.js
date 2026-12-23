// 統一付款選項的可用性，尚未串接的線上金流不會在前台出現。
export function paymentMethodType(method) {
  return method.type || (method.provider && method.provider !== 'manual' ? 'online' : 'manual')
}
export function isPaymentMethodAvailable(method) {
  return paymentMethodType(method) === 'manual'
}
export function enabledPaymentMethods(methods = []) {
  return methods.filter(method => method.enabled !== false && isPaymentMethodAvailable(method))
}
