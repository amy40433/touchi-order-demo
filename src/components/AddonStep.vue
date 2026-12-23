<!-- 加購選項頁面 -->
<template>
  <section>
    <div class="section-heading">
      <div> 
        <span class="eyebrow">{{ stepInfo.englishSubtitle ?? 'STEP 02 / EXTRAS' }}</span>
        <h2>{{ stepInfo.heading }}</h2>
      </div>
      <p>{{ stepInfo.description }}</p>
    </div>
    <div v-for="group in activeGroups" :key="group.id" class="form-block">
      <div class="question-heading">
        <h3>{{ group.title }} <b v-if="group.required">*</b></h3>
      </div>
      <template v-if="group.type === 'text'"><input class="field" :value="answers[group.id] || ''"
          :placeholder="`請輸入${group.title}`" @input="setAnswer(group.id, $event.target.value)" /></template>
      <template v-else-if="group.type === 'textarea'">
        <textarea class="field" rows="3" :value="answers[group.id] || ''"
          @input="setAnswer(group.id, $event.target.value)"></textarea>
      </template>
      <template v-else-if="group.type === 'date'">
        <select class="field select-field" :value="answers[group.id] || ''"
          @change="setAnswer(group.id, $event.target.value)">
          <option value="">請選擇日期</option>
          <option v-for="date in (group.dates || []).filter((x) => x.visible !== false && x.value)"
            :key="date.id || date.value" :value="date.value">
            {{ date.label || date.value }}
          </option>
        </select>
      </template>
      <template v-else-if="['select', 'select-options', 'select-quantity'].includes(group.type)">
        <select class="field select-field" :value="answers[group.id] ?? ''"
          @change="setAnswer(group.id, $event.target.value)">
          <option value="">請選擇</option>
          <option v-for="opt in visibleOptions(group)" :key="opt.id" :value="opt.id">
            {{ opt.name }}{{ priceText(opt) }}
          </option>
        </select>
      </template>
      <template v-else-if="group.type === 'checkbox'">
        <div class="candle-list">
          <label v-for="opt in visibleOptions(group)" :key="opt.id" class="choice-card"
            :class="{ chosen: (answers[group.id] || []).includes(opt.id) }">
            <input type="checkbox" :checked="(answers[group.id] || []).includes(opt.id)"
              @change="toggleAnswer(group.id, opt.id, $event.target.checked)" />
            <span class="choice-name">{{ opt.name }}</span><span v-if="opt.price !== '' && opt.price != null"
              class="choice-price">{{
                priceText(opt)
              }}</span>
          </label>
        </div>
      </template>
      <template v-else>
        <div class="candle-list">
          <label v-for="opt in visibleOptions(group)" :key="opt.id" class="choice-card"
            :class="{ chosen: answers[group.id] === opt.id }">
            <input type="radio" :name="group.id" :checked="answers[group.id] === opt.id"
              @change="setAnswer(group.id, opt.id)" />
            <img v-if="group.type === 'image-radio'" class="candle-photo" :src="resolveAssetImage(opt.image)"
              :alt="opt.name" />
            <span class="choice-name">{{ opt.name }}</span><span v-if="opt.price !== '' && opt.price != null"
              class="choice-price">{{
                priceText(opt)
              }}</span>
            <span class="fake-radio" aria-hidden="true"></span>
          </label>
        </div>
      </template>
    </div>
  </section>
</template>

<script setup>
import { resolveAssetImage } from '../data/assetPaths.js'
// 和 STEP 03 共用題型概念；STEP 02 的資料以 addonGroups 為唯一來源。
import { computed } from 'vue'
import { store } from '../data/demoStore'
import { getAddonOptions } from '../data/addonOptions'
const props = defineProps({ answers: { type: Object, required: true } })
const emit = defineEmits(['update:answers'])
const activeGroups = computed(() => store.addonGroups.filter((g) => g.visible !== false))
const stepInfo = computed(
  () => store.steps.find((s) => s.id === 2) || { heading: '加購選項', description: '' },
)
function visibleOptions(group) {
  return getAddonOptions(group)
}
function priceText(opt) {
  return opt.price === '' || opt.price == null
    ? ''
    : Number(opt.price)
      ? `（＋NT$ ${opt.price}）`
      : '（免費）'
}
function setAnswer(id, value) {
  emit('update:answers', { ...props.answers, [id]: value })
}
function toggleAnswer(id, value, checked) {
  const before = Array.isArray(props.answers[id]) ? props.answers[id] : []
  setAnswer(id, checked ? [...before, value] : before.filter((x) => x !== value))
}
</script>
