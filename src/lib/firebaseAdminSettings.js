import { reactive } from 'vue'
import { store, saveStore } from '../data/demoStore.js'
import { readDemoSettings, writeDemoSettings } from './firebaseDemoStore.js'
import { serializeAssetPaths } from '../data/assetPaths.js'

export const ADMIN_SETTING_FIELDS = Object.freeze([
  'products', 'categories', 'sizes', 'dates', 'candles', 'paymentMethods',
  'paymentInstructionsTitle', 'paymentInstructionsText', 'followupTitle',
  'followupText', 'discountOrder', 'shippingRules', 'promoRules',
  'platePrice', 'plateMax', 'addonGroups', 'steps', 'fields',
])
export const cloudSettingsStatus = reactive({
  state: 'idle', message: '尚未讀取雲端設定', updatedAt: null,
})
const clone = value => JSON.parse(JSON.stringify(value))
let revision = null
let settingsLoaded = false
export function snapshotSettings() {
  return serializeAssetPaths(Object.fromEntries(ADMIN_SETTING_FIELDS.map(field => [field, clone(store[field] ?? null)])))
}
export function applySettings(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('雲端設定格式不正確')
  for (const field of ADMIN_SETTING_FIELDS) {
    if (Object.hasOwn(value, field) && value[field] !== null) store[field] = clone(value[field])
  }
  saveStore()
}
export async function loadAdminSettings() {
  cloudSettingsStatus.state = 'loading'
  cloudSettingsStatus.message = '正在讀取雲端設定…'
  try {
    const settings = await readDemoSettings()
    if (!settings) {
      revision = null
      settingsLoaded = true
      Object.assign(cloudSettingsStatus, { state: 'empty', updatedAt: null, message: '雲端尚無設定，請確認資料後首次儲存' })
      return false
    }
    applySettings(settings.value)
    revision = settings.revision
    settingsLoaded = true
    Object.assign(cloudSettingsStatus, { state: 'ready', updatedAt: settings.updatedAt, message: '已載入雲端設定' })
    return true
  } catch (error) {
    settingsLoaded = false
    Object.assign(cloudSettingsStatus, { state: 'error', message: error.message })
    throw error
  }
}
export async function saveAdminSettings() {
  if (!settingsLoaded) throw new Error('請先成功讀取雲端設定，再儲存修改')
  Object.assign(cloudSettingsStatus, { state: 'saving', message: '正在儲存到雲端…' })
  try {
    const settings = snapshotSettings()
    if (new Blob([JSON.stringify(settings)]).size > 5 * 1024 * 1024) throw new Error('設定超過 5 MB，請先縮小圖片')
    const result = await writeDemoSettings(settings, revision)
    const { updatedAt } = result
    revision = result.revision
    Object.assign(cloudSettingsStatus, { state: 'ready', updatedAt, message: '已同步至雲端' })
    return true
  } catch (error) {
    Object.assign(cloudSettingsStatus, { state: 'error', message: `雲端儲存失敗：${error.message}` })
    throw error
  }
}
