import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  base: '/',

  build: {
    sourcemap: false,
    minify: true,
    cssMinify: true
  },

  server: {
    host: '0.0.0.0'
  },

  preview: {
    host: '0.0.0.0'
  },
  css: {
  modules: {
    generateScopedName: '_[hash:base64:8]'
  }
},
})