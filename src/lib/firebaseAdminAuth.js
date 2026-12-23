import {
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
