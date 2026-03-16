/**
 * E2EE helpers using Web Crypto API (ECDH P-256 + AES-GCM).
 * Keys stored client-side; only ciphertext in Firestore.
 */

const ALG = { name: 'ECDH', namedCurve: 'P-256' }
const AES_ALG = { name: 'AES-GCM', length: 256 }
const AES_PARAMS = { name: 'AES-GCM', length: 256 }
const IV_LENGTH = 12
const SALT_LENGTH = 16

/** Export a CryptoKey to base64 (for storage) */
async function exportKeyBase64(key, format = 'raw') {
  const buf = await crypto.subtle.exportKey(format, key)
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
}

/** Import a base64 key */
async function importPublicKeyBase64(b64) {
  const buf = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
  return crypto.subtle.importKey(
    'spki',
    buf,
    ALG,
    true,
    []
  )
}

async function importPrivateKeyBase64(b64) {
  const buf = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
  return crypto.subtle.importKey(
    'pkcs8',
    buf,
    ALG,
    true,
    ['deriveBits']
  )
}

/** Generate key pair for a user. Returns { publicKeyB64, privateKeyB64 } */
export async function generateKeyPair() {
  const pair = await crypto.subtle.generateKey(ALG, true, ['deriveBits'])
  const [pub, priv] = await Promise.all([
    exportKeyBase64(pair.publicKey, 'spki'),
    exportKeyBase64(pair.privateKey, 'pkcs8'),
  ])
  return { publicKeyB64: pub, privateKeyB64: priv }
}

/** Derive AES key from ECDH shared secret */
async function deriveAesKey(privateKey, publicKey, salt) {
  const shared = await crypto.subtle.deriveBits(
    { name: 'ECDH', public: publicKey },
    privateKey,
    256
  )
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    shared,
    { name: 'HKDF' },
    false,
    ['deriveBits']
  )
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt,
      info: new TextEncoder().encode('crown-hub-e2ee-v1'),
    },
    keyMaterial,
    256
  )
  return crypto.subtle.importKey(
    'raw',
    derived,
    AES_PARAMS,
    false,
    ['encrypt', 'decrypt']
  )
}

/**
 * Encrypt plaintext for a single recipient (ECIES-style).
 * Caller must provide senderPublicKeyB64 (from user's stored public key).
 * ECDH: we derive shared secret from (ourPrivate, theirPublic). They derive same from (theirPrivate, ourPublic).
 * So we must include our public key in the message for them to decrypt.
 */
export async function encryptForRecipient(plaintext, recipientPublicKeyB64, senderPrivateKeyB64, senderPublicKeyB64) {
  const senderPriv = await importPrivateKeyBase64(senderPrivateKeyB64)
  const recipientPub = await importPublicKeyBase64(recipientPublicKeyB64)
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH))
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH))
  const aesKey = await deriveAesKey(senderPriv, recipientPub, salt)
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    new TextEncoder().encode(plaintext)
  )
  return {
    ciphertext: btoa(String.fromCharCode(...new Uint8Array(ciphertext))),
    iv: btoa(String.fromCharCode(...iv)),
    salt: btoa(String.fromCharCode(...salt)),
    senderPublicKey: senderPublicKeyB64,
  }
}

export async function decryptFromSender(ciphertextB64, ivB64, saltB64, senderPublicKeyB64, recipientPrivateKeyB64) {
  const recipientPriv = await importPrivateKeyBase64(recipientPrivateKeyB64)
  const senderPub = await importPublicKeyBase64(senderPublicKeyB64)
  const salt = Uint8Array.from(atob(saltB64), (c) => c.charCodeAt(0))
  const iv = Uint8Array.from(atob(ivB64), (c) => c.charCodeAt(0))
  const ciphertext = Uint8Array.from(atob(ciphertextB64), (c) => c.charCodeAt(0))
  const aesKey = await deriveAesKey(recipientPriv, senderPub, salt)
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    ciphertext
  )
  return new TextDecoder().decode(decrypted)
}

/**
 * Encrypt for multiple recipients (group message).
 * Uses hybrid: random AES key, encrypt content once, encrypt key for each recipient.
 */
export async function encryptForGroup(plaintext, recipientPublicKeys, senderPrivateKeyB64, senderPublicKeyB64) {
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH))
  const aesKey = await crypto.subtle.generateKey(AES_PARAMS, true, ['encrypt', 'decrypt'])
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    new TextEncoder().encode(plaintext)
  )
  const rawKey = await crypto.subtle.exportKey('raw', aesKey)
  const encryptedKeys = {}
  const senderPriv = await importPrivateKeyBase64(senderPrivateKeyB64)
  for (const { userId, publicKeyB64 } of recipientPublicKeys) {
    const recipientPub = await importPublicKeyBase64(publicKeyB64)
    const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH))
    const keyEncryptKey = await deriveAesKey(senderPriv, recipientPub, salt)
    const encryptedKey = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: salt.slice(0, IV_LENGTH) },
      keyEncryptKey,
      rawKey
    )
    encryptedKeys[userId] = {
      key: btoa(String.fromCharCode(...new Uint8Array(encryptedKey))),
      salt: btoa(String.fromCharCode(...salt)),
    }
  }
  return {
    ciphertext: btoa(String.fromCharCode(...new Uint8Array(ciphertext))),
    iv: btoa(String.fromCharCode(...iv)),
    encryptedKeys,
    senderPublicKey: senderPublicKeyB64,
  }
}

/** Decrypt group message (recipient gets their encrypted key) */
export async function decryptGroupMessage(
  ciphertextB64, ivB64, encryptedKeyB64, saltB64,
  senderPublicKeyB64, recipientPrivateKeyB64
) {
  const recipientPriv = await importPrivateKeyBase64(recipientPrivateKeyB64)
  const senderPub = await importPublicKeyBase64(senderPublicKeyB64)
  const salt = Uint8Array.from(atob(saltB64), (c) => c.charCodeAt(0))
  const keyEncryptKey = await deriveAesKey(recipientPriv, senderPub, salt)
  const encryptedKey = Uint8Array.from(atob(encryptedKeyB64), (c) => c.charCodeAt(0))
  const aesKeyRaw = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: salt.slice(0, IV_LENGTH) },
    keyEncryptKey,
    encryptedKey
  )
  const aesKey = await crypto.subtle.importKey(
    'raw',
    aesKeyRaw,
    AES_PARAMS,
    false,
    ['decrypt']
  )
  const ciphertext = Uint8Array.from(atob(ciphertextB64), (c) => c.charCodeAt(0))
  const iv = Uint8Array.from(atob(ivB64), (c) => c.charCodeAt(0))
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    ciphertext
  )
  return new TextDecoder().decode(decrypted)
}
