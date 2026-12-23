// 僅供 Firebase Emulator Suite 執行，避免連到正式專案。
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
const require = createRequire(new URL('../functions/package.json', import.meta.url))
const { initializeApp, deleteApp } = require('firebase-admin/app')
const { getFirestore } = require('firebase-admin/firestore')
import { settings, request } from './fixtures.mjs'
if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  throw new Error('請透過 Firebase Emulator Suite 執行此測試')
}
const project = process.env.GCLOUD_PROJECT || 'demo-touchi'
const app = initializeApp({ projectId: project })
const db = getFirestore(app)
const base = process.env.TOUCHI_TEST_API_BASE || `http://127.0.0.1:5001/${project}/asia-east1/api/api`
async function post(path, body, token) {
  const r = await fetch(base + path, { method: 'POST', headers: {
    'Content-Type': 'application/json', ...(token ? { 'X-Firebase-ID-Token': token } : {}),
  }, body: JSON.stringify(body) })
  return { status: r.status, body: await r.json() }
}
try {
  assert.equal((await post('/admin', { action: 'whoami' })).status, 401)
  const signup = await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: `admin-${randomUUID()}@example.test`, password: 'test-password-123', returnSecureToken: true }),
  })
  const user = await signup.json()
  assert.ok(user.idToken && user.localId, JSON.stringify(user))
  assert.equal((await post('/admin', { action: 'whoami' }, user.idToken)).status, 403)
  await db.doc(`admins/${user.localId}`).set({ enabled: true })
  assert.equal((await post('/admin', { action: 'whoami' }, user.idToken)).status, 200)
  const written = await post('/admin', { action: 'settings.write', settings, revision: null }, user.idToken)
  assert.equal(written.status, 200, JSON.stringify(written.body))
  assert.equal((await post('/admin', { action: 'settings.write', settings, revision: null }, user.idToken)).status, 409)
  const catalogResponse = await fetch(base + '/catalog')
  const catalog = await catalogResponse.json()
  assert.equal(catalogResponse.status, 200)
  assert.doesNotMatch(JSON.stringify(catalog), /SAVE50/)
  const quoted = await post('/checkout', { ...request, action: 'quote' })
  assert.equal(quoted.status, 200, JSON.stringify(quoted.body))
  assert.equal(quoted.body.total, 1560)
  const body = { ...request, action: 'create', requestId: randomUUID() }
  const first = await post('/checkout', body)
  assert.equal(first.status, 200, JSON.stringify(first.body))
  const retry = await post('/checkout', body)
  assert.deepEqual(retry.body, first.body)
  const more = await Promise.all(Array.from({ length: 3 }, () => post('/checkout', { ...body, requestId: randomUUID() })))
  assert.equal(new Set([first, ...more].map(r => r.body.public_number)).size, 4)
  const listed = await post('/admin', { action: 'orders.list' }, user.idToken)
  assert.equal(listed.body.orders.length, 4)
  const order = listed.body.orders[0]
  const update = await post('/admin', { action: 'orders.save', order: { ...order, orderStatus: 'confirmed' } }, user.idToken)
  assert.equal(update.status, 200)
  assert.equal((await post('/admin', { action: 'orders.save', order }, user.idToken)).status, 409)
  assert.equal((await post('/admin', { action: 'orders.delete', id: order._dbId, version: update.body.order._version }, user.idToken)).status, 200)
  console.log('Firebase Emulator 整合測試通過')
} finally {
  await deleteApp(app)
}
