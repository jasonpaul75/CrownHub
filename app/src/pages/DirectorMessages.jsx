/**
 * Director-level messages: DMs to users, with Compose by username or first+last name.
 * E2EE via MessagingContext.
 */
import { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  collection, query, where, getDocs, onSnapshot, addDoc, orderBy, limit,
  doc, getDoc,
} from 'firebase/firestore'
import { auth, db } from '../firebase'
import { useMessaging } from '../context/MessagingContext'
import { cardGlass, gold, goldLight, fontSerif } from '../theme'

const boxStyle = { padding: 24, marginBottom: 20, ...cardGlass, borderRadius: 20, border: '1px solid rgba(201,162,39,0.25)' }
const inputStyle = { width: '100%', padding: 12, fontSize: 16, border: '1px solid rgba(255,255,255,0.3)', borderRadius: 10, background: 'rgba(255,255,255,0.08)', color: '#fff', boxSizing: 'border-box' }
const btnPrimary = { padding: '12px 24px', background: gold, color: '#1a1428', border: 'none', borderRadius: 10, fontWeight: 600, cursor: 'pointer' }

export default function DirectorMessages() {
  const navigate = useNavigate()
  const { keysReady, keyError } = useMessaging()
  const [conversations, setConversations] = useState([])
  const [selectedConvId, setSelectedConvId] = useState(null)
  const [messages, setMessages] = useState([])
  const [decryptedMessages, setDecryptedMessages] = useState({})
  const [replyText, setReplyText] = useState('')
  const [sending, setSending] = useState(false)
  const [msgError, setMsgError] = useState('')
  const [loading, setLoading] = useState(true)
  const userId = auth.currentUser?.uid

  // Compose: To lookup
  const [composeTo, setComposeTo] = useState('')
  const [composeText, setComposeText] = useState('')
  const [composeRecipient, setComposeRecipient] = useState(null)
  const [searchUsers, setSearchUsers] = useState([])
  const [searchUsersLoading, setSearchUsersLoading] = useState(false)
  const [showToDropdown, setShowToDropdown] = useState(false)

  // Load conversations where director is participant
  useEffect(() => {
    if (!userId) return
    const q = query(
      collection(db, 'conversations'),
      where('participantIds', 'array-contains', userId),
      orderBy('createdAt', 'desc'),
      limit(50),
    )
    const unsub = onSnapshot(
      q,
      (snap) => {
        setConversations(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setLoading(false)
      },
      (err) => {
        console.error('Conversations query:', err)
        setLoading(false)
      }
    )
    return () => unsub()
  }, [userId])

  // Load messages for selected conversation
  useEffect(() => {
    if (!selectedConvId || !userId) return
    const q = query(
      collection(db, 'conversations', selectedConvId, 'messages'),
      orderBy('createdAt', 'asc')
    )
    const unsub = onSnapshot(q, (snap) => {
      setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    })
    return () => unsub()
  }, [selectedConvId, userId])

  // Decrypt messages for current user
  const decryptMessages = useCallback(async () => {
    if (!userId || messages.length === 0) return
    const keyStorage = await import('../lib/keyStorage')
    const enc = await import('../lib/encryption')
    const myPrivateKey = await keyStorage.getStoredPrivateKey(userId)
    if (!myPrivateKey) return
    const decrypted = {}
    for (const m of messages) {
      const payload = m.encryptedPayloads?.[userId]
      if (!payload) continue
      try {
        const plain = await enc.decryptFromSender(
          payload.ciphertext,
          payload.iv,
          payload.salt,
          payload.senderPublicKey,
          myPrivateKey,
        )
        decrypted[m.id] = plain
      } catch (e) {
        decrypted[m.id] = '[Could not decrypt]'
      }
    }
    setDecryptedMessages(decrypted)
  }, [userId, messages])

  useEffect(() => {
    decryptMessages()
  }, [decryptMessages])

  // Search users for To: by username or first+last name
  useEffect(() => {
    const q = (composeTo || '').trim()
    if (q.length < 2) {
      setSearchUsers([])
      return
    }
    setSearchUsersLoading(true)
    getDocs(collection(db, 'users'))
      .then((snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((u) => u.id !== userId && (u.username || u.email))
        const qLower = q.toLowerCase()
        const matched = list.filter(
          (u) =>
            (u.username || '').toLowerCase().includes(qLower) ||
            (u.email || '').toLowerCase().includes(qLower) ||
            ((u.firstName || '') + ' ' + (u.lastName || '')).toLowerCase().includes(qLower) ||
            ((u.lastName || '') + ' ' + (u.firstName || '')).toLowerCase().includes(qLower)
        )
        setSearchUsers(matched.slice(0, 15))
      })
      .catch(() => setSearchUsers([]))
      .finally(() => setSearchUsersLoading(false))
  }, [composeTo, userId])

  async function handleReply() {
    const text = (replyText || '').trim()
    if (!text || !selectedConvId || !keysReady) {
      setMsgError('Enter a message.')
      return
    }
    const conv = conversations.find((c) => c.id === selectedConvId)
    if (!conv) return
    const recipientIds = (conv.participantIds || []).filter((id) => id !== userId)
    if (recipientIds.length === 0) {
      setMsgError('No recipients.')
      return
    }
    setSending(true)
    setMsgError('')
    try {
      const keyStorage = await import('../lib/keyStorage')
      const enc = await import('../lib/encryption')
      const myPubSnap = await getDoc(doc(db, 'users', userId, 'private', 'encryptionPublicKey'))
      const myPublicKey = myPubSnap.data()?.publicKey
      const myPrivateKey = await keyStorage.getStoredPrivateKey(userId)
      if (!myPublicKey || !myPrivateKey) {
        setMsgError('Your encryption keys are not ready.')
        setSending(false)
        return
      }
      const encryptedPayloads = {}
      const allIds = [...recipientIds, userId]
      for (const rid of allIds) {
        const recipientPub = (await getDoc(doc(db, 'users', rid, 'private', 'encryptionPublicKey'))).data()?.publicKey
        if (!recipientPub) continue
        const result = await enc.encryptForRecipient(text, recipientPub, myPrivateKey, myPublicKey)
        encryptedPayloads[rid] = result
      }
      const meSnap = await getDoc(doc(db, 'users', userId))
      const myUsername = meSnap.exists() ? meSnap.data().username : 'Director'
      await addDoc(collection(db, 'conversations', selectedConvId, 'messages'), {
        senderId: userId,
        senderUsername: myUsername,
        type: 'reply',
        encryptedPayloads,
        createdAt: new Date().toISOString(),
      })
      setReplyText('')
    } catch (e) {
      setMsgError(e.message || 'Could not send.')
    }
    setSending(false)
  }

  async function handleComposeSend(e) {
    e?.preventDefault()
    const text = (composeText || '').trim()
    const recipient = composeRecipient
    if (!text || !recipient) {
      setMsgError(recipient ? 'Enter a message.' : 'Select a recipient. Use To: to search by username or first and last name.')
      return
    }
    if (!keysReady) {
      setMsgError('Encryption keys are not ready.')
      return
    }
    const recipientId = recipient.id
    setSending(true)
    setMsgError('')
    try {
      const keyStorage = await import('../lib/keyStorage')
      const enc = await import('../lib/encryption')
      const myPubSnap = await getDoc(doc(db, 'users', userId, 'private', 'encryptionPublicKey'))
      const myPublicKey = myPubSnap.data()?.publicKey
      const myPrivateKey = await keyStorage.getStoredPrivateKey(userId)
      const recipientPub = (await getDoc(doc(db, 'users', recipientId, 'private', 'encryptionPublicKey'))).data()?.publicKey
      if (!myPublicKey || !myPrivateKey) {
        setMsgError('Your encryption keys are not ready.')
        setSending(false)
        return
      }
      if (!recipientPub) {
        setMsgError('This user has not set up messaging yet.')
        setSending(false)
        return
      }
      const participantIds = [userId, recipientId]
      const convSnap = await getDocs(query(collection(db, 'conversations'), where('participantIds', 'array-contains', recipientId)))
      let convRef = null
      for (const d of convSnap.docs) {
        const ids = d.data().participantIds || []
        if (ids.length === 2 && ids.includes(userId) && ids.includes(recipientId)) {
          convRef = d.ref
          break
        }
      }
      if (!convRef) {
        const newConv = await addDoc(collection(db, 'conversations'), {
          type: 'dm',
          participantIds,
          name: `Chat with @${recipient.username || recipient.email || 'User'}`,
          createdAt: new Date().toISOString(),
        })
        convRef = doc(db, 'conversations', newConv.id)
      }
      const result = await enc.encryptForRecipient(text, recipientPub, myPrivateKey, myPublicKey)
      const encryptedPayloads = { [recipientId]: result, [userId]: result }
      const meSnap = await getDoc(doc(db, 'users', userId))
      const myUsername = meSnap.exists() ? meSnap.data().username : 'Director'
      await addDoc(collection(db, 'conversations', convRef.id, 'messages'), {
        senderId: userId,
        senderUsername: myUsername,
        type: 'dm',
        encryptedPayloads,
        createdAt: new Date().toISOString(),
      })
      setComposeText('')
      setComposeTo('')
      setComposeRecipient(null)
      setSelectedConvId(convRef.id)
    } catch (err) {
      setMsgError(err.message || 'Could not send.')
    }
    setSending(false)
  }

  const selectedConv = conversations.find((c) => c.id === selectedConvId)

  if (!userId) {
    return (
      <div style={{ padding: 24, color: '#fff' }}>
        <p>Please sign in to view messages.</p>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: 24 }}>
      <button onClick={() => navigate('/director')} style={{ marginBottom: 16, ...btnPrimary }}>← Back to dashboard</button>
      <h1 style={{ margin: '0 0 8px', fontFamily: fontSerif, fontSize: 26, color: goldLight }}>Messages</h1>
      <p style={{ margin: '0 0 24px', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
        Send end-to-end encrypted messages. Search by username or first and last name in the To: field.
      </p>

      {keyError && <div style={{ ...boxStyle, background: 'rgba(200,80,80,0.2)', color: '#ff9c9c' }}>{keyError}</div>}

      {/* Compose new message */}
      <div style={boxStyle}>
        <h2 style={{ margin: '0 0 16px', fontSize: 18, color: goldLight }}>New message</h2>
        <form onSubmit={handleComposeSend}>
          <label style={{ display: 'block', marginBottom: 8, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>To:</label>
          <div style={{ position: 'relative', marginBottom: 16 }}>
            {composeRecipient ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ color: '#fff', fontSize: 15 }}>
                  @{composeRecipient.username || composeRecipient.email || 'User'}
                  {[composeRecipient.firstName, composeRecipient.lastName].filter(Boolean).length ? ` (${[composeRecipient.firstName, composeRecipient.lastName].filter(Boolean).join(' ')})` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => { setComposeRecipient(null); setComposeTo('') }}
                  style={{ padding: '4px 12px', fontSize: 12, background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 6, cursor: 'pointer' }}
                >
                  Change
                </button>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  placeholder="Search by @username or first and last name..."
                  value={composeTo}
                  onChange={(e) => { setComposeTo(e.target.value); setShowToDropdown(true) }}
                  onFocus={() => setShowToDropdown(true)}
                  style={{ ...inputStyle }}
                />
                {showToDropdown && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      marginTop: 4,
                      maxHeight: 220,
                      overflowY: 'auto',
                      background: 'rgba(30,20,50,0.98)',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: 10,
                      zIndex: 20,
                    }}
                  >
                    {searchUsersLoading ? (
                      <div style={{ padding: 12, color: 'rgba(255,255,255,0.7)' }}>Searching…</div>
                    ) : searchUsers.length === 0 ? (
                      <div style={{ padding: 12, color: 'rgba(255,255,255,0.7)', fontSize: 14 }}>
                        {composeTo.trim().length >= 2 ? 'No matching users.' : 'Type username or first and last name.'}
                      </div>
                    ) : (
                      searchUsers.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            setComposeRecipient(u)
                            setComposeTo('')
                            setShowToDropdown(false)
                          }}
                          style={{ width: '100%', padding: '10px 12px', border: 'none', background: 'none', color: '#fff', cursor: 'pointer', textAlign: 'left', fontSize: 14 }}
                        >
                          @{u.username || u.email || 'User'}
                          {[u.firstName, u.lastName].filter(Boolean).length ? ` — ${[u.firstName, u.lastName].filter(Boolean).join(' ')}` : ''}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </>
            )}
          </div>
          <textarea
            value={composeText}
            onChange={(e) => setComposeText(e.target.value)}
            placeholder="Your message…"
            rows={4}
            style={{ ...inputStyle, resize: 'vertical', marginBottom: 12 }}
          />
          {msgError && <p style={{ margin: '0 0 8px', color: '#ff9c9c', fontSize: 14 }}>{msgError}</p>}
          <button type="submit" disabled={sending} style={{ ...btnPrimary, opacity: sending ? 0.7 : 1 }}>
            {sending ? 'Sending…' : 'Send'}
          </button>
        </form>
      </div>

      {/* Existing conversations */}
      <h2 style={{ margin: '24px 0 12px', fontSize: 18, color: goldLight }}>Conversations</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {loading ? (
          <p style={{ color: 'rgba(255,255,255,0.9)' }}>Loading…</p>
        ) : conversations.length === 0 ? (
          <div style={boxStyle}>
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>No conversations yet. Send a message above to start.</p>
          </div>
        ) : (
          <>
            {conversations.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedConvId(selectedConvId === c.id ? null : c.id)}
                style={{
                  ...boxStyle,
                  textAlign: 'left',
                  cursor: 'pointer',
                  background: selectedConvId === c.id ? 'rgba(201,162,39,0.15)' : undefined,
                  borderColor: selectedConvId === c.id ? gold : undefined,
                }}
              >
                <strong style={{ color: goldLight }}>{c.name || 'Conversation'}</strong>
                <p style={{ margin: '4px 0 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
                  {c.type === 'event_broadcast' ? 'Event broadcast' : c.type === 'event_group' ? 'Group message' : 'Direct message'}
                </p>
              </button>
            ))}

            {selectedConv && (
              <div style={boxStyle}>
                <h3 style={{ margin: '0 0 16px', fontSize: 18, color: goldLight }}>{selectedConv.name}</h3>
                <div style={{ maxHeight: 300, overflowY: 'auto', marginBottom: 16 }}>
                  {messages.length === 0 ? (
                    <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14 }}>No messages yet.</p>
                  ) : (
                    messages.map((m) => (
                      <div
                        key={m.id}
                        style={{
                          padding: 12,
                          marginBottom: 8,
                          background: m.senderId === userId ? 'rgba(201,162,39,0.15)' : 'rgba(255,255,255,0.06)',
                          borderRadius: 10,
                          borderLeft: m.senderId === userId ? `3px solid ${gold}` : '3px solid transparent',
                        }}
                      >
                        <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', marginBottom: 4 }}>
                          @{m.senderUsername || 'Unknown'} · {m.createdAt ? new Date(m.createdAt).toLocaleString() : ''}
                        </div>
                        <div style={{ color: '#fff', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                          {decryptedMessages[m.id] ?? (m.senderId === userId ? '(decrypting…)' : '…')}
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Reply…"
                  rows={3}
                  style={{ ...inputStyle, resize: 'vertical', marginBottom: 12 }}
                />
                <button onClick={handleReply} disabled={sending} style={{ ...btnPrimary, opacity: sending ? 0.7 : 1 }}>
                  {sending ? 'Sending…' : 'Reply'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
