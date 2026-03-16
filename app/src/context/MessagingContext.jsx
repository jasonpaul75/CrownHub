/**
 * Messaging context with E2EE support.
 * Handles key setup, encryption/decryption, and conversation access.
 */
import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import {
  generateKeyPair,
  encryptForRecipient,
  decryptFromSender,
  encryptForGroup as encryptForGroupRaw,
  decryptGroupMessage as decryptGroupMessageRaw,
} from '../lib/encryption'
import { getStoredPrivateKey, storePrivateKey } from '../lib/keyStorage'

const MessagingContext = createContext(null)

export function MessagingProvider({ children }) {
  const [keysReady, setKeysReady] = useState(false)
  const [keyError, setKeyError] = useState(null)
  const userId = auth.currentUser?.uid

  useEffect(() => {
    if (!userId) {
      setKeysReady(false)
      return
    }
    let mounted = true
    async function init() {
      try {
        const stored = await getStoredPrivateKey(userId)
        if (stored) {
          if (mounted) setKeysReady(true)
          return
        }
        const { publicKeyB64, privateKeyB64 } = await generateKeyPair()
        await storePrivateKey(userId, privateKeyB64)
        await setDoc(doc(db, 'users', userId, 'private', 'encryptionPublicKey'), {
          publicKey: publicKeyB64,
          updatedAt: new Date().toISOString(),
        })
        if (mounted) setKeysReady(true)
      } catch (e) {
        console.error('Messaging key init:', e)
        if (mounted) setKeyError(e.message || 'Could not initialize encryption keys.')
      }
    }
    init()
    return () => { mounted = false }
  }, [userId])

  const getMyPublicKey = useCallback(async () => {
    if (!userId) return null
    const snap = await getDoc(doc(db, 'users', userId, 'private', 'encryptionPublicKey'))
    return snap.exists ? snap.data().publicKey : null
  }, [userId])

  const getRecipientPublicKey = useCallback(async (recipientId) => {
    const snap = await getDoc(doc(db, 'users', recipientId, 'private', 'encryptionPublicKey'))
    return snap.exists ? snap.data().publicKey : null
  }, [])

  const encryptFor = useCallback(async (recipientId, plaintext) => {
    const recipientPub = await getRecipientPublicKey(recipientId)
    if (!recipientPub) throw new Error('Recipient has not set up messaging yet.')
    const myPub = await getMyPublicKey()
    const myPriv = await getStoredPrivateKey(userId)
    if (!myPub || !myPriv) throw new Error('Your encryption keys are not ready.')
    return encryptForRecipient(plaintext, recipientPub, myPriv, myPub)
  }, [userId, getRecipientPublicKey, getMyPublicKey])

  const decryptForMe = useCallback(async (senderId, ciphertextB64, ivB64, saltB64) => {
    const myPriv = await getStoredPrivateKey(userId)
    if (!myPriv) throw new Error('Your encryption keys are not ready.')
    const senderSnap = await getDoc(doc(db, 'users', senderId, 'private', 'encryptionPublicKey'))
    const senderPub = senderSnap.exists ? senderSnap.data().publicKey : null
    if (!senderPub) throw new Error('Cannot decrypt: sender key not found.')
    return decryptFromSender(ciphertextB64, ivB64, saltB64, senderPub, myPriv)
  }, [userId])

  const encryptForGroup = useCallback(async (participantIds, plaintext) => {
    const myPub = await getMyPublicKey()
    const myPriv = await getStoredPrivateKey(userId)
    if (!myPub || !myPriv) throw new Error('Your encryption keys are not ready.')
    const recipientPublicKeys = []
    for (const pid of participantIds) {
      if (pid === userId) continue
      const pub = await getRecipientPublicKey(pid)
      if (pub) recipientPublicKeys.push({ userId: pid, publicKeyB64: pub })
    }
    if (recipientPublicKeys.length === 0) throw new Error('No recipients with messaging setup.')
    return encryptForGroupRaw(plaintext, recipientPublicKeys, myPriv, myPub)
  }, [userId, getMyPublicKey, getRecipientPublicKey])

  const decryptGroupMessage = useCallback(async (
    senderId,
    ciphertextB64,
    ivB64,
    encryptedKeyB64,
    saltB64
  ) => {
    const myPriv = await getStoredPrivateKey(userId)
    if (!myPriv) throw new Error('Your encryption keys are not ready.')
    const senderSnap = await getDoc(doc(db, 'users', senderId, 'private', 'encryptionPublicKey'))
    const senderPub = senderSnap.exists ? senderSnap.data().publicKey : null
    if (!senderPub) throw new Error('Cannot decrypt: sender key not found.')
    return decryptGroupMessageRaw(
      ciphertextB64,
      ivB64,
      encryptedKeyB64,
      saltB64,
      senderPub,
      myPriv
    )
  }, [userId])

  return (
    <MessagingContext.Provider value={{
      keysReady,
      keyError,
      userId,
      getMyPublicKey,
      encryptFor,
      decryptForMe,
      encryptForGroup,
      decryptGroupMessage,
    }}
    >
      {children}
    </MessagingContext.Provider>
  )
}

export function useMessaging() {
  const c = useContext(MessagingContext)
  if (!c) throw new Error('useMessaging must be used within MessagingProvider')
  return c
}
