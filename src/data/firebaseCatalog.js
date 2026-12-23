import { syncFront } from './demoStore.js'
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
