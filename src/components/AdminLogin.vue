<template>
  <main class="touchi-login-page">
    <section class="touchi-login-card" aria-label="甜點管理員登入">
      <a class="touchi-login-logo" href="/" aria-label="返回甜點首頁">
        <h1 class="demo-logo">甜點訂購網站</h1>
      </a>
      <h1>管理後台登入</h1>
      <div class="touchi-login-eyebrow">TOU CHI DESSERT / ADMIN</div>
      <p class="touchi-login-intro">此為展示帳號，可直接登入體驗</p>
      <form @submit.prevent="handleSubmit">
        <label for="touchi-admin-email">電子郵件 Email</label>
        <input id="touchi-admin-email" v-model.trim="email" type="email" autocomplete="username" required
          placeholder="請輸入 Email" :disabled="busy || !adminAuthConfigured" />
        <label for="touchi-admin-password">密碼 Password</label>
        <input id="touchi-admin-password" v-model="password" type="password" autocomplete="current-password" required
          placeholder="請輸入密碼" :disabled="busy || !adminAuthConfigured" />
        <p v-if="!adminAuthConfigured" class="touchi-login-error" role="alert">尚未設定 Firebase Web App。請依 .env.example 建立
          .env.local，並重新啟動開發伺服器。</p>
        <p v-if="error" class="touchi-login-error" role="alert">{{ error }}</p>
        <button class="touchi-login-submit" type="submit" :disabled="busy || !adminAuthConfigured">{{ busy ? '登入驗證中…' :
          '登入管理後台' }}</button>
      </form>
      <a class="touchi-login-back" href="/">← 返回前台訂購表單</a>
      <p class="touchi-login-footnote">後台使用 Firebase Authentication，管理權限由伺服器驗證。</p>
    </section>
  </main>
</template>

<script setup>
import { ref } from 'vue'
import logo from '../assets/images/logo-w.png'
import { adminAuthConfigured, signInAdmin } from '../lib/firebaseAdminAuth.js'
const emit = defineEmits(['logged-in'])
const isDemo = import.meta.env.VITE_APP_MODE === 'demo'
const email = ref(
  isDemo ? import.meta.env.VITE_DEMO_EMAIL || '' : ''
)
const password = ref(
  isDemo ? import.meta.env.VITE_DEMO_PASSWORD || '' : ''
)
const busy = ref(false)
const error = ref('')
async function handleSubmit() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const user = await signInAdmin(email.value, password.value)
    password.value = ''
    emit('logged-in', user)
  } catch (err) {
    error.value = err.message || '登入失敗，請稍後重試'
  } finally { busy.value = false }
}
</script>

<style scoped>
.touchi-login-page {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 36px 18px;
  color: #3b342d;
  font-family: inherit;
  box-sizing: border-box
}

.touchi-login-card {
  width: min(100%, 420px);
  background: #fff;
  border: 1px solid #e9e3da;
  border-radius: 18px;
  padding: 38px 34px 28px;
  box-shadow: 0 16px 50px rgba(51, 38, 27, .08);
  box-sizing: border-box
}

.touchi-login-logo {
  display: flex;
  justify-content: center;
  margin-bottom: 22px
}

.touchi-login-logo img {
  width: auto;
  height: auto;
  object-fit: contain;
  filter: brightness(0)
}

.touchi-login-eyebrow {
  font-size: 14px;
  letter-spacing: .14em;
  color: #928178;
  text-align: center;
  margin-top: -8px;
}

h1 {
  text-align: center;
  font-size: 26px;
  margin: 10px 0 0 0;
  font-weight: 600;
  color: #60534d;
}

.touchi-login-intro {
  text-align: center;
  font-size: 14px;
  color: #81766a;
  margin: 18px 0;
}

form {
  display: flex;
  flex-direction: column;
  gap: 9px
}

label {
  font-size: 15px;
  font-weight: 600;
  margin-top: 5px
}

input {
  min-height: 44px;
  padding: 11px 13px;
  border: 1px solid #d8d0c7;
  border-radius: 8px;
  background: white;
  color: #3b342d;
  font-size: 15px;
  box-sizing: border-box;
  width: 100%
}

input:-internal-autofill-selected {
  background-color: #ffedd7 !important;
}

input:focus-visible {
  border: 1px solid #928178;
  outline: none;
}

.touchi-login-submit {
  margin-top: 14px;
  min-height: 45px;
  background: #7c6c63;
  color: #ffffff;
  border: 0;
  border-radius: 6px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer
}

.touchi-login-submit:disabled {
  opacity: .55;
  cursor: not-allowed
}

.touchi-login-error {
  color: #a22525;
  background: #fff4f2;
  padding: 10px;
  border-radius: 6px;
  font-size: 14px;
}

.touchi-login-back {
  display: block;
  text-align: center;
  margin-top: 22px;
  font-size: 14px;
  color: #645244;
  text-decoration: underline
}

.touchi-login-footnote {
  font-size: 12px;
  color: #978c80;
  margin: 26px 0 0;
  text-align: center
}

@media(max-width:480px) {
  .touchi-login-card {
    padding: 28px 22px
  }
}
</style>
