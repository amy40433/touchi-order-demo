import { assetImage } from './assetPaths.js'
import { reactive } from 'vue'
// 首次設定用的展示資料，發布後由 Firebase 設定覆蓋。
// 商品照片可直接替換 src/assets/images/ 內的檔案與下方 image 路徑。
export const products = reactive([
  { id: 'original', name: '原味', description: '經典濃郁・乳酪香氣', price: 680, size: 6, image: assetImage('cake01.png') },
  { id: 'tieguanyin', name: '鐵觀音', description: '焙茶香氣・醇厚回甘', price: 720, size: 6, image: assetImage('cake03.png') },
  { id: 'earlgrey', name: '伯爵', description: '佛手柑・優雅茶韻', price: 720, size: 6, image: assetImage('cake02.png') },
  { id: 'lemon', name: '檸檬', description: '清新酸香・柔滑口感', price: 710, size: 6, image: assetImage('cake05.png') },
  { id: 'sesame', name: '芝麻', description: '濃郁芝麻・香醇厚實', price: 720, size: 6, image: assetImage('cake04.png') },
  { id: 'chocolate', name: '巧克力', description: '可可濃香・柔潤生巧', price: 750, size: 6, image: assetImage('cake07.png') },
])

// 加購示意資料：價格與圖片都可自行修改。
export const candles = reactive([
  { id: 'none', name: '不需要蠟燭', price: 0, image: null },
  { id: 'party', name: '生日帽蠟燭', price: 15, image: assetImage('candle-party.svg') },
  { id: 'strawberry', name: '草莓蠟燭', price: 15, image: assetImage('candle-strawberry.svg') },
])

export const platePrice = 15
export const plateMax = 6

// 僅供展示！正式版應從後台讀取當期開放的到貨／面交日期。
export const availableDates = reactive([
  { value: '2026-11-19', label: '2026/11/19（四）' },
  { value: '2026-11-26', label: '2026/11/26（四）' },
  { value: '2026-12-03', label: '2026/12/03（四）' },
  { value: '2026-12-10', label: '2026/12/10（四）' },
])
