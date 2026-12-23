<!-- 確認訂單頁面 -->
<template>
  <section>
    <div class="section-heading">
      <div>
        <span class="eyebrow">{{ stepInfo.englishSubtitle ?? 'STEP 04 / REVIEW' }}</span>
        <h2>{{ stepInfo.heading }}</h2>
      </div>
      <p>{{ stepInfo.description }}</p>
    </div>
    <div class="review-panel">
      <div class="review-title">
        <h3>訂購蛋糕</h3>
        <button type="button" @click="emit('edit', 0)">修改 <i class="fa fa-pencil-square-o" aria-hidden="true"></i>
        </button>
      </div>
      <div v-if="!chosen.length" class="empty-text">尚未選擇蛋糕</div>
      <div v-for="p in chosen" :key="p.id" class="summary-row">
        <span>{{ p.name }} {{ sizeName(p) }} <small>× {{ quantities[p.id] }}</small></span><strong>NT$ {{
          displayItemPrice(p).toLocaleString() }}</strong>
      </div>
    </div>
    <div class="review-panel">
      <div class="review-title">
        <h3>加購選項</h3>
        <button type="button" @click="emit('edit', 1)">修改 <i class="fa fa-pencil-square-o" aria-hidden="true"></i>
        </button>
      </div>
      <div v-for="item in addonSelections" :key="item.id" class="summary-row">
        <span>{{ item.title }}：{{ item.name }}</span><strong>{{ item.price === null ? '—' : `NT$ ${item.price}`
        }}</strong>
      </div>
      <p v-if="!addonSelections.length" class="field-help">未選擇加購項目</p>
    </div>
    <div v-if="customCharges.length" class="review-panel">
      <h3>其他加購</h3>
      <div v-for="item in customCharges" :key="item.title" class="summary-row">
        <span>{{ item.title }}：{{ item.name }}</span><strong>NT$ {{ item.price }}</strong>
      </div>
    </div>
    <div class="review-panel">
      <div class="review-title">
        <h3>訂購人資訊</h3>
        <button type="button" @click="emit('edit', 2)">修改 <i class="fa fa-pencil-square-o" aria-hidden="true"></i>
        </button>
      </div>
      <div class="summary-row muted">
        <span>姓名</span><strong>{{ customer.name || '未填寫' }}</strong>
      </div>
      <div class="summary-row muted">
        <span>聯絡電話</span><strong>{{ customer.phone || '未填寫' }}</strong>
      </div>
      <div class="summary-row muted">
        <span>LINE 名稱</span><strong>{{ customer.line || '未填寫' }}</strong>
      </div>
      <div class="summary-row muted">
        <span>取貨方式</span><strong>{{
          customer.shipping === 'delivery'
            ? '黑貓冷藏宅配'
            : customer.shipping === 'pickup'
              ? '面交／自取'
              : '尚未選擇'
        }}</strong>
      </div>
      <div v-if="customer.shipping === 'delivery'" class="summary-row muted">
        <span>宅配地址</span><strong>{{ customer.address || '未填寫' }}</strong>
      </div>
      <div class="summary-row muted">
        <span>希望{{ customer.shipping === 'delivery' ? '到貨' : '取貨' }}日期</span><strong>{{ dateText }}</strong>
      </div>
      <div v-if="customer.note" class="summary-row muted">
        <span>備註</span><strong>{{ customer.note }}</strong>
      </div>
      <div v-for="f in store.fields.filter((x) => !x.system && x.visible !== false)" :key="f.id"
        class="summary-row muted">
        <span>{{ f.title }}</span><strong>{{
          Array.isArray(customer.custom?.[f.id])
            ? customer.custom[f.id].join('、')
            : customer.custom?.[f.id] || '未填寫'
        }}</strong>
      </div>
    </div>
    <div class="review-panel">
      <h3 class="payment-title">付款方式</h3>
      <label v-for="method in enabledPaymentMethods" :key="method.id" class="payment-choice">
        <input type="radio" name="payment" :value="method.id" :checked="paymentMethodId === method.id"
          @change="emit('update:paymentMethodId', method.id)" />
        <span>{{ method.title }}</span>
      </label>
      <p v-if="selectedPayment?.note" class="field-help payment-method-note">
        <i class="fa fa-exclamation-circle" aria-hidden="true"></i> 
         {{ selectedPayment.note }}</p>
      <p v-if="!enabledPaymentMethods.length" class="field-help">目前尚未開放付款方式，請聯繫店家。</p>
      <div class="payment-info">
        <strong>{{ store.paymentInstructionsTitle }}</strong>
        <p>{{ store.paymentInstructionsText }}</p>
      </div>
    </div>
    <div class="review-panel">
      <div class="review-title">
        <h3>優惠碼</h3>
      </div>
      <div class="coupon-row">
        <input class="field" :value="promoCode" :disabled="promoApplied" placeholder="輸入優惠碼"
          @input="emit('update:promoCode', $event.target.value)" /><button v-if="promoApplied" type="button"
          class="btn coupon-remove" aria-label="移除優惠碼" title="移除優惠碼" @click="emit('removePromo')">
          <i class="fa fa-trash-o" aria-hidden="true"></i></button><button v-else type="button" class="btn apply-btn"
          @click="emit('applyPromo')">
          套用
        </button>
      </div>
      <p v-if="promoMessage" class="field-help promo-result">{{ promoMessage }}</p>
      <p v-if="promoReplacement && promoApplied" class="field-help coupon-replacement-note">
        此優惠不可與其他優惠併用，已取代其他優惠活動。
      </p>
    </div>
    <div class="review-panel activity-panel">
      <div class="review-title">
        <h3>優惠活動</h3>
      </div>
      <p v-if="!activities.length" class="field-help">目前尚未符合優惠活動。</p>
      <div v-for="activity in activities" :key="activity.ruleId" class="activity-entry">
        <strong><i class="fa fa-check" aria-hidden="true"></i> 已符合 {{ activity.title }}</strong>
        <p v-if="activity.description" class="field-help">{{ activity.description }}</p>
        <template v-for="g in giftRules.filter((x) => x.ruleId === activity.ruleId)" :key="g.ruleId">
          <template v-if="g.kind === 'cake'">
            <div class="activity-gift-head">
              <strong>贈送 {{ giftSizeName(g.sizeId) }}甜點 × {{ g.quantity }}</strong><span>免費</span>
            </div>
            <p class="field-help">限本次活動指定口味；最多贈送 {{ g.quantity }} 顆。</p>
            <div v-if="!g.flavors.length" class="gift-error">
              此活動尚未設定可選贈品口味，請聯絡店家。
            </div>
            <div v-for="flavor in g.flavors" :key="flavor" class="gift-flavor-line">
              <span>{{ flavor }}</span>
              <div class="gift-stepper">
                <button type="button" :disabled="giftCount(g.ruleId, flavor) === 0" @click="
                  emit('changeGift', {
                    ruleId: g.ruleId,
                    flavor,
                    quantity: giftCount(g.ruleId, flavor) - 1,
                  })
                  " aria-label="減少贈品">
                  −</button><span>{{ giftCount(g.ruleId, flavor) }}</span><button type="button"
                  :disabled="giftSelected(g.ruleId) >= g.quantity" @click="
                    emit('changeGift', {
                      ruleId: g.ruleId,
                      flavor,
                      quantity: giftCount(g.ruleId, flavor) + 1,
                    })
                    " aria-label="增加贈品">
                  ＋
                </button>
              </div>
            </div>
            <div class="gift-progress">
              <span>已選 {{ giftSelected(g.ruleId) }} / 可選 {{ g.quantity }} 顆</span>
              <strong>
                <template v-if="giftSelected(g.ruleId) === g.quantity">
                  <i class="fa fa-check" aria-hidden="true"></i>
                  分配完成
                </template>

                <template v-else>
                  剩餘 {{ g.quantity - giftSelected(g.ruleId) }} 顆
                </template>
              </strong>
            </div>
            <div class="gift-progress-track">
              <span :style="{
                width: (g.quantity ? (giftSelected(g.ruleId) / g.quantity) * 100 : 0) + '%',
              }"></span>
            </div>
          </template>
          <p v-else class="field-help">贈品：{{ g.description }} × {{ g.quantity }}</p>
        </template>
      </div>
    </div>
    <div class="total-box">
      <div class="summary-row muted">
        <span>蛋糕小計</span><strong>NT$ {{ cakeTotal.toLocaleString() }}</strong>
      </div>
      <div v-if="addonTotal > 0" class="summary-row muted">
        <span>加購小計</span><strong>NT$ {{ addonTotal.toLocaleString() }}</strong>
      </div>
      <div class="summary-row muted">
        <span>商品合計</span><strong>NT$ {{ (cakeTotal + addonTotal).toLocaleString() }}</strong>
      </div>
      <div v-if="customer.shipping === 'delivery'" class="summary-row muted">
        <span>冷藏宅配運費
          <a v-if="customer.shipping === 'delivery'" class="shipping-link" href="/?page=shipping" target="_blank"
            rel="noopener noreferrer">查看運費 <i class="fa fa-pencil-square-o" aria-hidden="true"></i>
          </a></span><strong>{{ shipping.pending ? '待確認' : `NT$ ${shipping.fee}`
          }}</strong>
      </div>
      <div class="summary-row muted">
        <span>優惠折抵</span><strong>− NT$ {{ discount.toLocaleString() }}</strong>
      </div>
      <div v-if="giftRules.length" class="summary-row">
        <span>優惠贈品</span><strong>{{ giftSummary }}</strong>
      </div>
      <div class="grand-total">
        <span>{{ shipping.pending ? '目前合計（未含待確認運費）' : '總金額' }}</span><strong>NT$ {{ finalTotal.toLocaleString()
        }}</strong>
      </div>
      <!-- <p>
        {{
          shipping.pending ? '運費尚待確認，以上並非最終金額。' : '以上是依目前設定試算的預估金額。'
        }}
        訂單與付款金額有疑慮請聯繫官方LINE。
      </p> -->
    </div>
    <div v-if="store.followupTitle || store.followupText" class="notice">
      <strong v-if="store.followupTitle"><i class="fa fa-check-circle" aria-hidden="true"></i> {{ store.followupTitle }}</strong>
      <p v-if="store.followupText">{{ store.followupText }}</p>
    </div>
  </section>
</template>

<script setup>
// 步驟四：計算並顯示訂單摘要，提供返回修改功能。
import { computed } from 'vue'
import { products, availableDates } from '../data/shop'
import { enabledPaymentMethods as getAvailablePaymentMethods } from '../data/paymentMethods.js'
import { store } from '../data/demoStore'
import { getAddonOptions } from '../data/addonOptions'
const props = defineProps({
  quantities: Object,
  addonAnswers: Object,
  customer: Object,
  shipping: Object,
  discount: Number,
  priceInfo: { type: Object, default: () => ({}) },
  promoApplied: Boolean,
  gift: String,
  activities: { type: Array, default: () => [] },
  giftRules: { type: Array, default: () => [] },
  giftSelections: { type: Object, default: () => ({}) },
  finalTotal: Number,
  promoCode: String,
  promoMessage: String,
  promoReplacement: Boolean,
  paymentMethodId: { type: String, default: '' },
})
const emit = defineEmits(['edit', 'update:promoCode', 'applyPromo', 'removePromo', 'changeGift', 'update:paymentMethodId'])
const enabledPaymentMethods = computed(() => getAvailablePaymentMethods(store.paymentMethods || []))
const selectedPayment = computed(() => enabledPaymentMethods.value.find(m => m.id === props.paymentMethodId))
const stepInfo = computed(
  () => store.steps.find((s) => s.id === 4) || { heading: '確認訂單', description: '' },
)
const chosen = computed(() => products.filter((p) => props.quantities[p.id] > 0))
const cakeTotal = computed(
  () =>
    props.priceInfo?.subtotal ??
    chosen.value.reduce((n, p) => n + p.price * props.quantities[p.id], 0),
)
const displayItemPrice = (p) => {
  const line = props.priceInfo?.lines?.find((l) => l.id === p.id)
  return line
    ? line.regularQty * line.price + line.specialSubtotal
    : p.price * props.quantities[p.id]
}
const addonSelections = computed(() =>
  store.addonGroups
    .filter((g) => g.visible !== false)
    .flatMap((g) => {
      const response = props.addonAnswers?.[g.id]
      if (response == null || response === '' || (Array.isArray(response) && !response.length))
        return []
      if (['text', 'textarea', 'date'].includes(g.type))
        return [{ id: g.id, title: g.title, name: String(response), price: null }]
      const chosen = Array.isArray(response) ? response : [response]
      return chosen
        .map((id) => {
          const option = getAddonOptions(g).find((o) => o.id === id)
          return option
            ? {
              id: g.id + '-' + id,
              title: g.title,
              name: option.name,
              price: option.price === '' || option.price == null ? null : Number(option.price),
            }
            : null
        })
        .filter(Boolean)
    }),
)
const customCharges = computed(() =>
  store.fields
    .filter((f) => !f.system && f.visible !== false)
    .map((f) => {
      const answer = props.customer.custom?.[f.id]
      if (!answer) return null
      const options =
        f.type === 'select-quantity'
          ? Array.from({ length: Math.min(100, Number(f.maxQuantity || 20)) + 1 }, (_, i) => ({
            label: i === 0 ? '不需要' : `${i} 組`,
            price: i * Number(f.unitPrice || 0),
          }))
          : f.options || []
      const o = options.find((x) => x.label === answer)
      return o && o.price !== '' && o.price != null
        ? { title: f.title, name: answer, price: Number(o.price) || 0 }
        : null
    })
    .filter(Boolean),
)
const addonTotal = computed(
  () =>
    addonSelections.value.reduce((n, x) => n + (x.price || 0), 0) +
    customCharges.value.reduce((n, x) => n + x.price, 0),
)
const sizeName = (p) =>
  store.sizes.find((s) => s.id === p.sizeId)?.name ||
  (/吋/.test(String(p.size)) ? String(p.size) : `${p.size} 吋`)
const giftSizeName = (id) => store.sizes.find((s) => s.id === id)?.name || ''
const giftCount = (ruleId, flavor) => Number(props.giftSelections?.[ruleId]?.[flavor] || 0)
const giftSelected = (ruleId) =>
  Object.values(props.giftSelections?.[ruleId] || {}).reduce((n, q) => n + Number(q || 0), 0)
const giftSummary = computed(() =>
  props.giftRules
    .map((g) =>
      g.kind === 'cake'
        ? g.flavors
          .filter((f) => giftCount(g.ruleId, f) > 0)
          .map((f) => `${giftSizeName(g.sizeId)}${f} × ${giftCount(g.ruleId, f)}`)
          .join('、') || '待選擇口味'
        : `${g.description} × ${g.quantity}`,
    )
    .join('；'),
)
const dateText = computed(
  () =>
    availableDates.find((d) => d.value === props.customer.date)?.label ||
    props.customer.date ||
    '未填寫',
)
</script>
