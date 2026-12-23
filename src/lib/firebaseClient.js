import { initializeApp, getApps, getApp } from 'firebase/app'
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
