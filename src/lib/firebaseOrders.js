import {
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
