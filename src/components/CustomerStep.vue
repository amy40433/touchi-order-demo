<!-- 訂購資訊頁面 -->
<template>
  <section>
    <div class="section-heading">
      <div>
        <span class="eyebrow">{{ stepInfo.englishSubtitle ?? 'STEP / CONTACT' }}</span>
        <h2>{{ stepInfo.heading }}</h2>
      </div>
      <p>{{ stepInfo.description }}</p>
    </div>
    <div class="customer-grid">
      <template v-for="f in displayedFields" :key="f.id">
        <!-- 固定系統欄位：名稱、必填、顯示與排列順序由後台控制 -->
        <label v-if="
          ['name', 'phone', 'line', 'address'].includes(f.id) &&
          (f.id !== 'address' || customer.shipping === 'delivery')
        " class="field-group" :class="{ full: ['line', 'address'].includes(f.id) }">
          <h3>{{ f.title }} <b v-if="f.required">*</b></h3>
          <input class="field" :class="{ invalid: errors[f.id] }" :value="customer[f.id] || ''"
            :placeholder="f.id === 'phone' ? '09xxxxxxxx' : `請輸入${f.title}`"
            :inputmode="f.id === 'phone' ? 'tel' : undefined" @input="setField(f.id, $event.target.value)" />
          <small v-if="errors[f.id]" class="error">{{ errors[f.id] }}</small>
        </label>
        <div v-else-if="f.id === 'shipping'" class="field-group full">
          <h3>{{ f.title }} <b v-if="f.required">*</b></h3>
          <div class="shipping-options">
            <label class="shipping-option" :class="{ chosen: customer.shipping === 'pickup' }">
              <input type="radio" name="shipping" value="pickup" :checked="customer.shipping === 'pickup'"
                @change="setField('shipping', 'pickup')" />
                <span class="shipping-icon"><i class="fa fa-handshake-o" aria-hidden="true"></i></span>
                <strong>面交 / 自取</strong>
                <span class="fake-radio"></span>
            </label>
            <label class="shipping-option" :class="{ chosen: customer.shipping === 'delivery' }">
              <input type="radio"
                name="shipping" value="delivery" :checked="customer.shipping === 'delivery'"
                @change="setField('shipping', 'delivery')" />
                <span class="shipping-icon"><i class="fa fa-truck" aria-hidden="true"></i></span>
                <strong>黑貓冷藏宅配</strong>
                <span class="fake-radio"></span>
            </label>
          </div>
          <p v-if="customer.shipping === 'pickup'" class="pickup-help">
            請 LINE 私訊我們約定面交／自取地點。
          </p>
          <a v-else-if="customer.shipping === 'delivery'" href="/?page=shipping" target="_blank"
            rel="noopener noreferrer" class="shipping-link">查看黑貓冷藏宅配運費與免運規則 ↗</a>
        </div>
        <label v-else-if="f.id === 'date'" class="field-group full">
          <h3>{{ f.title }} <b v-if="f.required">*</b></h3>
          <select class="field select-field" :class="{ invalid: errors.date }" :value="customer.date"
            @change="setField('date', $event.target.value)">
            <option value="">請選擇日期</option>
            <option v-for="d in availableDates" :key="d.value" :value="d.value">
              {{ d.label }}
            </option>
          </select>
          <small v-if="errors.date" class="error">{{ errors.date }}</small><small class="field-help">實際到貨日期以宅配公司為主</small>
        </label>
        <label v-else-if="f.id === 'note'" class="field-group full">
          <h3>{{ f.title }} <b v-if="f.required">*</b></h3>
          <textarea class="field" rows="3" :value="customer.note || ''"
            @input="setField('note', $event.target.value)"></textarea><small v-if="errors.note" class="error">{{
              errors.note }}</small></label>
        <!-- 後台自訂題目，自動生成到第三步 -->
        <div v-else-if="!f.system" class="field-group full">
          <h3>{{ f.title }} <b v-if="f.required">*</b></h3>
          <input v-if="f.type === 'text'" class="field" :value="customer.custom?.[f.id] || ''"
            @input="setCustom(f.id, $event.target.value)" :placeholder="`請輸入${f.title}`" />
          <textarea v-else-if="f.type === 'textarea'" class="field" rows="3" :value="customer.custom?.[f.id] || ''"
            @input="setCustom(f.id, $event.target.value)"></textarea>
          <select v-else-if="f.type === 'date'" class="field select-field" :value="customer.custom?.[f.id] || ''"
            @change="setCustom(f.id, $event.target.value)">
            <option value="">請選擇日期</option>
            <option v-for="date in (f.dates || []).filter((d) => d.visible !== false)" :key="date.value"
              :value="date.value">
              {{ date.label }}
            </option>
          </select>
          <select v-else-if="['select', 'select-quantity', 'select-options'].includes(f.type)" class="field"
            :value="customer.custom?.[f.id] || ''" @change="setCustom(f.id, $event.target.value)">
            <option value="">請選擇</option>
            <option v-for="(o, i) in fieldOptions(f)" :key="i" :value="o.label">
              {{ o.label }}{{ o.price !== '' && o.price != null ? `（＋NT$${o.price}）` : '' }}
            </option>
          </select>
          <div v-else-if="['radio', 'image-radio'].includes(f.type)" class="custom-choice-list">
            <label v-for="(o, i) in f.options || []" :key="i"><input type="radio" :name="f.id"
                :checked="customer.custom?.[f.id] === o.label" @change="setCustom(f.id, o.label)" /><img
                v-if="f.type === 'image-radio'" :src="resolveAssetImage(o.image)" class="custom-option-img" />
              {{ o.label
              }}<span v-if="o.price !== '' && o.price != null">（＋NT$ {{ o.price }}）</span></label>
          </div>
          <div v-else-if="f.type === 'checkbox'" class="custom-choice-list">
            <label v-for="(o, i) in f.options || []" :key="i"><input type="checkbox"
                :checked="(customer.custom?.[f.id] || []).includes(o.label)"
                @change="toggleCustom(f.id, o.label, $event.target.checked)" />
              {{ o.label
              }}<span v-if="o.price !== '' && o.price != null">（＋NT$ {{ o.price }}）</span></label>
          </div>
          <small v-if="errors[f.id]" class="error">{{ errors[f.id] }}</small>
        </div>
      </template>
    </div>
  </section>
</template>

<script setup>
import { resolveAssetImage } from '../data/assetPaths.js'
// 訂購資訊與後台的 fields 共用；一般文字題、單選、複選及下拉題自動呈現。
import { computed } from 'vue'
import { availableDates } from '../data/shop'
import { store } from '../data/demoStore'
const props = defineProps({
  customer: { type: Object, required: true },
  stepId: { type: Number, default: 3 },
  errors: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['update:customer'])
const displayedFields = computed(() =>
  store.fields.filter((f) => f.step === props.stepId && f.visible !== false),
)
const stepInfo = computed(
  () => store.steps.find((s) => s.id === props.stepId) || { heading: '訂購資訊', description: '' },
)
function fieldOptions(f) {
  return f.type === 'select-quantity'
    ? Array.from({ length: Math.min(100, Number(f.maxQuantity || 20)) + 1 }, (_, n) => ({
      label: n === 0 ? '不需要' : `${n} 組`,
      price: n === 0 ? '' : n * Number(f.unitPrice || 0),
    }))
    : f.options || []
}
function setField(key, value) {
  emit('update:customer', { ...props.customer, [key]: value })
}
function setCustom(key, value) {
  emit('update:customer', { ...props.customer, custom: { ...props.customer.custom, [key]: value } })
}
function toggleCustom(key, label, checked) {
  const current = props.customer.custom?.[key] || []
  setCustom(key, checked ? [...current, label] : current.filter((v) => v !== label))
}
</script>
