<!-- 後台-表單編輯器 -->
<template>
  <div class="admin-builder form-builder">
    <div class="admin-builder-tools">
      <h3>新增題型</h3>
      <button v-for="type in types" :key="type.id" type="button" draggable="true" @dragstart="startNew($event, type.id)"
        @dragend="endDrag" @click="addAt(type.id, fields.length)">
        <span v-if="type.id === 'text'" class="plain-t-icon" aria-hidden="true"></span><i v-else class="fa"
          :class="type.icon" aria-hidden="true"></i><span>{{ type.label }}</span>
      </button>
      <p>拖曳到右邊題目之間，即可選擇插入位置。</p>
    </div>
    <div class="admin-builder-canvas" ref="canvasRef" @dragover.capture="autoScrollCanvas($event)" @dragover.prevent>
      <template v-for="(field, index) in fields" :key="field.id">
        <div class="builder-insertion" :class="{ 'builder-insertion-active': insertIndex === index }"
          @dragover.prevent.stop="optionDrag ? (insertIndex = null) : (insertIndex = index)"
          @drop.prevent.stop="dropAt(index)"></div>
        <section class="admin-builder-field" :class="{ 'is-hidden': field.visible === false }"
          @dragover.prevent.stop="hoverField($event, index)"
          @drop.prevent.stop="optionDrag ? endOption() : dropAt(insertIndex ?? index)">
          <div class="admin-builder-field-head">
            <button type="button" class="sort-handle" draggable="true" title="拖曳題目"
              @dragstart.stop="startExisting($event, index)" @dragend="endDrag">
              ⠿
            </button>
            <span v-if="field.type === 'text'" class="tool-type-icon plain-t-icon" aria-hidden="true"></span><i v-else
              class="fa tool-type-icon" :class="iconOf(field.type)" aria-hidden="true"></i>
            <input class="inline-field-title" v-model="field.title" placeholder="新題目" aria-label="點擊修改題目" />
            <div class="field-right-controls">
              <label class="required-side"><input type="checkbox" v-model="field.required" /> 必填</label>
              <div class="item-menu-wrap type-pencil-wrap">
                <button type="button" class="type-pencil-button" title="編輯題型" aria-label="編輯題型"
                  @click="typeMenu = typeMenu === field.id ? '' : field.id; openMenu = ''">
                  ✎
                </button>
                <div v-if="typeMenu === field.id" class="admin-popmenu type-change-menu">
                  <span class="menu-section-label">改變類別</span>
                  <button v-for="kind in types" :key="kind.id" type="button"
                    :class="{ 'current-type': normalizeType(field.type) === kind.id }"
                    @click="changeType(field, kind.id)">
                    {{ kind.label }}
                  </button>
                </div>
              </div>
              <div class="item-menu-wrap">
                <button type="button" class="more-btn" @click="openMenu = openMenu === field.id ? '' : field.id">
                  ···
                </button>
                <div v-if="openMenu === field.id" class="admin-popmenu">
                  <span class="menu-section-label">{{ field.system ? '系統欄位' : '自訂欄位' }}</span>
                  <button type="button"
                    @click="field.visible = field.visible === false ? true : false; openMenu = ''">
                    {{ field.visible === false ? '顯示' : '隱藏' }}
                  </button>
                  <button type="button" class="danger" @click="removeField(index)">刪除題目</button>
                </div>
              </div>
            </div>
          </div>
          <div class="form-field-body">
            <div v-if="field.type === 'text'" class="field-type-preview">
              <input disabled placeholder="單行文字輸入框預覽" />
            </div>
            <div v-else-if="field.type === 'textarea'" class="field-type-preview">
              <textarea disabled rows="2" placeholder="多行文字輸入框預覽"></textarea>
            </div>
            <div v-else-if="field.type === 'select-quantity'" class="addon-quantity-settings">
              <label>每組價格（元）<input type="number" min="0" v-model="field.unitPrice" /></label>
              <label>最多可選組數<input type="number" min="1" max="100" v-model.number="field.maxQuantity" /></label>
            </div>
            <div v-else-if="field.type === 'date'" class="form-options">
              <div v-for="(date, i) in dateRows(field)" :key="date.id || i" class="form-option-row"
                :class="{ 'form-option-drop-target': optionInsert === field.id + '-' + i }">
                <span class="form-option-handle" draggable="true" title="拖曳日期"
                  @dragstart.stop="startOption($event, field, i)" @dragover.prevent.stop="hoverOption(field, i)"
                  @drop.prevent.stop="dropOption(field, i)" @dragend="endOption">☰</span>
                <div class="form-date-input">
                  <input type="date" :class="{ 'is-empty': !date.value }" :value="date.value || ''" aria-label="年/月/日"
                    @click="$event.target.showPicker?.()" @input="date.value = $event.target.value;
                    date.label = date.value?.replaceAll('-', '/') || ''
                      " /><span v-if="!date.value">年/月/日</span>
                </div>
                <button class="delete-btn" type="button" title="刪除日期" @click="dateRows(field).splice(i, 1)">
                  <i class="fa fa-trash-o" aria-hidden="true"></i>
                </button>
              </div>
              <button class="admin-dashed-btn" type="button"
                @click="dateRows(field).push({ id: uid(), value: '', label: '', visible: true })">
                ＋ 新增日期
              </button>
            </div>
            <div v-else class="form-options">
              <div v-for="(option, i) in field.options || []" :key="option.id || i" class="form-option-row" :class="{
                'is-hidden': option.visible === false,
                'form-option-drop-target': optionInsert === field.id + '-' + i,
              }">
                <span class="form-option-handle" draggable="true" title="拖曳選項"
                  @dragstart.stop="startOption($event, field, i)" @dragover.prevent.stop="hoverOption(field, i)"
                  @drop.prevent.stop="dropOption(field, i)" @dragend="endOption">☰</span>
                <img v-if="field.type === 'image-radio'" class="builder-option-thumb"
                  :src="resolveAssetImage(option.image)" alt="選項圖片" @click="$emit('image', option)" />
                <input class="form-option-name" :value="option.name ?? option.label ?? ''" placeholder="選項名稱"
                  @input="updateOptionName(option, $event.target.value)" />
                <input v-if="
                  ['image-radio', 'select-options', 'radio', 'checkbox', 'select'].includes(
                    field.type,
                  )
                " class="form-option-price" type="number" :value="option.price ?? ''" placeholder="價格可留空"
                  @input="option.price = $event.target.value" />
                <button class="delete-btn" type="button" title="刪除此選項" @click="field.options.splice(i, 1)">
                  <i class="fa fa-trash-o" aria-hidden="true"></i>
                </button>
              </div>
              <button class="admin-dashed-btn" type="button" @click="addOption(field)">
                ＋ 新增選項
              </button>
            </div>
          </div>
        </section>
      </template>
      <div class="builder-insertion end-insertion"
        :class="{ 'builder-insertion-active': insertIndex === fields.length }"
        @dragover.prevent.stop="optionDrag ? (insertIndex = null) : (insertIndex = fields.length)"
        @drop.prevent.stop="dropAt(fields.length)">
        拖曳至此可新增在最後
      </div>
    </div>
  </div>
</template>

<script setup>
import { resolveAssetImage, assetImage } from '../data/assetPaths.js'
// 共用於 STEP 02 加購選項、STEP 03 訂購資訊及自行新增的步驟。
import { ref } from 'vue'
const canvasRef = ref(null)
function autoScrollCanvas(e) {
  const element = canvasRef.value
  if (!element) return
  const r = element.getBoundingClientRect()
  if (e.clientY > r.bottom - 65) element.scrollTop += 18
  else if (e.clientY < r.top + 65) element.scrollTop -= 18
}
const props = defineProps({
  fields: { type: Array, required: true },
  mode: { type: String, default: 'fields' },
  globalFields: { type: Array, default: () => [] },
  stepId: { type: Number, default: 3 },
  sharedDates: { type: Array, default: () => [] },
})
const emit = defineEmits(['image'])
const types = [
  { id: 'radio', label: '單選題', icon: 'fa-dot-circle-o' },
  { id: 'image-radio', label: '單選題 - 有圖片', icon: 'fa-picture-o' },
  { id: 'select', label: '下拉選單', icon: 'fa-caret-down' },
  { id: 'select-quantity', label: '下拉選單 - 數量計價', icon: 'fa-list-ol' },
  { id: 'date', label: '下拉選單 - 日期', icon: 'fa-calendar' },
  { id: 'text', label: '單行文字', icon: 'fa-font' },
  { id: 'textarea', label: '多行文字', icon: 'fa-align-left' },
  { id: 'checkbox', label: '複選題', icon: 'fa-check-square-o' },
]
const openMenu = ref('')
const typeMenu = ref('')
const drag = ref(null)
const insertIndex = ref(null)
const optionDrag = ref(null)
const optionInsert = ref('')
function uid() {
  return 'field-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7)
}
function normalizeType(type) {
  return type === 'select-options' ? 'select' : type
}
function iconOf(type) {
  return types.find((t) => t.id === normalizeType(type))?.icon || 'fa-font'
}
function changeType(field, type) {
  const original = normalizeType(field.type)
  if (original === type) {
    field.type = type
    typeMenu.value = ''
    return
  }
  field.type = type
  if (type === 'date') field.dates ??= []
  else if (
    ['radio', 'image-radio', 'select', 'checkbox'].includes(type) &&
    !field.options?.length
  ) {
    field.options = [
      props.mode === 'addons'
        ? {
          id: uid(),
          name: '選項 1',
          price: '',
          image: assetImage('img.png'),
          visible: true,
        }
        : {
          id: uid(),
          label: '選項 1',
          price: '',
          image: assetImage('img.png'),
          visible: true,
        },
    ]
  }
  if (type === 'select-quantity') {
    field.unitPrice ??= '15'
    field.maxQuantity ??= 20
  }
  typeMenu.value = ''
}
function makeField(type) {
  const obj = {
    id: uid(),
    type,
    title: '新題目',
    required: false,
    visible: true,
    system: false,
    step: props.stepId,
    unitPrice: '15',
    maxQuantity: 20,
  }
  if (['radio', 'image-radio', 'select', 'select-options', 'checkbox'].includes(type))
    obj.options = [
      props.mode === 'addons'
        ? {
          id: uid(),
          name: '選項 1',
          price: '',
          image: assetImage('img.png'),
          visible: true,
        }
        : {
          id: uid(),
          label: '選項 1',
          price: '',
          image: assetImage('img.png'),
          visible: true,
        },
    ]
  if (type === 'date') obj.dates = []
  return obj
}
function addAt(type, index) {
  insert(makeField(type), index)
}
function insert(item, index) {
  if (props.mode === 'addons') {
    props.fields.splice(index, 0, item)
    return
  }
  const all = props.globalFields
  const target = props.fields[index]
  const prev = props.fields[index - 1]
  const idx = target ? all.indexOf(target) : prev ? all.indexOf(prev) + 1 : all.length
  all.splice(idx, 0, item)
}
function removeField(index) {
  const field = props.fields[index]
  if (field.system && !confirm('系統欄位影響訂購資料，確定刪除？')) return
  if (!confirm('確定刪除此題目？')) return
  if (props.mode === 'addons') props.fields.splice(index, 1)
  else props.globalFields.splice(props.globalFields.indexOf(field), 1)
  openMenu.value = ''
}
function startNew(e, type) {
  drag.value = { kind: 'new', type }
  e.dataTransfer.effectAllowed = 'copy'
  e.dataTransfer.setData('text/plain', type)
}
function startExisting(e, index) {
  drag.value = { kind: 'existing', index }
  e.dataTransfer.effectAllowed = 'move'
  e.dataTransfer.setData('text/plain', String(index))
}
function hoverField(e, index) {
  if (optionDrag.value) {
    insertIndex.value = null
    return
  }
  const bounds = e.currentTarget.getBoundingClientRect()
  insertIndex.value = e.clientY < bounds.top + bounds.height / 2 ? index : index + 1
}
function dropAt(index) {
  if (optionDrag.value) return
  if (!drag.value) return
  const current = drag.value
  if (current.kind === 'new') addAt(current.type, index)
  else {
    const item = props.fields[current.index]
    if (!item) {
      endDrag()
      return
    }
    if (props.mode === 'addons') {
      props.fields.splice(current.index, 1)
      props.fields.splice(current.index < index ? index - 1 : index, 0, item)
    } else {
      const all = props.globalFields
      all.splice(all.indexOf(item), 1)
      const other = props.fields.filter((f) => f !== item)
      const adjusted = current.index < index ? index - 1 : index
      const target = other[adjusted]
      const prev = other[adjusted - 1]
      const at = target ? all.indexOf(target) : prev ? all.indexOf(prev) + 1 : all.length
      all.splice(at, 0, item)
    }
  }
  endDrag()
}
function endDrag() {
  drag.value = null
  insertIndex.value = null
}
function updateOptionName(option, value) {
  if (props.mode === 'addons') option.name = value
  else option.label = value
}
function addOption(field) {
  field.options ??= []
  field.options.push(
    props.mode === 'addons'
      ? {
        id: uid(),
        name: '新選項',
        price: '',
        image: assetImage('img.png'),
        visible: true,
      }
      : {
        id: uid(),
        label: '新選項',
        price: '',
        image: assetImage('img.png'),
        visible: true,
      },
  )
}
function dateRows(field) {
  return field.system && field.id === 'date' ? props.sharedDates : (field.dates ??= [])
}
function startOption(e, field, index) {
  drag.value = null
  insertIndex.value = null
  optionDrag.value = { field, index }
  e.dataTransfer.effectAllowed = 'move'
  e.dataTransfer.setData('text/plain', 'option-' + String(index))
}
function hoverOption(field, index) {
  if (optionDrag.value?.field === field) {
    optionInsert.value = field.id + '-' + index
    insertIndex.value = null
  }
}
function dropOption(field, to) {
  if (optionDrag.value?.field !== field) return
  const arr = field.type === 'date' ? dateRows(field) : field.options
  const from = optionDrag.value.index
  const [entry] = arr.splice(from, 1)
  arr.splice(to, 0, entry)
  endOption()
}
function endOption() {
  optionDrag.value = null
  optionInsert.value = ''
}
</script>
