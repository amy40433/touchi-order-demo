// 偷吃甜點 Firebase Spark 展示版轉換工具
// 適用 touchi-order-firebase 1.21.0

import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'

const TEMPLATES = {

'firebase.json': String.raw`{
  "firestore": {
    "rules": "firestore.rules",
    "indexes": "firestore.indexes.json"
  },
  "hosting": {
    "public": "dist",
    "predeploy": ["npm run build"],
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [
      { "source": "**", "destination": "/index.html" }
    ]
  }
}
`,

'src/data/firebaseCatalog.js': String.raw`import { syncFront } from './demoStore.js'
import { applySettings } from '../lib/firebaseAdminSettings.js'
import { readDemoSettings } from '../lib/firebaseDemoStore.js'

// 展示版直接讀取 Firestore
export const cloudCheckoutMode = true

export async function hydratePublicCatalog() {
  const settings = await readDemoSettings()

  if (settings) {
    applySettings(settings.value)
  } else {
    syncFront()
  }

  return Boolean(settings)
}
`,

'src/lib/firebaseClient.js': String.raw`import { initializeApp, getApps, getApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import {
  connectFirestoreEmulator,
  getFirestore
} from 'firebase/firestore'

const env = import.meta.env

export const firebaseConfigured = Boolean(
  env.VITE_FIREBASE_API_KEY &&
  env.VITE_FIREBASE_PROJECT_ID &&
  env.VITE_FIREBASE_APP_ID &&
  ![
    env.VITE_FIREBASE_API_KEY,
    env.VITE_FIREBASE_PROJECT_ID,
    env.VITE_FIREBASE_APP_ID
  ].some(v => /YOUR_|REPLACE_ME/i.test(v))
)

let auth
let db

export function getFirebaseAuth() {
  if (!firebaseConfigured) {
    throw new Error('請先設定 Firebase Web App 環境變數')
  }

  if (!auth) {
    const app = getApps().length
      ? getApp()
      : initializeApp({
          apiKey: env.VITE_FIREBASE_API_KEY,
          authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
          projectId: env.VITE_FIREBASE_PROJECT_ID,
          appId: env.VITE_FIREBASE_APP_ID,
        })

    auth = getAuth(app)

    if (env.VITE_FIREBASE_USE_EMULATORS === 'true') {
      connectAuthEmulator(auth, 'http://127.0.0.1:9099')
    }
  }

  return auth
}

export function getFirebaseDb() {
  if (!db) {
    db = getFirestore(getFirebaseAuth().app)

    if (env.VITE_FIREBASE_USE_EMULATORS === 'true') {
      connectFirestoreEmulator(db, '127.0.0.1', 8080)
    }
  }

  return db
}
`,

'src/lib/firebaseAdminAuth.js': String.raw`import {
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth'

import { doc, getDoc } from 'firebase/firestore'

import {
  firebaseConfigured,
  getFirebaseAuth,
  getFirebaseDb
} from './firebaseClient.js'

export const adminAuthConfigured = firebaseConfigured

async function checkAdmin(user) {
  if (!user) throw new Error('請先登入')

  try {
    await getDoc(doc(getFirebaseDb(), 'demoAdmin', 'access'))
  } catch {
    throw new Error('此帳號沒有管理員權限，或 Firestore 規則尚未部署')
  }

  return {
    id: user.uid,
    email: user.email || ''
  }
}

export async function getCurrentAdmin() {
  if (!firebaseConfigured) return null

  const auth = getFirebaseAuth()
  await auth.authStateReady()

  if (!auth.currentUser) return null

  try {
    return await checkAdmin(auth.currentUser)
  } catch (error) {
    await signOut(auth)
    throw error
  }
}

export async function signInAdmin(email, password) {
  const auth = getFirebaseAuth()

  const credential = await signInWithEmailAndPassword(
    auth,
    email,
    password
  ).catch(() => {
    throw new Error('登入失敗，請確認帳號與密碼')
  })

  try {
    return await checkAdmin(credential.user)
  } catch (error) {
    await signOut(auth)
    throw error
  }
}

export async function signOutAdmin() {
  if (firebaseConfigured) {
    await signOut(getFirebaseAuth())
  }
}
`,

'src/lib/firebaseCheckout.js': String.raw`// 展示版直接寫入 Firestore
export { createDemoOrder } from './firebaseOrders.js'
`,

'src/lib/firebaseDemoStore.js': String.raw`import {
  doc,
  getDoc,
  runTransaction
} from 'firebase/firestore'

import { getFirebaseDb } from './firebaseClient.js'

const CHUNK = 300000
const MAX = 5 * 1024 * 1024

const catalogRef = db =>
  doc(db, 'demoCatalog', 'manifest')

const chunkRef = (db, revision, index) =>
  doc(db, 'demoCatalog', revision + '-' + index)

function encode(bytes) {
  let binary = ''

  for (let i = 0; i < bytes.length; i += 16384) {
    binary += String.fromCharCode(
      ...bytes.subarray(i, i + 16384)
    )
  }

  return btoa(binary)
}

function decode(text) {
  return Uint8Array.from(
    atob(text),
    c => c.charCodeAt(0)
  )
}

export async function readDemoSettings() {
  const db = getFirebaseDb()

  for (let attempt = 0; attempt < 2; attempt++) {
    const manifest = await getDoc(catalogRef(db))

    if (!manifest.exists()) return null

    const {
      revision,
      count,
      updatedAt
    } = manifest.data()

    if (
      !revision ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > 20
    ) {
      throw new Error('展示設定索引格式錯誤')
    }

    const docs = await Promise.all(
      Array.from(
        { length: count },
        (_, i) => getDoc(chunkRef(db, revision, i))
      )
    )

    if (docs.some(d => !d.exists())) continue

    const parts = docs.map(
      d => decode(d.data().payload)
    )

    const bytes = new Uint8Array(
      parts.reduce((sum, part) => sum + part.length, 0)
    )

    let offset = 0

    for (const part of parts) {
      bytes.set(part, offset)
      offset += part.length
    }

    return {
      value: JSON.parse(new TextDecoder().decode(bytes)),
      revision,
      updatedAt
    }
  }

  throw new Error('展示設定不完整，請重新載入')
}

export async function writeDemoSettings(
  value,
  expectedRevision
) {
  const db = getFirebaseDb()

  const bytes = new TextEncoder().encode(
    JSON.stringify(value)
  )

  if (bytes.length > MAX) {
    throw new Error('設定超過 5 MB，請先縮小圖片')
  }

  const revision = crypto.randomUUID()
  const updatedAt = new Date().toISOString()

  const chunks = []

  for (let i = 0; i < bytes.length; i += CHUNK) {
    chunks.push(
      encode(bytes.subarray(i, i + CHUNK))
    )
  }

  await runTransaction(db, async tx => {
    const manifest = await tx.get(catalogRef(db))

    const old = manifest.exists()
      ? manifest.data()
      : null

    if (
      (old?.revision || null) !==
      (expectedRevision || null)
    ) {
      throw new Error('設定已被其他人更新，請重新載入後再儲存')
    }

    if (
      old?.revision &&
      Number.isInteger(old.count) &&
      old.count <= 20
    ) {
      for (let i = 0; i < old.count; i++) {
        tx.delete(chunkRef(db, old.revision, i))
      }
    }

    chunks.forEach((payload, i) => {
      tx.set(
        chunkRef(db, revision, i),
        { payload }
      )
    })

    tx.set(catalogRef(db), {
      revision,
      count: chunks.length,
      updatedAt
    })
  })

  return { revision, updatedAt }
}
`,

'src/lib/firebaseOrders.js': String.raw`import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction
} from 'firebase/firestore'

import { getFirebaseDb } from './firebaseClient.js'

const baselines = new Map()

const clean = value =>
  JSON.parse(JSON.stringify(value))

function taiwanDay(date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Taipei',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(date).map(
      p => [p.type, p.value]
    )
  )

  return {
    key: parts.year + parts.month + parts.day,

    prefix:
      'TC' +
      String(Number(parts.year) % 1000).padStart(3, '0') +
      parts.month +
      parts.day
  }
}

export async function createDemoOrder(input) {
  const db = getFirebaseDb()

  const orderRef = doc(
    collection(db, 'demoOrders')
  )

  const now = new Date()
  const day = taiwanDay(now)

  const counter = doc(
    db,
    'demoCounters',
    day.key
  )

  return runTransaction(db, async tx => {
    const snapshot = await tx.get(counter)

    const sequence = (
      snapshot.exists()
        ? Number(snapshot.data().lastSequence)
        : 0
    ) + 1

    if (
      !Number.isInteger(sequence) ||
      sequence > 999
    ) {
      throw new Error('今日展示訂單編號已達上限')
    }

    const order = clean({
      ...input,
      id: day.prefix + String(sequence).padStart(3, '0'),
      _dbId: orderRef.id,
      _version: 1,
      createdAt: now.toISOString()
    })

    tx.set(counter, {
      lastSequence: sequence
    })

    tx.set(orderRef, {
      payload: JSON.stringify(order),
      createdAt: order.createdAt,
      version: 1
    })

    return order
  })
}

export async function loadCloudOrders() {
  const db = getFirebaseDb()

  const rows = await getDocs(
    query(
      collection(db, 'demoOrders'),
      orderBy('createdAt', 'desc'),
      limit(500)
    )
  )

  const orders = rows.docs.map(
    row => JSON.parse(row.data().payload)
  )

  baselines.clear()

  for (const order of orders) {
    baselines.set(
      order._dbId,
      JSON.stringify(order)
    )
  }

  return orders
}

export async function saveCloudOrder(order) {
  if (!order._dbId) {
    const saved = await createDemoOrder(order)

    Object.assign(order, saved)

    baselines.set(
      saved._dbId,
      JSON.stringify(saved)
    )

    return order
  }

  if (
    baselines.get(order._dbId) === JSON.stringify(order)
  ) {
    return order
  }

  const db = getFirebaseDb()

  const ref = doc(
    db,
    'demoOrders',
    order._dbId
  )

  const saved = await runTransaction(db, async tx => {
    const snap = await tx.get(ref)

    if (!snap.exists()) {
      throw new Error('訂單已被刪除，請重新載入')
    }

    const old = snap.data()

    if (old.version !== order._version) {
      throw new Error('訂單已被更新，請重新載入')
    }

    const updated = clean({
      ...order,
      createdAt: old.createdAt,
      _version: old.version + 1,
      updatedAt: new Date().toISOString()
    })

    tx.set(ref, {
      payload: JSON.stringify(updated),
      createdAt: old.createdAt,
      version: updated._version
    })

    return updated
  })

  Object.assign(order, saved)

  baselines.set(
    order._dbId,
    JSON.stringify(saved)
  )

  return order
}

export async function removeCloudOrder(order) {
  if (!order._dbId) {
    throw new Error('此訂單沒有雲端 ID')
  }

  const db = getFirebaseDb()

  const ref = doc(
    db,
    'demoOrders',
    order._dbId
  )

  await runTransaction(db, async tx => {
    const snap = await tx.get(ref)

    if (
      !snap.exists() ||
      snap.data().version !== order._version
    ) {
      throw new Error('訂單已變更，請重新載入')
    }

    tx.delete(ref)
  })

  baselines.delete(order._dbId)
}
`,

'vite.config.js': String.raw`import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  base: '/',

  server: {
    host: '0.0.0.0'
  },

  preview: {
    host: '0.0.0.0'
  }
})
`

}

const RULES = String.raw`rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {

    function isAdmin() {
      return request.auth != null
        && request.auth.uid == "__ADMIN_UID__";
    }

    function validOrder() {
      return request.resource.data.keys()
        .hasOnly(['payload', 'createdAt', 'version'])

        && request.resource.data.payload is string

        && request.resource.data.payload.size() <= 150000

        && request.resource.data.createdAt is string

        && request.resource.data.createdAt.size() <= 40

        && request.resource.data.version == 1;
    }

    // 展示設定公開讀取，管理員才可以修改
    match /demoCatalog/{id} {
      allow read: if true;
      allow write: if isAdmin();
    }

    // 管理員登入權限確認
    match /demoAdmin/access {
      allow get: if isAdmin();
    }

    // 訪客建立展示訂單，管理員管理訂單
    match /demoOrders/{id} {
      allow create: if validOrder();
      allow read, update, delete: if isAdmin();
    }

    // 每日展示訂單流水號
    match /demoCounters/{day} {
      allow get: if day.matches('^[0-9]{8}$');

      allow create: if day.matches('^[0-9]{8}$')
        && request.resource.data.keys()
          .hasOnly(['lastSequence'])
        && request.resource.data.lastSequence == 1;

      allow update: if day.matches('^[0-9]{8}$')
        && request.resource.data.keys()
          .hasOnly(['lastSequence'])
        && request.resource.data.lastSequence is int
        && request.resource.data.lastSequence
          == resource.data.lastSequence + 1
        && request.resource.data.lastSequence <= 999;
    }
  }
}
`

// 取得管理員 UID
const uid = process.argv[2]?.trim()

if (!uid || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) {
  console.error(
    '用法：node switch-to-spark-demo.mjs Firebase使用者UID'
  )

  process.exit(1)
}

const root = process.cwd()

const read = name =>
  readFile(path.join(root, name), 'utf8')

const readSource = async name =>
  (await read(name)).replace(/\r\n/g, '\n')

function replaceOnce(text, from, to, label) {
  if (text.split(from).length !== 2) {
    throw new Error(
      '檔案版本不符，找不到唯一位置：' + label
    )
  }

  return text.replace(from, to)
}

function replaceSection(
  text,
  start,
  end,
  replacement,
  label
) {
  const a = text.indexOf(start)
  const b = text.indexOf(end, a + start.length)

  if (
    a < 0 ||
    b < 0 ||
    text.indexOf(start, a + 1) >= 0
  ) {
    throw new Error(
      '檔案版本不符：' + label
    )
  }

  return (
    text.slice(0, a) +
    replacement +
    text.slice(b)
  )
}

try {
  const pkg = JSON.parse(
    await read('package.json')
  )

  if (
    pkg.name !== 'touchi-order-firebase' ||
    pkg.version !== '1.21.0'
  ) {
    throw new Error(
      '請在 touchi-order-firebase-demo 1.21.0 專案根目錄執行'
    )
  }

  const changes = new Map(
    Object.entries(TEMPLATES)
  )

  // 自動將管理員 UID 寫入 Firestore 規則
  changes.set(
    'firestore.rules',
    RULES.replace('__ADMIN_UID__', uid)
  )

  // 修改後台設定讀寫
  let admin = await readSource(
    'src/lib/firebaseAdminSettings.js'
  )

  admin = replaceOnce(
    admin,

    "import { adminRequest } from './firebaseAdminAuth.js'",

    "import { readDemoSettings, writeDemoSettings } from './firebaseDemoStore.js'",

    '管理設定匯入'
  )

  admin = replaceOnce(
    admin,

    "const { settings } = await adminRequest('settings.read')",

    'const settings = await readDemoSettings()',

    '讀取設定'
  )

  admin = replaceOnce(
    admin,

    "await adminRequest('settings.write', { settings, revision })",

    'await writeDemoSettings(settings, revision)',

    '儲存設定'
  )

  changes.set(
    'src/lib/firebaseAdminSettings.js',
    admin
  )

  // 修改前台
  let app = await readSource('src/App.vue')

  app = replaceOnce(
    app,

    "import { submitCloudOrder, quoteCloudOrder } from './lib/firebaseCheckout.js'",

    "import { createDemoOrder } from './lib/firebaseOrders.js'",

    '訂單匯入'
  )

  app = replaceOnce(
    app,

    "import { store, addTestOrder, nextOrderId } from './data/demoStore'",

    "import { store } from './data/demoStore'",

    '展示訂單匯入'
  )

  app = replaceOnce(
    app,

    '  if (cloudCheckoutMode) return cloudQuote.value?.signature === quoteSignature.value && cloudQuote.value?.promo?.replacementApplied === true',

    '',

    '優惠判斷'
  )

  // 優惠碼由展示版前端計算
  app = replaceSection(
    app,

    'async function applyPromo() {',

    '\nfunction jump(target) {',

    `function applyPromo() {
  appliedCode.value = promoInput.value.trim()
  cloudQuote.value = null

  promoMessage.value = appliedCode.value
    ? promoResult.value.message
    : ''
}
`,

    '套用優惠碼'
  )

  // 直接寫入 Firestore 展示訂單
  app = replaceSection(
    app,

    'async function submitOrder() {',

    '\nfunction copyOrder() {',

    `// 作品集展示訂單，由瀏覽器計算後直接寫入 Firestore。
async function submitOrder() {
  if (submittingOrder.value) return

  if (!store.steps.every((_, index) => validate(index))) {
    notice.value = '請先完成蛋糕數量與訂購資訊。'
    return
  }

  if (!giftsComplete.value) {
    notice.value = '請先選滿贈品口味與數量。'
    return
  }

  const method = enabledPaymentMethods.value.find(
    m => m.id === paymentMethodId.value
  )

  if (!method) {
    notice.value = '請先選擇付款方式'
    return
  }

  const c = customer.value

  const order = {
    name: c.name,
    phone: c.phone,
    line: c.line,
    shipping: c.shipping,
    date: c.date,
    address: c.address,
    note: c.note,
    custom: c.custom,

    items: products
      .filter(p => quantities.value[p.id] > 0)
      .map(p => ({
        id: p.id,
        name: p.name,
        size: p.size,
        sizeId: p.sizeId,
        quantity: quantities.value[p.id],
        price: p.price
      })),

    addons: [
      ...selectedAddons.value,
      ...customCharges.value
    ].map(x => ({ ...x })),

    promoCode:
      promoResult.value.status === 'valid'
        ? appliedCode.value
        : '',

    subtotal: total.value,
    shippingFee: shipping.value.fee,
    discount: promoResult.value.discount,
    gift: promoResult.value.gift,
    giftItems: giftItems.value,
    giftSelections: giftSelections.value,
    activities: promoResult.value.activities,
    total: finalTotal.value,

    orderStatus: 'pending',
    paymentMethodId: method.id,
    paymentMethodName: method.title,
    paymentStatus: 'unpaid',
    shippingPending: shipping.value.pending
  }

  submittingOrder.value = true
  notice.value = ''

  try {
    const saved = await createDemoOrder(order)

    completedOrder.value = {
      ...saved,
      paymentImage:
        method.type === 'manual'
          ? (method.paymentImage || '')
          : ''
    }

    scrollToTop()
  } catch (error) {
    notice.value =
      '展示訂單送出失敗，請稍後再試：' +
      error.message
  } finally {
    submittingOrder.value = false
  }
}
`,

    '送出訂單'
  )

  // 完成頁改為展示用途
  app = replaceOnce(
    app,

    '訂單已送出，完成付款後才算訂單成立。<br>\n          街口支付可直接付款；銀行轉帳請聯繫 LINE，我們將提供匯款資訊。',

    '這是作品集展示訂單。<br>請勿填寫真實個資或進行付款。',

    '完成頁說明'
  )

  app = replaceOnce(
    app,

    "cloudCheckoutMode ? '※ 此為訂購內容摘要，實際成立以店家確認為準。' : '※ 本內容僅為測試摘要，並非正式訂單。'",

    "'※ 本內容僅供作品集展示，並非正式訂單。'",

    '摘要說明'
  )

  changes.set('src/App.vue', app)

  // 避免備份被上傳 GitHub
  const ignore = await read('.gitignore')

  changes.set(
    '.gitignore',
    ignore.trimEnd() + '\n\n.spark-demo-backup-*/\n'
  )

  // 先讀取原始檔案
  const originals = new Map()

  for (const name of changes.keys()) {
    const content = await read(name).catch(error => {
      if (error.code === 'ENOENT') return null
      throw error
    })

    originals.set(name, content)
  }

  // 建立原始檔備份
  const backup =
    '.spark-demo-backup-' +
    new Date().toISOString().replace(/[:.]/g, '-') +
    '-' +
    process.pid

  await mkdir(
    path.join(root, backup),
    { recursive: true }
  )

  for (const [name, content] of originals) {
    if (content === null) continue

    const dest = path.join(root, backup, name)

    await mkdir(
      path.dirname(dest),
      { recursive: true }
    )

    await writeFile(dest, content, 'utf8')
  }

  // 寫入 Spark 展示版程式
  for (const [name, content] of changes) {
    const dest = path.join(root, name)

    await mkdir(
      path.dirname(dest),
      { recursive: true }
    )

    await writeFile(dest, content, 'utf8')
  }

  console.log('已改成 Spark 展示版')
  console.log('備份位置：' + backup)

  console.log(
    '下一步執行 npm run build，成功後再部署 Hosting 與 Firestore 規則。'
  )

} catch (error) {
  console.error('轉換失敗：' + error.message)
  process.exitCode = 1
}