<template>
  <div class="addon-editor" :class="{ 'builder-addons': showTools }">
    <aside v-if="showTools" class="admin-builder-tools">
      <h3>新增類型</h3>
      <button
        v-for="kind in kinds"
        :key="kind.id"
        type="button"
        draggable="true"
        @dragstart="startNew($event, kind.id)"
        @dragend="finishDrag"
        @click="append(kind.id)"
      >
        <span v-if="kind.id === 'text'" class="plain-t-icon">T</span
        ><i v-else class="fa" :class="kind.icon" aria-hidden="true"></i
        ><span>{{ kind.label }}</span>
      </button>
      <p>點擊新增至最後，或拖曳至兩道加購題目之間。</p>
    </aside>
    <div class="addon-editor-list">
      <section
        v-for="(group, index) in groups"
        :key="group.id"
        class="management-card addon-group-admin addon-editor-group"
        :class="{
          'is-hidden': group.visible === false,
          'addon-insert-before': insertIndex === index,
        }"
        @dragover.prevent="hoverInsertion($event, index)"
        @drop.prevent.stop="finishDrop(index)"
      >
        <div class="addon-group-header">
          <button
            class="sort-handle"
            draggable="true"
            title="拖曳整個加購題目"
            @dragstart.stop="startExisting($event, index)"
            @dragend="finishDrag"
          >
            ⠿
          </button>
          <input
            class="group-inline-title"
            v-model="group.title"
            placeholder="加購題目名稱"
            aria-label="加購題目名稱"
          />
          <div class="item-menu-wrap">
            <button class="dots-button" @click="menu = menu === group.id ? '' : group.id">
              ···
            </button>
            <div v-if="menu === group.id" class="admin-popmenu addon-type-menu">
              <button
                @click="
                  group.visible = group.visible === false ? true : false;
                  menu = ''
                "
              >
                {{ group.visible === false ? '顯示' : '隱藏' }}
              </button>
              <div class="menu-section-label">改變類別</div>
              <button v-for="kind in kinds" :key="kind.id" @click="changeType(group, kind.id)">
                {{ kind.label }}
              </button>
              <button class="danger" @click="removeGroup(index)">刪除加購項目</button>
            </div>
          </div>
        </div>
        <div class="addon-editor-body">
          <div class="addon-required-line">
            <label><input type="checkbox" v-model="group.required" /> 必填</label>
          </div>
          <div v-if="group.type === 'select-quantity'" class="addon-quantity-settings">
            <label
              >每組價格（元）<input
                type="number"
                min="0"
                v-model="group.unitPrice"
                placeholder="不顯示價格"
            /></label>
            <label
              >最大可選組數<input
                type="number"
                min="1"
                max="100"
                v-model.number="group.maxQuantity"
            /></label>
          </div>
          <div v-else-if="['text', 'textarea'].includes(group.type)" class="addon-type-help">
            此題型不需要設定選項，前台會顯示{{
              group.type === 'text' ? '單行文字' : '多行文字'
            }}輸入框。
          </div>
          <div v-else-if="group.type === 'date'" class="addon-date-options">
            <div
              v-for="(date, i) in group.dates || []"
              :key="date.id || i"
              class="addon-option-row"
            >
              <input
                type="date"
                :value="date.value || ''"
                @input="
                  date.value = $event.target.value;
                  date.label = date.value?.replaceAll('-', '/') || ''
                "
              />
              <button class="delete-x" type="button" @click="group.dates.splice(i, 1)">
                <i class="fa fa-trash-o" aria-hidden="true"></i>
              </button>
            </div>
            <button
              class="admin-dashed-btn"
              type="button"
              @click="(group.dates ??= []).push({ id: uid(), value: '', label: '', visible: true })"
            >
              ＋ 新增日期
            </button>
          </div>
          <template v-else>
            <div
              v-for="(option, oi) in group.options || []"
              :key="option.id"
              class="addon-option-row"
              :class="{
                'is-hidden': option.visible === false,
                'addon-option-insert': optionInsert === group.id + '-' + oi,
              }"
              @dragover.prevent.stop="hoverOption(group, oi)"
              @drop.prevent.stop="dropOption(group, oi)"
            >
              <button
                class="sort-handle option-handle"
                draggable="true"
                title="拖曳選項"
                @dragstart.stop="startOption($event, group, oi)"
                @dragend="finishDrag"
              >
                ☰
              </button>
              <div v-if="group.type === 'image-radio'" class="image-editor small-image">
                <img
                  :src="resolveAssetImage(option.image)"
                  :alt="option.name"
                  title="點擊修改圖片"
                  @click="$emit('image', option)"
                />
              </div>
              <label class="option-label">名稱<input v-model="option.name" /></label>
              <label class="option-price"
                >價格（可留空）<input
                  v-model="option.price"
                  type="number"
                  min="0"
                  placeholder="不顯示價格"
              /></label>
              <div class="item-menu-wrap">
                <button
                  class="dots-button"
                  @click="menu = menu === 'opt-' + option.id ? '' : 'opt-' + option.id"
                >
                  ···
                </button>
                <div v-if="menu === 'opt-' + option.id" class="admin-popmenu">
                  <button
                    @click="
                      option.visible = option.visible === false ? true : false;
                      menu = ''
                    "
                  >
                    {{ option.visible === false ? '顯示' : '隱藏' }}</button
                  ><button class="danger" @click="removeOption(group, oi)">刪除</button>
                </div>
              </div>
            </div>
            <button class="admin-dashed-btn" type="button" @click="group.options.push(newOption())">
              ＋ 新增選項
            </button>
          </template>
        </div>
      </section>
      <div
        class="addon-insert-end"
        :class="{ 'addon-insert-before': insertIndex === groups.length }"
        @dragover.prevent="hoverInsertion($event, groups.length)"
        @drop.prevent.stop="finishDrop(groups.length)"
      >
        將題目拖曳到此處可排最後
      </div>
    </div>
  </div>
</template>

<script setup>
import { resolveAssetImage, assetImage } from '../data/assetPaths.js'
// 此元件在「加購選項」及「表單編輯器 STEP 02」共用同一份群組資料。
import { ref } from 'vue'
const props = defineProps({
  groups: { type: Array, required: true },
  showTools: { type: Boolean, default: false },
})
defineEmits(['image'])
const kinds = [
  { id: 'image-radio', label: '單選題－有圖片', icon: 'fa-picture-o' },
  { id: 'radio', label: '單選題－不用圖片', icon: 'fa-dot-circle-o' },
  { id: 'select-quantity', label: '下拉選單－數量計價', icon: 'fa-list-ol' },
  { id: 'select', label: '下拉選單', icon: 'fa-caret-down' },
  { id: 'date', label: '下拉選單－日期', icon: 'fa-calendar' },
  { id: 'text', label: '單行文字', icon: 'fa-font' },
  { id: 'textarea', label: '多行文字', icon: 'fa-align-left' },
  { id: 'checkbox', label: '複選題', icon: 'fa-check-square-o' },
]
const menu = ref('')
const drag = ref(null)
const insertIndex = ref(null)
const optionInsert = ref('')
const uid = () => `extra-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const newOption = () => ({
  id: uid(),
  name: '新選項',
  price: '',
  image: assetImage('img.png'),
  visible: true,
})
function createGroup(type) {
  return {
    id: uid(),
    title: '新增加購選項',
    type,
    visible: true,
    required: false,
    unitPrice: '15',
    maxQuantity: 20,
    dates: [],
    options: ['select-quantity', 'date', 'text', 'textarea'].includes(type) ? [] : [newOption()],
  }
}
function append(type) {
  props.groups.push(createGroup(type))
}
function changeType(group, type) {
  group.type = type
  if (type === 'date') group.dates ??= []
  else if (!['text', 'textarea', 'select-quantity'].includes(type) && !group.options?.length)
    group.options = [newOption()]
  menu.value = ''
}
function removeGroup(index) {
  if (confirm('確定刪除整道加購題目？')) props.groups.splice(index, 1)
  menu.value = ''
}
function removeOption(group, index) {
  if (confirm('確定刪除選項？')) group.options.splice(index, 1)
  menu.value = ''
}
function setDrag(event, data) {
  drag.value = data
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', data.type || 'move')
}
function startNew(event, type) {
  setDrag(event, { kind: 'new', type })
}
function startExisting(event, index) {
  setDrag(event, { kind: 'group', index })
}
function startOption(event, group, index) {
  setDrag(event, { kind: 'option', groupId: group.id, index })
  insertIndex.value = null
}
function hoverOption(group, index) {
  if (drag.value?.kind === 'option' && drag.value.groupId === group.id) {
    optionInsert.value = group.id + '-' + index
    insertIndex.value = null
  }
}
function hoverInsertion(event, index) {
  if (!drag.value || drag.value.kind === 'option') {
    insertIndex.value = null
    return
  }
  insertIndex.value = index
}
function finishDrop(index) {
  const data = drag.value
  if (!data) return
  if (data.kind === 'new') props.groups.splice(index, 0, createGroup(data.type))
  if (data.kind === 'group') {
    const [item] = props.groups.splice(data.index, 1)
    props.groups.splice(data.index < index ? index - 1 : index, 0, item)
  }
  finishDrag()
}
function dropOption(group, index) {
  const data = drag.value
  if (data?.kind === 'option' && data.groupId === group.id) {
    const [item] = group.options.splice(data.index, 1)
    group.options.splice(data.index < index ? index - 1 : index, 0, item)
  }
  finishDrag()
}
function finishDrag() {
  drag.value = null
  insertIndex.value = null
  optionInsert.value = ''
}
</script>
