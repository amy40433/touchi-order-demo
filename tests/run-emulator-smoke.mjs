// 在受測程序內啟動 HTTP 介面，連接 Auth 與 Firestore Emulator。
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  throw new Error('請先啟動 Auth 與 Firestore Emulator')
}
const require = createRequire(new URL('../functions/package.json', import.meta.url))
const express = require('express')
const { api } = await import('../functions/index.js')
const app = express()
app.use(express.json({ limit: '6mb', verify: (req, _res, bytes) => { req.rawBody = bytes } }))
app.use('/api', (req, res, next) => {
  // Express 掛載路徑會從 req.url 移除，恢復 Hosting 轉送的完整路徑。
  req.url = '/api' + req.url
  api(req, res)
})
const server = app.listen(0, '127.0.0.1', () => {
  const child = spawn(process.execPath, ['tests/emulator-smoke.mjs'], {
    stdio: 'inherit',
    env: { ...process.env, TOUCHI_TEST_API_BASE: `http://127.0.0.1:${server.address().port}/api` },
  })
  child.on('exit', code => { server.close(); process.exitCode = code ?? 1 })
})
