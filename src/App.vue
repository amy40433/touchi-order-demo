<template>
  <template v-if="isAdminPage">
    <div v-if="adminAuthChecking" class="admin-auth-loading" role="status">正在確認管理員登入狀態…</div>
    <AdminDashboard v-else-if="adminUser" @logout="logoutAdmin" />
    <AdminLogin v-else @logged-in="onAdminLogin" />
  </template>
  <!-- 等雲端商品載入完成後，才一次顯示整個前台。 -->
  <div v-else-if="cloudCheckoutMode && catalogLoading"></div>
  <main v-else-if="cloudCheckoutMode && catalogError"
    style="min-height:100vh;display:grid;place-items:center;background:#f4f1ec;padding:24px">
    <div style="width:min(100%,460px);background:white;padding:36px;border-radius:16px;text-align:center;line-height:1.8">
      <h2>偷吃甜點訂購</h2>
      <p>{{ catalogError }}</p>
      <button type="button" @click="reloadCatalog">重新載入</button>
    </div>
  </main>
  <ShippingPage v-else-if="isShippingPage" />
  <div v-else class="site-shell">
    <header class="site-header">
      <a class="wordmark" href="#" @click.prevent="jump(0)">
        <img alt="logo" :src="logo" />
      </a>
      <div class="header-right">
        <span class="header-caption">ORDER ONLINE</span>
        <span class="line">｜</span>
        <span>訂購表單</span>
      </div>
    </header>
    <div class="hero-bg">
      <section class="hero">
        <div class="hero-inner">
          <span class="hero-kicker">Sneak a Bite. Sweeten Your Life.</span>
          <h1>偷吃不是罪 生活甜一點</h1>
          <p>讓我們為你製造一點甜。</p>
          <span class="hero-decor">TOU CHI / MADE WITH LOVE</span>
        </div>
      </section>
    </div>

    <main class="main-container">
      <div v-if="completedOrder" class="form-paper order-complete-page">
        <div class="order-complete-icon"><i class="fa fa-check" aria-hidden="true"></i></div>
        <h2>訂單資料已送出</h2>
        <p class="order-complete-id">訂單編號：{{ completedOrder.id }}</p>
        <p v-if="cloudCheckoutMode">
          這是作品集展示訂單。<br>請勿填寫真實個資或進行付款。
        </p>

        <p v-else>
          這是本機測試訂單，尚未傳送給店家，也尚未完成付款。
        </p>
        <p v-if="completedOrder.paymentMethodName" class="pay">選擇付款方式：{{ completedOrder.paymentMethodName }}</p>
        <!-- 無論付款方式是否有 QR Code，所有訂單都顯示應付金額。 -->
        <div class="order-payment-summary">
          <div v-if="completedOrder.paymentImage" class="order-payment-image-block">
            <strong>請使用 {{ completedOrder.paymentMethodName }} 付款</strong>
            <img :src="completedOrder.paymentImage" alt="店家提供的付款 QR Code" class="order-payment-image" />
            <p class="order-payment-image-hint">長按圖片可存取至相簿，圖片長按QRCode即可連接至街口APP。</p>
          </div>
          <span class="order-payment-amount-label">本次訂單應付金額</span>
          <strong class="order-payment-amount">NT$ {{ Number(completedOrder.total).toLocaleString('zh-TW') }}</strong>
          <p v-if="completedOrder.shippingPending" class="order-payment-pending">運費尚待店家確認；此金額暫不包含待確認運費。</p>
        </div>
        <div v-if="store.followupTitle || store.followupText" class="notice">
          <strong>{{ store.followupTitle }}</strong>
          <p>{{ store.followupText }}</p>
        </div>
      </div>
      <div v-else class="form-paper">
        <StepIndicator :step="step" @jump="jump" />
        <div class="form-content">
          <CakeStep v-if="currentStepId === 1" v-model:quantities="quantities"
            :exclusive-coupon="exclusiveCouponApplied" :offer-clock="promoClock" />
          <AddonStep v-else-if="currentStepId === 2" v-model:answers="addonAnswers" />
          <CustomerStep v-else-if="currentStepId === 3 || currentStepId > 4" v-model:customer="customer"
            :step-id="currentStepId" :errors="errors" />
          <ReviewStep v-else-if="currentStepId === 4" :quantities="quantities" :addon-answers="addonAnswers"
            :customer="customer" :shipping="shipping" :discount="promoResult.discount" :gift="promoResult.gift"
            :activities="promoResult.activities" :gift-rules="promoResult.gifts" :gift-selections="giftSelections"
            @change-gift="changeGift" :final-total="finalTotal" :promo-code="promoInput" :promo-message="promoMessage"
            :promo-replacement="promoResult.replacementApplied" :payment-method-id="paymentMethodId"
            @update:payment-method-id="paymentMethodId = $event" @update:promo-code="promoInput = $event"
            @apply-promo="applyPromo" @remove-promo="removePromo"
            :promo-applied="!!appliedCode && promoResult.status === 'valid'" :price-info="priceResult"
            @edit="jumpToKind" />
          <div v-if="notice" class="status-message" role="status">{{ notice }}</div>
        </div>
        <div class="form-footer">
          <div v-if="currentStepId !== 4" class="cart-overview">
            <div>
              <small>{{ cakeCount }} 顆蛋糕｜{{ footerTotalLabel }}</small><strong>NT$ {{ footerTotal.toLocaleString()
                }}</strong>
            </div>
            <span>{{ footerTotalNote }}</span>
          </div>
          <div class="footer-actions">
            <button v-if="step > 0" class="btn btn-back" @click="prev">← 上一步</button>
            <div class="button-spacer"></div>
            <button v-if="step < store.steps.length - 1" class="btn btn-next" @click="next">
              下一步 →</button>
            <button v-else class="btn btn-check" @click="submitOrder" :disabled="submittingOrder">{{ submittingOrder ?
              '送出中…' : '送出訂單' }}</button>
          </div>
        </div>
      </div>
    </main>
    <div class="footer-line"></div>
    <footer class="site-footer">
      <span>LINE:@665wtutu</span>
      <span>Copyright © 2026 Tou Chi Dessert All Rights Reserved</span>
    </footer>
  </div>
</template>

<script setup>
import logo from './assets/images/logo.png'

// 這裡是整個訂購表單的主畫面，負責四個步驟、資料保存與金額計算。
import { ref, computed, nextTick, onMounted, onUnmounted, watch } from 'vue'
import AdminDashboard from './components/AdminDashboard.vue'
import AdminLogin from './components/AdminLogin.vue'
import { getCurrentAdmin, signOutAdmin } from './lib/firebaseAdminAuth.js'
import { hydratePublicCatalog, cloudCheckoutMode } from './data/firebaseCatalog.js'
import { createDemoOrder } from './lib/firebaseOrders.js'
import { loadAdminSettings } from './lib/firebaseAdminSettings.js'
import { enabledPaymentMethods as getAvailablePaymentMethods } from './data/paymentMethods.js'
import { store } from './data/demoStore'
import { getAddonOptions } from './data/addonOptions'
import { products, availableDates } from './data/shop'
import StepIndicator from './components/StepIndicator.vue'
import CakeStep from './components/CakeStep.vue'
import AddonStep from './components/AddonStep.vue'
import CustomerStep from './components/CustomerStep.vue'
import ReviewStep from './components/ReviewStep.vue'
import ShippingPage from './components/ShippingPage.vue'
import {
  cakeBoxCounts,
  calculateShipping,
  calculatePromo,
  calculatePricePromotions,
} from './data/rules'

const catalogLoading = ref(cloudCheckoutMode)
const catalogError = ref('')
const submittingOrder = ref(false)
const cloudQuote = ref(null)
const quoteSignature = computed(() => JSON.stringify({ q: quantities.value, a: addonAnswers.value, c: customer.value, p: appliedCode.value, m: paymentMethodId.value }))

async function reloadCatalog() {
  catalogLoading.value = true
  catalogError.value = ''
  try { await hydratePublicCatalog() }
  catch (error) { catalogError.value = `${error.message}。請聯絡店家。` }
  finally { catalogLoading.value = false }
}
const isAdminPage =
  new URLSearchParams(window.location.search).get('page') === 'admin' ||
  window.location.pathname.startsWith('/admin')
const isShippingPage = new URLSearchParams(window.location.search).get('page') === 'shipping'
if (cloudCheckoutMode && !isAdminPage) reloadCatalog()
// 管理後台由 Firebase Authentication 與伺服器管理員名單驗證。
const adminAuthChecking = ref(isAdminPage)
const adminUser = ref(null)
if (isAdminPage) {
  getCurrentAdmin()
    .then(async (user) => {
      if (user) {
        try { await loadAdminSettings() }
        catch (error) { console.warn('雲端設定讀取失敗，後台保留本機設定：', error.message) }
      }
      adminUser.value = user
    })
    .catch((error) => { console.warn('無法驗證管理員身分：', error.message) })
    .finally(() => { adminAuthChecking.value = false })
}
async function onAdminLogin(user) {
  adminAuthChecking.value = true
  try { await loadAdminSettings() }
  catch (error) { console.warn('無法取得雲端設定，暫時保留本機設定：', error.message) }
  finally { adminUser.value = user; adminAuthChecking.value = false }
}
async function logoutAdmin() {
  // 先移除後台，遠端登出請求則在背景執行。
  adminUser.value = null
  await signOutAdmin()
}

const step = ref(0)
const paymentMethodId = ref('bank-transfer')
const completedOrder = ref(null)
const enabledPaymentMethods = computed(() => getAvailablePaymentMethods(store.paymentMethods || []))
watch(enabledPaymentMethods, (methods) => {
  if (!methods.some(m => m.id === paymentMethodId.value)) paymentMethodId.value = methods[0]?.id || ''
}, { immediate: true })
function startAnotherOrder() { window.location.href = '/' }

const currentStepId = computed(() => store.steps[step.value]?.id ?? 1)
function jumpToKind(position) {
  const id = [1, 2, 3][position]
  const index = store.steps.findIndex((s) => s.id === id)
  if (index >= 0) jump(index)
}
const quantities = ref(Object.fromEntries(products.map((p) => [p.id, 0])))
const addonAnswers = ref({ candle: 'none', plates: '0' })
const customer = ref({
  name: '',
  phone: '',
  line: '',
  shipping: '',
  address: '',
  date: '',
  note: '',
  custom: {},
})
const errors = ref({})
const notice = ref('')
const cakeCount = computed(() => Object.values(quantities.value).reduce((a, b) => a + b, 0))
const priceResult = computed(() => {
  promoClock.value
  if (cloudCheckoutMode && cloudQuote.value?.signature === quoteSignature.value && cloudQuote.value.promo?.replacementApplied) {
    return calculatePricePromotions(products, quantities.value, [])
  }
  // 只有明確勾選「取代其他優惠活動」的有效優惠碼，才取代特價／組合價。
  const code = appliedCode.value.trim().toUpperCase()
  const now = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 16)
  const exclusive = store.promoRules.find(
    (r) =>
      r.enabled !== false &&
      r.autoApply !== true &&
      r.replaceOtherPromos === true &&
      String(r.code || '').toUpperCase() === code &&
      code &&
      (!r.startAt || r.startAt <= now) &&
      (!r.endAt || r.endAt >= now),
  )
  const full =
    products.reduce((sum, p) => sum + p.price * (quantities.value[p.id] || 0), 0) + addOnTotal.value
  const count = cakeBoxCounts(products, quantities.value)
  if (exclusive && calculatePromo(code, full, count, [exclusive]).status === 'valid')
    return calculatePricePromotions(products, quantities.value, [])
  return calculatePricePromotions(products, quantities.value, store.promoRules)
})
const cakeTotal = computed(() => priceResult.value.subtotal)
const selectedAddons = computed(() =>
  store.addonGroups
    .filter((g) => g.visible !== false)
    .flatMap((g) => {
      const answer = addonAnswers.value[g.id]
      if (
        answer == null ||
        answer === '' ||
        g.type === 'text' ||
        g.type === 'textarea' ||
        g.type === 'date'
      )
        return []
      const selected = Array.isArray(answer) ? answer : [answer]
      return selected
        .map((id) => {
          const item = getAddonOptions(g).find((o) => o.id === id && o.visible !== false)
          return item
            ? {
              groupId: g.id,
              title: g.title,
              id: item.id,
              name: item.name,
              price: item.price === '' || item.price == null ? null : Number(item.price),
            }
            : null
        })
        .filter(Boolean)
    })
    .filter(Boolean),
)
// 表單編輯器新增的計價題型也會加入訂單金額。
const customCharges = computed(() =>
  store.fields
    .filter((f) => f.visible !== false && !f.system)
    .map((f) => {
      const answer = customer.value.custom?.[f.id]
      if (!answer) return null
      if (f.type === 'checkbox') {
        return (Array.isArray(answer) ? answer : []).map(label => {
          const option = (f.options || []).find(o => o.label === label)
          return option && option.price !== '' && option.price != null
            ? { title: f.title, name: label, price: Number(option.price) || 0 } : null
        }).filter(Boolean)
      }
      const options =
        f.type === 'select-quantity'
          ? Array.from({ length: Math.min(100, Number(f.maxQuantity || 20)) + 1 }, (_, i) => ({
            label: i === 0 ? '不需要' : `${i} 組`,
            price: i * Number(f.unitPrice || 0),
          }))
          : f.options || []
      const option = options.find((o) => o.label === answer)
      return option && option.price !== '' && option.price != null
        ? { title: f.title, name: answer, price: Number(option.price) || 0 }
        : null
    })
    .flat().filter(Boolean),
)
const addOnTotal = computed(
  () =>
    selectedAddons.value.reduce((n, i) => n + (i.price || 0), 0) +
    customCharges.value.reduce((n, i) => n + i.price, 0),
)
const total = computed(() => cakeTotal.value + addOnTotal.value)
const boxCounts = computed(() => cakeBoxCounts(products, quantities.value))
const shipping = computed(() => calculateShipping(customer.value.shipping, boxCounts.value))
const promoInput = ref('')
const giftSelections = ref({}) // key: 活動ID，value: {口味:數量}
function changeGift({ ruleId, flavor, quantity }) {
  const group = promoResult.value.gifts.find((g) => g.ruleId === ruleId && g.kind === 'cake')
  if (!group || !group.flavors.includes(flavor)) return
  const old = { ...(giftSelections.value[ruleId] || {}) }
  const other = Object.entries(old).reduce(
    (n, [name, q]) => n + (name === flavor ? 0 : Number(q)),
    0,
  )
  old[flavor] = Math.max(0, Math.min(Number(quantity) || 0, group.quantity - other))
  giftSelections.value = { ...giftSelections.value, [ruleId]: old }
}
const giftItems = computed(() =>
  promoResult.value.gifts.flatMap((g) =>
    g.kind === 'cake'
      ? Object.entries(giftSelections.value[g.ruleId] || {})
        .filter(([name, n]) => g.flavors.includes(name) && Number(n) > 0)
        .map(([name, n]) => ({
          name,
          sizeId: g.sizeId,
          size: store.sizes.find((s) => s.id === g.sizeId)?.name || '',
          quantity: Number(n),
          price: 0,
          ruleId: g.ruleId,
        }))
      : [],
  ),
)
const giftsComplete = computed(() =>
  promoResult.value.gifts
    .filter((g) => g.kind === 'cake')
    .every(
      (g) =>
        g.flavors.length > 0 &&
        giftItems.value.filter((i) => i.ruleId === g.ruleId).reduce((n, i) => n + i.quantity, 0) ===
        g.quantity,
    ),
)
const appliedCode = ref('')
function removePromo() {
  appliedCode.value = ''
  promoInput.value = ''
  promoMessage.value = ''
  giftSelections.value = {}
  cloudQuote.value = null
}
const exclusiveCouponApplied = computed(() => {

  const code = appliedCode.value.trim().toUpperCase()
  return (
    !!code &&
    promoResult.value.status === 'valid' &&
    store.promoRules.some(
      (r) =>
        String(r.code || '')
          .trim()
          .toUpperCase() === code &&
        r.replaceOtherPromos === true &&
        r.autoApply !== true,
    )
  )
})
const promoMessage = ref('')
// 活動有效期會定時重新檢查，避免頁面長時間開啟仍保留過期折扣。
const promoClock = ref(Date.now())
let promoClockTimer
onMounted(() => {
  promoClockTimer = setInterval(() => {
    promoClock.value = Date.now()
  }, 30000)
})
onUnmounted(() => clearInterval(promoClockTimer))
const promoResult = computed(() => {
  promoClock.value
  const pricing = priceResult.value
  const result = calculatePromo(appliedCode.value, total.value, boxCounts.value, undefined, {
    discountOrder: store.discountOrder || [],
    amountSubtotal: pricing.amountSubtotal + addOnTotal.value,
    discountableSubtotal: pricing.discountableSubtotal + addOnTotal.value,
    quantityCounts: pricing.normalCounts,
    quantityDiscountCounts: pricing.quantityDiscountCounts,
    allowedCategories: pricing.allowedCategories,
    hasPricePromo: pricing.activities.length > 0,
    priceInfo: pricing,
    addonTotal: addOnTotal.value,
  })
  const visiblePriceActivities = pricing.activities.filter(
    (activity) =>
      store.promoRules.find((rule) => rule.id === activity.ruleId)?.conditionType !== 'special',
  )
  if (cloudCheckoutMode && cloudQuote.value?.signature === quoteSignature.value) {
    return {
      ...cloudQuote.value.promo, priceDiscount: pricing.priceDiscount,
      activities: [...visiblePriceActivities, ...(cloudQuote.value.promo?.activities || [])]
    }
  }
  return {
    ...result,
    activities: [...visiblePriceActivities, ...result.activities],
    priceDiscount: pricing.priceDiscount,
  }
})
// 返回第一步調整數量、優惠失效或贈送上限改變時，自動修正已分配的贈品。
watch(
  () => promoResult.value.gifts,
  (groups) => {
    const next = {}
    let changed = false
    for (const group of groups.filter((g) => g.kind === 'cake')) {
      let slots = Number(group.quantity)
      const current = giftSelections.value[group.ruleId] || {}
      const normalized = {}
      for (const flavor of group.flavors) {
        const count = Math.max(0, Math.min(slots, Number(current[flavor]) || 0))
        if (count > 0) normalized[flavor] = count
        slots -= count
      }
      next[group.ruleId] = normalized
    }
    if (JSON.stringify(next) !== JSON.stringify(giftSelections.value)) giftSelections.value = next
  },
  { immediate: true },
)
const finalTotal = computed(() =>
  cloudCheckoutMode && cloudQuote.value?.signature === quoteSignature.value
    ? Number(cloudQuote.value.total)
    : Math.max(0, total.value - promoResult.value.discount + (shipping.value.fee ?? 0)),
)
// 前兩步不計運費；選擇宅配後才納入。
const footerTotal = computed(() => {
  if (currentStepId.value === 1) return cakeTotal.value
  if (currentStepId.value === 2) return total.value
  if (currentStepId.value === 3)
    return total.value + (customer.value.shipping === 'delivery' ? (shipping.value.fee ?? 0) : 0)
  return finalTotal.value
})
const footerTotalLabel = computed(() =>
  currentStepId.value === 1
    ? '商品小計'
    : currentStepId.value === 2
      ? '商品與加購小計'
      : currentStepId.value === 4
        ? '總金額合計'
        : '商品及運費小計',
)
const footerTotalNote = computed(() => {
  if (currentStepId.value <= 2) return '未含運費及優惠折扣'
  if (!customer.value.shipping) return '尚未選擇取貨方式'
  if (customer.value.shipping === 'pickup') return '面交 / 自取免運費'
  return shipping.value.pending
    ? '運費待確認（尚未計入）'
    : `含運費 NT$ ${shipping.value.fee} 元${currentStepId.value === 4 ? '及優惠折扣' : ''}`
})

function applyPromo() {
  appliedCode.value = promoInput.value.trim()
  cloudQuote.value = null

  promoMessage.value = appliedCode.value
    ? promoResult.value.message
    : ''
}

function jump(target) {
  // 可以返回先前步驟；往後切換需要完成必要欄位。
  if (target > step.value) {
    for (let s = step.value; s < target; s++) {
      if (!validate(s)) {
        step.value = s
        scrollToTop()
        return
      }
    }
  }
  errors.value = {}
  step.value = target
  scrollToTop()
}
function validate(s) {
  errors.value = {}
  notice.value = ''
  const kind = store.steps[s]?.id
  if (kind === 1 && cakeCount.value < 1) {
    notice.value = '請先選擇至少一顆蛋糕。'
    return false
  }
  if (kind === 2) {
    for (const group of store.addonGroups.filter((g) => g.visible !== false && g.required)) {
      if (
        !addonAnswers.value[group.id] ||
        (Array.isArray(addonAnswers.value[group.id]) && !addonAnswers.value[group.id].length)
      ) {
        notice.value = `請選擇「${group.title}」`
        return false
      }
    }
  }
  if (kind === 3 || kind > 4) {
    const c = customer.value
    for (const field of store.fields.filter(
      (f) => f.step === kind && f.visible !== false && f.required,
    )) {
      if (field.id === 'address' && c.shipping !== 'delivery') continue
      const value = field.system ? c[field.id] : c.custom?.[field.id]
      if (value == null || value === '' || (Array.isArray(value) && !value.length))
        errors.value[field.id] = `請填寫${field.title}`
    }
    if (
      kind === 3 &&
      store.fields.some((f) => f.id === 'phone' && f.visible !== false) &&
      c.phone &&
      !/^09\d{8}$/.test(c.phone.replace(/[\s-]/g, ''))
    )
      errors.value.phone = '請輸入正確的台灣手機號碼（09 開頭共 10 碼）'
    if (Object.keys(errors.value).length) {
      notice.value = '還有必填資料尚未完成，請檢查標示的欄位。'
      return false
    }
  }
  if (kind === 4 && !giftsComplete.value) {
    notice.value = '請先選滿活動贈品口味與數量。'
    return false
  }
  return true
}
function next() {
  if (validate(step.value) && step.value < store.steps.length - 1) jump(step.value + 1)
}
function prev() {
  if (step.value > 0) jump(step.value - 1)
}
async function scrollToTop() {
  await nextTick()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
// 雲端訂單由 Firebase Functions 驗證與重新計價。
// 作品集展示訂單，由瀏覽器計算後直接寫入 Firestore。
async function submitOrder() {
  if (submittingOrder.value) return

  if (!store.steps.every((_, index) => validate(index))) {
    notice.value = '請先完成蛋糕數量與訂購資訊。'
    return
  }

  if (!giftsComplete.value) {
    notice.value = '請先選滿贈品口味與數量。'
    return
  }

  const method = enabledPaymentMethods.value.find(
    m => m.id === paymentMethodId.value
  )

  if (!method) {
    notice.value = '請先選擇付款方式'
    return
  }

  const c = customer.value

  const order = {
    name: c.name,
    phone: c.phone,
    line: c.line,
    shipping: c.shipping,
    date: c.date,
    address: c.address,
    note: c.note,
    custom: c.custom,

    items: products
      .filter(p => quantities.value[p.id] > 0)
      .map(p => ({
        id: p.id,
        name: p.name,
        size: p.size,
        sizeId: p.sizeId,
        quantity: quantities.value[p.id],
        price: p.price
      })),

    addons: [
      ...selectedAddons.value,
      ...customCharges.value
    ].map(x => ({ ...x })),

    promoCode:
      promoResult.value.status === 'valid'
        ? appliedCode.value
        : '',

    subtotal: total.value,
    shippingFee: shipping.value.fee,
    discount: promoResult.value.discount,
    gift: promoResult.value.gift,
    giftItems: giftItems.value,
    giftSelections: giftSelections.value,
    activities: promoResult.value.activities,
    total: finalTotal.value,

    orderStatus: 'pending',
    paymentMethodId: method.id,
    paymentMethodName: method.title,
    paymentStatus: 'unpaid',
    shippingPending: shipping.value.pending
  }

  submittingOrder.value = true
  notice.value = ''

  try {
    const saved = await createDemoOrder(order)

    completedOrder.value = {
      ...saved,
      paymentImage:
        method.type === 'manual'
          ? (method.paymentImage || '')
          : ''
    }

    scrollToTop()
  } catch (error) {
    notice.value =
      '展示訂單送出失敗，請稍後再試：' +
      error.message
  } finally {
    submittingOrder.value = false
  }
}

function copyOrder() {
  const items = products
    .filter((p) => quantities.value[p.id] > 0)
    .map(
      (p) => `${p.name}巴斯克 × ${quantities.value[p.id]}／NT$ ${p.price * quantities.value[p.id]}`,
    )
  const c = customer.value
  const text = [
    '【偷吃甜點｜訂購內容】',
    ...items,
    ...selectedAddons.value.map(
      (x) => `${x.title}：${x.name}${x.price == null ? '' : `（NT$ ${x.price}）`}`,
    ),
    ...customCharges.value.map((x) => `${x.title}：${x.name}（NT$ ${x.price}）`),
    `商品合計：NT$ ${total.value}`,
    `運費：${shipping.value.pending ? '待 LINE 確認' : `NT$ ${shipping.value.fee}`}`,
    `優惠碼：${promoResult.value.status === 'valid' ? appliedCode.value : '無'}`,
    `折扣：NT$ ${promoResult.value.discount}`,
    ...(promoResult.value.gift ? [`贈品：${promoResult.value.gift}（贈送口味請寫備註）`] : []),
    `目前預估合計：NT$ ${finalTotal.value}${shipping.value.pending ? '（未含待確認運費）' : ''}`,
    `姓名：${c.name}`,
    `電話：${c.phone}`,
    `LINE 名稱：${c.line}`,
    `取貨方式：${c.shipping === 'delivery' ? '黑貓冷藏宅配' : '面交／自取'}`,
    ...(c.shipping === 'delivery' ? [`宅配地址：${c.address}`] : []),
    `希望日期：${availableDates.find((d) => d.value === c.date)?.label || c.date}`,
    ...(c.note ? [`備註：${c.note}`] : []),
    ...store.fields
      .filter((f) => !f.system && f.visible !== false && c.custom?.[f.id])
      .map(
        (f) =>
          `${f.title}：${Array.isArray(c.custom[f.id]) ? c.custom[f.id].join('、') : c.custom[f.id]}`,
      ),
    '※ 本內容僅供作品集展示，並非正式訂單。',
  ].join('\n')
  if (navigator.clipboard?.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(() => (notice.value = '訂單摘要已複製，可貼到 LINE。'))
      .catch(() => (notice.value = '瀏覽器未允許複製，請確認剪貼簿權限。'))
  } else notice.value = '目前瀏覽器未支援自動複製。'
}
</script>
