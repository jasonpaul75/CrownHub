/**
 * Director messaging: Message All Event Users, create groups, group moderators message their group.
 * E2EE via MessagingContext.
 */
import { useContext, useState, useEffect, useCallback, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  doc, getDoc, getDocs, collection, addDoc, setDoc, onSnapshot, query, where,
} from 'firebase/firestore'
import { auth, db } from '../firebase'
import { EventDetailContext } from '../EventDetailContext'
import { useMessaging } from '../context/MessagingContext'
import { cardGlass, gold, goldLight, fontSerif } from '../theme'

const boxStyle = { padding: 24, marginBottom: 20, ...cardGlass, borderRadius: 20, border: '1px solid rgba(201,162,39,0.25)' }
const inputStyle = { width: '100%', padding: 12, fontSize: 16, border: '1px solid rgba(255,255,255,0.3)', borderRadius: 10, background: 'rgba(255,255,255,0.08)', color: '#fff', boxSizing: 'border-box' }
const btnPrimary = { padding: '12px 24px', background: gold, color: '#1a1428', border: 'none', borderRadius: 10, fontWeight: 600, cursor: 'pointer' }

export default function EventMessages() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const ctx = useContext(EventDetailContext)
  const event = ctx?.event
  const { keysReady, keyError } = useMessaging()
  const [followers, setFollowers] = useState([])
  const [groups, setGroups] = useState([])
  const [contestants, setContestants] = useState([])
  const [judges, setJudges] = useState([])
  const [usersMap, setUsersMap] = useState({})
  const [activeTab, setActiveTab] = useState('message') // 'message' | 'groups'
  const [messageText, setMessageText] = useState('')
  const [sending, setSending] = useState(false)
  const [msgError, setMsgError] = useState('')
  const [msgSuccess, setMsgSuccess] = useState('')
  const [groupForm, setGroupForm] = useState({ name: '', moderatorId: '', contestantIds: [] })
  const [creatingGroup, setCreatingGroup] = useState(false)
  const [allUsers, setAllUsers] = useState([])
  const [allUsersLoading, setAllUsersLoading] = useState(false)
  const [moderatorSearch, setModeratorSearch] = useState('')
  const [moderatorDropdownOpen, setModeratorDropdownOpen] = useState(false)
  const [dmTo, setDmTo] = useState('')
  const [dmText, setDmText] = useState('')
  const [dmRecipient, setDmRecipient] = useState(null)
  const [dmSearchUsers, setDmSearchUsers] = useState([])
  const [dmSearchLoading, setDmSearchLoading] = useState(false)
  const [dmShowDropdown, setDmShowDropdown] = useState(false)

  const directorId = event?.directorId
  const isDirector = auth.currentUser?.uid === directorId

  // Check if current user is a group moderator
  const myGroups = groups.filter((g) => g.moderatorId === auth.currentUser?.uid)

  useEffect(() => {
    if (!eventId) return
    const unsubF = onSnapshot(collection(db, 'events', eventId, 'followers'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      setFollowers(list)
    })
    const unsubG = onSnapshot(collection(db, 'events', eventId, 'groups'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      setGroups(list)
    })
    getDocs(collection(db, 'events', eventId, 'contestants')).then((s) =>
      setContestants(s.docs.map((d) => ({ id: d.id, ...d.data() })))
    )
    getDocs(collection(db, 'events', eventId, 'judges')).then((s) =>
      setJudges(s.docs.map((d) => ({ id: d.id, ...d.data() })))
    )
    return () => {
      unsubF()
      unsubG()
    }
  }, [eventId])

  // Load usernames for followers, judges, contestants, group moderators
  useEffect(() => {
    const ids = new Set()
    followers.forEach((f) => ids.add(f.id))
    judges.forEach((j) => { if (j.userId) ids.add(j.userId) })
    contestants.forEach((c) => c.linkedUserId && ids.add(c.linkedUserId))
    groups.forEach((g) => g.moderatorId && ids.add(g.moderatorId))
    if (ids.size === 0) return
    Promise.all([...ids].map((id) => getDoc(doc(db, 'users', id))))
      .then((snaps) => {
        const map = {}
        snaps.forEach((s, i) => {
          if (s.exists()) map[[...ids][i]] = s.data()
        })
        setUsersMap((prev) => ({ ...prev, ...map }))
      })
  }, [followers, contestants, judges, groups])

  // Load all users for moderator picker (directors only, when on Groups tab)
  useEffect(() => {
    if (!isDirector || activeTab !== 'groups') return
    setAllUsersLoading(true)
    getDocs(collection(db, 'users'))
      .then((snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((u) => u.id !== auth.currentUser?.uid && (u.username || u.email))
        setAllUsers(list)
        setUsersMap((prev) => {
          const next = { ...prev }
          list.forEach((u) => { next[u.id] = u })
          return next
        })
      })
      .finally(() => setAllUsersLoading(false))
  }, [isDirector, activeTab])

  const moderatorCandidates = useMemo(() => {
    const users = Array.isArray(allUsers) ? allUsers : []
    if (!moderatorSearch.trim()) return users.slice(0, 20)
    const q = moderatorSearch.trim().toLowerCase()
    return users
      .filter(
        (u) =>
          (u.username || '').toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q) ||
          ((u.firstName || '') + ' ' + (u.lastName || '')).toLowerCase().includes(q)
      )
      .slice(0, 20)
  }, [allUsers, moderatorSearch])

  // Search users for "Message a user" To: by username or first+last name
  useEffect(() => {
    const q = (dmTo || '').trim()
    if (q.length < 2 || activeTab !== 'message') {
      setDmSearchUsers([])
      return
    }
    setDmSearchLoading(true)
    getDocs(collection(db, 'users'))
      .then((snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((u) => u.id !== auth.currentUser?.uid && (u.username || u.email))
        const qLower = q.toLowerCase()
        const matched = list.filter(
          (u) =>
            (u.username || '').toLowerCase().includes(qLower) ||
            (u.email || '').toLowerCase().includes(qLower) ||
            ((u.firstName || '') + ' ' + (u.lastName || '')).toLowerCase().includes(qLower) ||
            ((u.lastName || '') + ' ' + (u.firstName || '')).toLowerCase().includes(qLower)
        )
        setDmSearchUsers(matched.slice(0, 15))
      })
      .catch(() => setDmSearchUsers([]))
      .finally(() => setDmSearchLoading(false))
  }, [dmTo, activeTab])

  async function handleDmSend(e) {
    e?.preventDefault()
    const text = (dmText || '').trim()
    const recipient = dmRecipient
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
    setMsgSuccess('')
    try {
      const keyStorage = await import('../lib/keyStorage')
      const enc = await import('../lib/encryption')
      const myPubSnap = await getDoc(doc(db, 'users', auth.currentUser.uid, 'private', 'encryptionPublicKey'))
      const myPublicKey = myPubSnap.data()?.publicKey
      const myPrivateKey = await keyStorage.getStoredPrivateKey(auth.currentUser.uid)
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
      const participantIds = [auth.currentUser.uid, recipientId]
      const convSnap = await getDocs(query(collection(db, 'conversations'), where('participantIds', 'array-contains', recipientId)))
      let convRef = null
      for (const d of convSnap.docs) {
        const ids = d.data().participantIds || []
        if (ids.length === 2 && ids.includes(auth.currentUser.uid) && ids.includes(recipientId)) {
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
      const encryptedPayloads = { [recipientId]: result, [auth.currentUser.uid]: result }
      const meSnap = await getDoc(doc(db, 'users', auth.currentUser.uid))
      const myUsername = meSnap.exists() ? meSnap.data().username : 'Director'
      await addDoc(collection(db, 'conversations', convRef.id, 'messages'), {
        senderId: auth.currentUser.uid,
        senderUsername: myUsername,
        type: 'dm',
        encryptedPayloads,
        createdAt: new Date().toISOString(),
      })
      setDmText('')
      setDmTo('')
      setDmRecipient(null)
      setMsgSuccess('Message sent.')
    } catch (err) {
      setMsgError(err.message || 'Could not send.')
    }
    setSending(false)
  }

  /** Get user IDs for "Message All": followers + linked contestants + judges with userId */
  const getAllEventUserIds = useCallback(() => {
    const ids = new Set()
    followers.forEach((f) => ids.add(f.id))
    contestants.forEach((c) => c.linkedUserId && ids.add(c.linkedUserId))
    judges.forEach((j) => j.userId && ids.add(j.userId))
    return [...ids].filter((id) => id !== auth.currentUser?.uid)
  }, [followers, contestants, judges])

  async function handleMessageAll() {
    const text = (messageText || '').trim()
    if (!text) {
      setMsgError('Enter a message.')
      return
    }
    if (!keysReady) {
      setMsgError('Encryption keys are not ready. Try refreshing.')
      return
    }
    const recipientIds = getAllEventUserIds()
    if (recipientIds.length === 0) {
      setMsgError('No recipients. Add event followers, link contestants to Crown Hub users, or ensure judges have user accounts.')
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
        setMsgError('Your encryption keys are not ready. Open Messages or try refreshing.')
        setSending(false)
        return
      }
      const encryptedPayloads = {}
      const allIds = [...recipientIds, auth.currentUser.uid]
      for (const rid of allIds) {
        const recipientPub = (await getDoc(doc(db, 'users', rid, 'private', 'encryptionPublicKey'))).data()?.publicKey
        if (!recipientPub) continue
        const result = await enc.encryptForRecipient(text, recipientPub, myPrivateKey, myPublicKey)
        encryptedPayloads[rid] = result
      }
      const convRef = await addDoc(collection(db, 'conversations'), {
        type: 'event_broadcast',
        eventId,
        participantIds: [auth.currentUser.uid, ...recipientIds],
        createdBy: auth.currentUser.uid,
        name: `Event: ${event?.name || 'Broadcast'}`,
        createdAt: new Date().toISOString(),
      })
      await addDoc(collection(db, 'conversations', convRef.id, 'messages'), {
        senderId: auth.currentUser.uid,
        senderUsername: usersMap[auth.currentUser.uid]?.username || 'Director',
        type: 'broadcast',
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

  async function handleCreateGroup() {
    const name = (groupForm.name || '').trim()
    const moderatorId = groupForm.moderatorId
    if (!name || !moderatorId) {
      setMsgError('Enter group name and select a moderator.')
      return
    }
    setCreatingGroup(true)
    setMsgError('')
    try {
      await addDoc(collection(db, 'events', eventId, 'groups'), {
        name,
        moderatorId,
        contestantIds: groupForm.contestantIds || [],
        createdAt: new Date().toISOString(),
      })
      await setDoc(doc(db, 'events', eventId, 'groupModeratorIds', moderatorId), {
        assignedAt: new Date().toISOString(),
      })
      setGroupForm({ name: '', moderatorId: '', contestantIds: [] })
      setMsgSuccess('Group created.')
    } catch (e) {
      setMsgError(e.message || 'Could not create group.')
    }
    setCreatingGroup(false)
  }

  if (!event) return <div style={{ padding: 24, color: '#fff' }}>Loading event…</div>
  if (!isDirector && myGroups.length === 0) {
    return (
      <div style={{ padding: 24 }}>
        <button onClick={() => navigate(`/director/event/${eventId}`)} style={{ marginBottom: 16, ...btnPrimary }}>← Back</button>
        <div style={boxStyle}><p style={{ margin: 0, color: '#fff' }}>You don&apos;t have access to event messaging.</p></div>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 640, margin: '0 auto', padding: 24 }}>
      <button onClick={() => navigate(`/director/event/${eventId}`)} style={{ marginBottom: 16, ...btnPrimary }}>← Back to event</button>
      <h1 style={{ margin: '0 0 8px', fontFamily: fontSerif, fontSize: 26, color: goldLight }}>Event messages</h1>
      <p style={{ margin: '0 0 24px', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
        Message all event users or create groups with moderators. Only Crown Hub users with linked accounts can receive messages.
      </p>

      {keyError && <div style={{ ...boxStyle, background: 'rgba(200,80,80,0.2)', color: '#ff9c9c' }}>{keyError}</div>}

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <button
          onClick={() => setActiveTab('message')}
          style={{
            ...btnPrimary,
            background: activeTab === 'message' ? gold : 'rgba(255,255,255,0.2)',
            color: activeTab === 'message' ? '#1a1428' : '#fff',
          }}
        >
          Message all
        </button>
        <button
          onClick={() => setActiveTab('groups')}
          style={{
            ...btnPrimary,
            background: activeTab === 'groups' ? gold : 'rgba(255,255,255,0.2)',
            color: activeTab === 'groups' ? '#1a1428' : '#fff',
          }}
        >
          Groups
        </button>
      </div>

      {activeTab === 'message' && (
        <>
          <div style={boxStyle}>
            <h2 style={{ margin: '0 0 16px', fontSize: 18, color: goldLight }}>Message all event users</h2>
            <p style={{ margin: '0 0 16px', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
              Recipients: event followers, contestants with linked Crown Hub accounts, and judges. Messages are end-to-end encrypted.
            </p>
            <textarea
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Your message…"
              rows={4}
              style={{ ...inputStyle, resize: 'vertical', marginBottom: 12 }}
            />
            {msgError && <p style={{ margin: '0 0 8px', color: '#ff9c9c', fontSize: 14 }}>{msgError}</p>}
            {msgSuccess && <p style={{ margin: '0 0 8px', color: '#90EE90', fontSize: 14 }}>{msgSuccess}</p>}
            <button onClick={handleMessageAll} disabled={sending} style={{ ...btnPrimary, opacity: sending ? 0.7 : 1 }}>
              {sending ? 'Sending…' : 'Send to all'}
            </button>
          </div>
          {isDirector && (
            <div style={boxStyle}>
              <h2 style={{ margin: '0 0 16px', fontSize: 18, color: goldLight }}>Message a specific user</h2>
              <p style={{ margin: '0 0 16px', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
                Send a private message. Search by username or first and last name in the To: field. End-to-end encrypted.
              </p>
              <form onSubmit={handleDmSend}>
                <label style={{ display: 'block', marginBottom: 8, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>To:</label>
                <div style={{ position: 'relative', marginBottom: 16 }}>
                  {dmRecipient ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ color: '#fff', fontSize: 15 }}>
                        @{dmRecipient.username || dmRecipient.email || 'User'}
                        {[dmRecipient.firstName, dmRecipient.lastName].filter(Boolean).length ? ` (${[dmRecipient.firstName, dmRecipient.lastName].filter(Boolean).join(' ')})` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => { setDmRecipient(null); setDmTo('') }}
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
                        value={dmTo}
                        onChange={(e) => { setDmTo(e.target.value); setDmShowDropdown(true) }}
                        onFocus={() => setDmShowDropdown(true)}
                        style={{ ...inputStyle }}
                      />
                      {dmShowDropdown && (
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
                          {dmSearchLoading ? (
                            <div style={{ padding: 12, color: 'rgba(255,255,255,0.7)' }}>Searching…</div>
                          ) : dmSearchUsers.length === 0 ? (
                            <div style={{ padding: 12, color: 'rgba(255,255,255,0.7)', fontSize: 14 }}>
                              {dmTo.trim().length >= 2 ? 'No matching users.' : 'Type username or first and last name.'}
                            </div>
                          ) : (
                            dmSearchUsers.map((u) => (
                              <button
                                key={u.id}
                                type="button"
                                onClick={() => {
                                  setDmRecipient(u)
                                  setDmTo('')
                                  setDmShowDropdown(false)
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
                  value={dmText}
                  onChange={(e) => setDmText(e.target.value)}
                  placeholder="Your message…"
                  rows={3}
                  style={{ ...inputStyle, resize: 'vertical', marginBottom: 12 }}
                />
                <button type="submit" disabled={sending} style={{ ...btnPrimary, opacity: sending ? 0.7 : 1 }}>
                  {sending ? 'Sending…' : 'Send'}
                </button>
              </form>
            </div>
          )}
        </>
      )}

      {activeTab === 'groups' && (
        <>
          {isDirector && (
            <div style={boxStyle}>
              <h2 style={{ margin: '0 0 16px', fontSize: 18, color: goldLight }}>Create group</h2>
              <p style={{ margin: '0 0 16px', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
                Search any Crown Hub user to assign as moderator. They can message only their group&apos;s contestants.
              </p>
              <input
                type="text"
                placeholder="Group name (e.g. Little Miss Division)"
                value={groupForm.name}
                onChange={(e) => setGroupForm((p) => ({ ...p, name: e.target.value }))}
                style={{ ...inputStyle, marginBottom: 12 }}
              />
              <label style={{ display: 'block', marginBottom: 8, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>Moderator</label>
              <div style={{ position: 'relative', marginBottom: 12 }}>
                {groupForm.moderatorId ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ color: '#fff', fontSize: 14 }}>@{usersMap[groupForm.moderatorId]?.username || 'User'}</span>
                    <button
                      type="button"
                      onClick={() => setGroupForm((p) => ({ ...p, moderatorId: '' }))}
                      style={{ padding: '4px 12px', fontSize: 12, background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.5)', borderRadius: 6, cursor: 'pointer' }}
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      placeholder={allUsersLoading ? 'Loading users…' : 'Search by @username or email…'}
                      value={moderatorSearch}
                      onChange={(e) => { setModeratorSearch(e.target.value); setModeratorDropdownOpen(true) }}
                      onFocus={() => setModeratorDropdownOpen(true)}
                      style={{ ...inputStyle, background: '#1a1a2e' }}
                    />
                    {moderatorDropdownOpen && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '100%',
                          left: 0,
                          right: 0,
                          marginTop: 4,
                          maxHeight: 240,
                          overflowY: 'auto',
                          background: '#1a1a2e',
                          border: '1px solid rgba(255,255,255,0.2)',
                          borderRadius: 10,
                          zIndex: 10,
                        }}
                      >
                        {moderatorCandidates.length === 0 ? (
                          <div style={{ padding: 12, color: 'rgba(255,255,255,0.7)', fontSize: 14 }}>
                            {moderatorSearch ? 'No matching users.' : 'Type to search.'}
                          </div>
                        ) : (
                          moderatorCandidates.map((u) => (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => {
                                setGroupForm((p) => ({ ...p, moderatorId: u.id }))
                                setModeratorSearch('')
                                setModeratorDropdownOpen(false)
                              }}
                              style={{ width: '100%', padding: '10px 12px', border: 'none', background: 'none', color: '#fff', cursor: 'pointer', textAlign: 'left', fontSize: 14 }}
                            >
                              @{u.username || u.email || 'User'}
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
              <label style={{ display: 'block', marginBottom: 8, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>Contestants in this group</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                {contestants.map((c) => (
                  <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={groupForm.contestantIds.includes(c.id)}
                      onChange={(e) => {
                        const ids = e.target.checked
                          ? [...groupForm.contestantIds, c.id]
                          : groupForm.contestantIds.filter((id) => id !== c.id)
                        setGroupForm((p) => ({ ...p, contestantIds: ids }))
                      }}
                    />
                    <span style={{ color: '#fff' }}>{c.name}</span>
                  </label>
                ))}
              </div>
              {msgError && <p style={{ margin: '0 0 8px', color: '#ff9c9c', fontSize: 14 }}>{msgError}</p>}
              {msgSuccess && <p style={{ margin: '0 0 8px', color: '#90EE90', fontSize: 14 }}>{msgSuccess}</p>}
              <button onClick={handleCreateGroup} disabled={creatingGroup} style={{ ...btnPrimary, opacity: creatingGroup ? 0.7 : 1 }}>
                {creatingGroup ? 'Creating…' : 'Create group'}
              </button>
            </div>
          )}
          <h2 style={{ margin: '0 0 12px', fontSize: 18, color: goldLight }}>Groups</h2>
          {groups.length === 0 ? (
            <div style={boxStyle}><p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>No groups yet.</p></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {groups.map((g) => (
                <div key={g.id} style={boxStyle}>
                  <strong style={{ color: goldLight }}>{g.name}</strong>
                  <p style={{ margin: '4px 0 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
                    Moderator: @{usersMap[g.moderatorId]?.username || g.moderatorId} · {g.contestantIds?.length || 0} contestants
                  </p>
                  {(isDirector || g.moderatorId === auth.currentUser?.uid) && (
                    <button
                      onClick={() => navigate(`/director/event/${eventId}/messages/group/${g.id}`)}
                      style={{ marginTop: 12, ...btnPrimary }}
                    >
                      Message this group
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
