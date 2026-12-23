import './assets/styles/admin.css'
import './assets/styles/main.css'
import { createApp } from 'vue'
import App from './App.vue'

// 商品資料初始化由 App.vue 統一管理，避免重複發送 Firebase 請求。
// 本機預覽預設使用本機測試資料；正式部署仍需確認雲端商品載入。
createApp(App).mount('#app')
