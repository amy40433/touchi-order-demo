// Vite 會為 src/assets 下的圖片產生正確網址（含部署時的 base 路徑）。
// 舊版 localStorage 保存的 /images/xxx.svg 仍能正常顯示。
const images = import.meta.glob('../assets/images/*', { eager: true, query: '?url', import: 'default' })
const byFilename = Object.fromEntries(Object.entries(images).map(([key, url]) => [key.split('/').pop(), url]))

export function assetImage(name = 'img.png') {
  return byFilename[String(name).split('/').pop()] || byFilename['img.png'] || ''
}
export function resolveAssetImage(path) {
  if (!path) return assetImage()

  const value = String(path).trim()

  // 已經是完整網址或 Base64 圖片，不需要轉換
  if (/^(https?:|data:|blob:)/i.test(value)) {
    return value
  }

  // 本機圖片路徑統一交給 Vite 處理
  if (
    value.startsWith('/images/') ||
    value.startsWith('/src/assets/images/') ||
    value.startsWith('src/assets/images/') ||
    value.startsWith('../assets/images/') ||
    value.startsWith('assets/images/')
  ) {
    return assetImage(value)
  }

  return value
}

// 將 Vite 產生的暫時資源網址轉成可跨版本保存的檔名。
const filenamesByUrl = new Map(Object.entries(byFilename).map(([name, url]) => [url, name]))
export function serializeAssetPaths(value) {
  if (typeof value === 'string') return filenamesByUrl.has(value) ? '/images/' + filenamesByUrl.get(value) : value
  if (Array.isArray(value)) return value.map(serializeAssetPaths)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, serializeAssetPaths(v)]))
  return value
}
