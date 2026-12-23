import {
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
