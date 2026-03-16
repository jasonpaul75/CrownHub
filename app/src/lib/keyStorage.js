/**
 * Store E2EE private keys in IndexedDB (origin-scoped, never sent to server)
 */
const DB_NAME = 'crownhub-e2ee'
const STORE = 'keys'
const PRIVATE_KEY_KEY = 'encryptionPrivateKey'

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve(req.result)
    req.onupgradeneeded = (e) => {
      e.target.result.createObjectStore(STORE, { keyPath: 'id' })
    }
  })
}

export async function getStoredPrivateKey(userId) {
  if (!userId) return null
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const req = tx.objectStore(STORE).get(`private_${userId}`)
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve(req.result?.key ?? null)
  })
}

export async function storePrivateKey(userId, key) {
  if (!userId) return
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    const req = tx.objectStore(STORE).put({ id: `private_${userId}`, key })
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve()
  })
}
