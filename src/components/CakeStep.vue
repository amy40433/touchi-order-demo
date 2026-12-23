<!-- 選擇蛋糕頁面 -->
<template>
  <section>
    <div class="section-heading">
      <div>
        <span class="eyebrow">{{ stepInfo.englishSubtitle ?? 'STEP / CAKES' }}</span>
        <h2>{{ stepInfo.heading }}</h2>
      </div>
      <p>{{ stepInfo.description }}</p>
    </div>
    <div v-for="category in visibleCategories" :key="category.id" class="cake-category-section">
      <h3 v-if="!category.hideTitle" class="cake-category-title">{{ category.name }}</h3>
      <div class="product-grid">
        <article v-for="flavor in flavorsFor(category.id)" :key="flavor.id" class="product-card"
          :class="{ selected: countFlavor(flavor) > 0 }">
          <span v-if="flavor.newArrivalLabel?.trim()" class="new-arrival">{{ flavor.newArrivalLabel.trim() }}</span>
          <div class="product-photo">
            <img :src="resolveAssetImage(flavor.image)" :alt="flavor.name" />
            <span v-if="countFlavor(flavor) > 0" class="selected-tag">已選 {{ countFlavor(flavor) }}</span>
          </div>
          <div class="product-body">
            <h3>{{ flavor.name }}</h3>
            <p class="product-description">{{ flavor.description }}</p>
            <div v-for="variant in enabledVariants(flavor)" :key="variant.id" class="cake-variant-line">
              <div>
                <strong>{{ sizeName(variant) }}</strong><span><template v-if="salePrice(variant) !== null">
                    <strong class="special-price">NT$ {{ salePrice(variant).toLocaleString() }}</strong>
                    <del class="original-price">NT$ {{ Number(variant.price).toLocaleString() }}</del>
                  </template>
                  <template v-else>NT$ {{ Number(variant.price).toLocaleString() }}</template></span>
              </div>
              <div class="stepper" :aria-label="`${flavor.name}${sizeName(variant)}數量`">
                <button type="button" :disabled="!quantities[variant.id]" @click="change(variant.id, -1)">
                  －</button><span>{{ quantities[variant.id] || 0 }}</span><button type="button"
                  @click="change(variant.id, 1)">＋</button>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
    <section v-if="currentOffers.length" class="current-offers" aria-label="目前的優惠活動">
      <h3>目前的優惠活動</h3>
      <div v-for="offer in currentOffers" :key="offer.id" class="current-offer-row">
        <div class="current-offer-copy">
          <i class="fa fa-circle" aria-hidden="true"></i>
          <strong>{{ offer.title }}</strong>
          <p v-if="offer.description">{{ offer.description }}</p>
        </div>
        <span v-if="offer.complete" class="current-offer-complete"><i class="fa fa-check" aria-hidden="true"></i>
          已符合</span>
        <span v-else class="current-offer-pending">未符合</span>
      </div>
    </section>
    <p v-if="hasPricePromotion" class="price-promotion-note">
      <i class="fa fa-exclamation-circle" aria-hidden="true"></i>
      已享特價的商品不計入滿額折扣及滿額贈送的活動
    </p>
  </section>
</template>
<script setup>
import { resolveAssetImage } from '../data/assetPaths.js'
import { computed } from 'vue'
import { store } from '../data/demoStore'
import { products } from '../data/shop'
import { calculatePromo, cakeBoxCounts, calculatePricePromotions } from '../data/rules'
const props = defineProps({
  quantities: { type: Object, required: true },
  exclusiveCoupon: Boolean,
  offerClock: Number,
})
const emit = defineEmits(['update:quantities'])
const salePrice = (variant) => {
  props.offerClock
  if (props.exclusiveCoupon) return null
  const now = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 16)
  const rows = store.promoRules
    .filter(
      (r) =>
        r.conditionType === 'special' &&
        r.enabled !== false &&
        r.autoApply === true &&
        (!r.startAt || r.startAt <= now) &&
        (!r.endAt || r.endAt >= now),
    )
    .flatMap((r) => r.specialItems || [])
  const matching = rows.filter(
    (t) =>
      t.skuId === variant.id &&
      Number(t.salePrice) >= 0 &&
      Number(t.salePrice) < Number(variant.price),
  )
  return matching.length ? Math.min(...matching.map((t) => Number(t.salePrice))) : null
}
const stepInfo = computed(
  () => store.steps.find((s) => s.id === 1) || { heading: '選擇蛋糕', description: '' },
)
const sizeName = (v) =>
  store.sizes.find((s) => s.id === v.sizeId)?.name ||
  (/吋/.test(String(v.size)) ? String(v.size) : `${v.size} 吋`)
const enabledVariants = (p) =>
  (p.variants || []).filter((v) => v.enabled !== false && v.price !== '' && v.price != null)
const visibleFlavors = computed(() =>
  store.products.filter((p) => p.visible !== false && enabledVariants(p).length),
)
const visibleCategories = computed(() =>
  store.categories.filter(
    (c) =>
      c.visible !== false && visibleFlavors.value.some((p) => (p.categoryId || 'basque') === c.id),
  ),
)
const flavorsFor = (id) => visibleFlavors.value.filter((p) => (p.categoryId || 'basque') === id)
const countFlavor = (p) =>
  enabledVariants(p).reduce((n, v) => n + Number(props.quantities[v.id] || 0), 0)
// 實際有商品享有特價／組合價時才顯示簡短提醒，不依活動名稱拼接文字。
const hasPricePromotion = computed(() => {
  props.offerClock
  if (props.exclusiveCoupon) return false
  const pricing = calculatePricePromotions(products, props.quantities, store.promoRules)
  return pricing.activities.some((activity) => activity.benefitType === 'price')
})
// 購物頁僅預覽活動「購買條件」是否達標，並非提前套用優惠碼。
const currentOffers = computed(() => {
  props.offerClock
  const now = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 16)
  const counts = cakeBoxCounts(products, props.quantities)
  const pricing = calculatePricePromotions(products, props.quantities, store.promoRules, now)
  const simulation = calculatePromo('', pricing.subtotal, counts, store.promoRules, {
    priceInfo: pricing,
    discountOrder: store.discountOrder || [],
  })
  const applied = new Set(
    [...pricing.activities, ...simulation.activities].map((activity) => activity.ruleId),
  )
  // 私人優惠碼與指定商品特價不在公開活動清單重複顯示。
  return store.promoRules
    .filter(
      (r) =>
        r.enabled !== false &&
        r.autoApply === true &&
        r.conditionType !== 'special' &&
        (!r.startAt || r.startAt <= now) &&
        (!r.endAt || r.endAt >= now),
    )
    .map((r, index) => ({
      id: r.id || r.code || index,
      title: r.title || '優惠活動',
      description: String(r.label || '').trim(),
      complete: applied.has(r.id),
    }))
})
function change(id, delta) {
  emit('update:quantities', {
    ...props.quantities,
    [id]: Math.max(0, (props.quantities[id] || 0) + delta),
  })
}
</script>
