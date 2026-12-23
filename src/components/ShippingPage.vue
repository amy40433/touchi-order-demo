<!-- 運費頁面 -->
<template>
  <div class="shipping-page site-shell">
    <header class="site-header">
      <a class="wordmark" href="/">
        <img alt="logo" :src="logo" />
      </a>
    </header>
    <main class="shipping-article">
      <span class="eyebrow">DELIVERY / SHIPPING</span>
      <h1>黑貓冷藏宅配運費</h1>
      <div class="shipping-rate-table">
        <div
          v-for="rule in shippingRules.filter((r) => r.visible !== false)"
          :key="rule.id"
          class="rate-row"
        >
          <span>{{ rule.label }}</span
          ><strong>{{ rule.fee === 0 ? '免運費' : `NT$ ${rule.fee}` }}</strong>
        </div>
      </div>
      <div class="notice">
        <strong>配送提醒</strong>
        <p>商品需全程冷藏，日期與最終運費以 LINE 確認為準。</p>
      </div>
      <div class="back-link">
        <a class="btn btn-primary shipping-back" href="/">返回訂購表單 →</a>
      </div>
      
    </main>
  </div>
</template>

<script setup>
// 獨立運費說明頁，與前台試算共用同一份規則。
import logo from '../assets/images/logo.png'
import { shippingRules } from '../data/rules'
</script>
