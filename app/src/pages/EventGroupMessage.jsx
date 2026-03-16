/**
 * Group messaging: director or group moderator sends E2EE message to group members.
 * Participants = moderator + contestants with linkedUserId.
 */
import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { doc, getDoc, getDocs, collection, addDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { useMessaging } from '../context/MessagingContext'
import { cardGlass, gold, goldLight, fontSerif } from '../theme'

const boxStyle = { padding: 24, marginBottom: 20, ...cardGlass, borderRadius: 20, border: '1px solid rgba(201,162,39,0.25)' }
const inputStyle = { width: '100%', padding: 12, fontSize: 16, border: '1px solid rgba(255,255,255,0.3)', borderRadius: 10, background: 'rgba(255,255,255,0.08)', color: '#fff', boxSizing: 'border-box' }
const btnPrimary = { padding: '12px 24px', background: gold, color: '#1a1428', border: 'none', borderRadius: 10, fontWeight: 600, cursor: 'pointer' }

export default function EventGroupMessage() {
  const { eventId, groupId } = useParams()
  const navigate = useNavigate()
  const { keysReady, keyError } = useMessaging()
  const [group, setGroup] = useState(null)
  const [event, setEvent] = useState(null)
  const [contestants, setContestants] = useState([])
  const [usersMap, setUsersMap] = useState({})
  const [myUsername, setMyUsername] = useState('')
  const [loading, setLoading] = useState(true)
  const [messageText, setMessageText] = useState('')
  const [sending, setSending] = useState(false)
  const [msgError, setMsgError] = useState('')
  const [msgSuccess, setMsgSuccess] = useState('')

  const directorId = event?.directorId
  const isDirector = auth.currentUser?.uid === directorId
  const isModerator = group?.moderatorId === auth.currentUser?.uid

  useEffect(() => {
    if (!eventId || !groupId) return
    let mounted = true
    async function load() {
      try {
        const [eventSnap, groupSnap, contestantsSnap, meSnap] = await Promise.all([
          getDoc(doc(db, 'events', eventId)),
          getDoc(doc(db, 'events', eventId, 'groups', groupId)),
          getDocs(collection(db, 'events', eventId, 'contestants')),
          auth.currentUser ? getDoc(doc(db, 'users', auth.currentUser.uid)) : Promise.resolve({ exists: () => false }),
        ])
        if (mounted && eventSnap.exists()) setEvent({ id: eventSnap.id, ...eventSnap.data() })
        if (mounted && groupSnap.exists()) setGroup({ id: groupSnap.id, ...groupSnap.data() })
        if (mounted) setContestants(contestantsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        if (mounted && meSnap?.exists()) setMyUsername(meSnap.data().username || '')
      } catch (e) {
        console.error(e)
      }
      if (mounted) setLoading(false)
    }
    load()
    return () => { mounted = false }
  }, [eventId, groupId])

  // Resolve participant user IDs and load usernames
  const participantIds = (() => {
    if (!group) return []
    const ids = new Set()
    if (group.moderatorId) ids.add(group.moderatorId)
    const groupContestantIds = group.contestantIds || []
    contestants
      .filter((c) => groupContestantIds.includes(c.id) && c.linkedUserId)
      .forEach((c) => ids.add(c.linkedUserId))
    return [...ids].filter((id) => id !== auth.currentUser?.uid)
  })()

  useEffect(() => {
    if (participantIds.length === 0) return
    Promise.all(participantIds.map((id) => getDoc(doc(db, 'users', id))))
      .then((snaps) => {
        const map = {}
        snaps.forEach((s, i) => {
          if (s.exists()) map[participantIds[i]] = s.data()
        })
        setUsersMap(map)
      })
  }, [participantIds.join(',')])

  async function handleSend() {
    const text = (messageText || '').trim()
    if (!text) {
      setMsgError('Enter a message.')
      return
    }
    if (!keysReady) {
      setMsgError('Encryption keys are not ready. Try refreshing.')
      return
    }
    if (participantIds.length === 0) {
      setMsgError('No recipients in this group. Link contestants to Crown Hub users.')
      return
    }
    setSending(true)
    setMsgError('')
    setMsgSuccess('')
    try {
      const keyStorage = await import('../lib/keyStorage')
      const enc = await import('../lib/encryption')
      const myPubSnap = await getDoc(doc(db, 'users', auth.currentUser.uid, 'private', 'encryptionPublicKey'))
      const myPublicKey = myPubSnap.data()?.publicKey
      const myPrivateKey = await keyStorage.getStoredPrivateKey(auth.currentUser.uid)
      if (!myPublicKey || !myPrivateKey) {
        setMsgError('Your encryption keys are not ready.')
        setSending(false)
        return
      }
      const encryptedPayloads = {}
      const allIds = [...participantIds, auth.currentUser.uid]
      for (const rid of allIds) {
        const recipientPub = (await getDoc(doc(db, 'users', rid, 'private', 'encryptionPublicKey'))).data()?.publicKey
        if (!recipientPub) continue
        const result = await enc.encryptForRecipient(text, recipientPub, myPrivateKey, myPublicKey)
        encryptedPayloads[rid] = result
      }
      const allParticipantIds = [auth.currentUser.uid, ...participantIds]
      const convRef = await addDoc(collection(db, 'conversations'), {
        type: 'event_group',
        eventId,
        groupId,
        participantIds: allParticipantIds,
        createdBy: auth.currentUser.uid,
        name: group?.name || `Group: ${groupId}`,
        createdAt: new Date().toISOString(),
      })
      await addDoc(collection(db, 'conversations', convRef.id, 'messages'), {
        senderId: auth.currentUser.uid,
        senderUsername: myUsername || 'Moderator',
        type: 'group',
        encryptedPayloads,
        createdAt: new Date().toISOString(),
      })
      setMessageText('')
      setMsgSuccess(`Message sent to ${Object.keys(encryptedPayloads).length} recipients.`)
    } catch (e) {
      setMsgError(e.message || 'Could not send message.')
    }
    setSending(false)
  }

  if (loading || !event || !group) {
    return (
      <div style={{ padding: 24, color: '#fff' }}>
        <button onClick={() => navigate(-1)} style={{ marginBottom: 16, ...btnPrimary }}>← Back</button>
        <p>Loading…</p>
      </div>
    )
  }

  if (!isDirector && !isModerator) {
    return (
      <div style={{ padding: 24 }}>
        <button onClick={() => navigate(-1)} style={{ marginBottom: 16, ...btnPrimary }}>← Back</button>
        <div style={boxStyle}><p style={{ margin: 0, color: '#fff' }}>You don&apos;t have access to message this group.</p></div>
      </div>
    )
  }

  const backPath = auth.currentUser?.uid === directorId
    ? `/director/event/${eventId}/messages`
    : `/user/event/${eventId}`

  return (
    <div style={{ maxWidth: 640, margin: '0 auto', padding: 24 }}>
      <button onClick={() => navigate(backPath)} style={{ marginBottom: 16, ...btnPrimary }}>← Back</button>
      <h1 style={{ margin: '0 0 8px', fontFamily: fontSerif, fontSize: 26, color: goldLight }}>Message group: {group.name}</h1>
      <p style={{ margin: '0 0 24px', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
        Recipients: group moderator and {contestants.filter((c) => (group.contestantIds || []).includes(c.id) && c.linkedUserId).length} linked contestants.
      </p>

      {keyError && <div style={{ ...boxStyle, background: 'rgba(200,80,80,0.2)', color: '#ff9c9c' }}>{keyError}</div>}

      <div style={boxStyle}>
        <textarea
          value={messageText}
          onChange={(e) => setMessageText(e.target.value)}
          placeholder="Your message…"
          rows={4}
          style={{ ...inputStyle, resize: 'vertical', marginBottom: 12 }}
        />
        {msgError && <p style={{ margin: '0 0 8px', color: '#ff9c9c', fontSize: 14 }}>{msgError}</p>}
        {msgSuccess && <p style={{ margin: '0 0 8px', color: '#90EE90', fontSize: 14 }}>{msgSuccess}</p>}
        <button onClick={handleSend} disabled={sending} style={{ ...btnPrimary, opacity: sending ? 0.7 : 1 }}>
          {sending ? 'Sending…' : 'Send to group'}
        </button>
      </div>
    </div>
  )
}
