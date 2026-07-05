import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  doc, getDoc, setDoc, collectionGroup, query, where, getDocs, onSnapshot, addDoc, collection, updateDoc, deleteDoc, arrayUnion, arrayRemove, limit,
} from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage'
import { auth, db, storage } from '../firebase'
import { cardGlass, gold, goldLight, goldDark, fontSerif } from '../theme'
import { getBusinessTypeLabel } from '../lib/vendorBusinessTypes'
import ReportButton from '../components/ReportButton'
import { useMessaging } from '../context/MessagingContext'
import { useToast } from '../context/ToastContext'

const ACCEPT_MEDIA = 'image/*,video/*'

function VotedPageantsTab({ userId, navigate, cardStyle }) {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    if (!userId) return
    getDocs(query(collectionGroup(db, 'userVotes'), where('userId', '==', userId))).then((snap) => {
      const eventIds = [...new Set(snap.docs.map((d) => d.ref.parent.parent?.id).filter(Boolean))]
      if (eventIds.length === 0) {
        setEvents([])
        setLoading(false)
        return
      }
      Promise.all(eventIds.map((id) => getDoc(doc(db, 'events', id)))).then((snaps) => {
        const list = snaps.filter((s) => s.exists()).map((s) => ({ id: s.id, ...s.data() }))
        list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        setEvents(list)
      }).finally(() => setLoading(false))
    }).catch(() => setLoading(false))
  }, [userId])
  if (loading) return <div style={{ padding: 24, textAlign: 'center', color: 'rgba(255,255,255,0.8)' }}>Loading…</div>
  if (events.length === 0) return <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>No voted pageants yet.</p>
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {events.map((ev) => (
        <button
          key={ev.id}
          type="button"
          onClick={() => navigate(`/user/event/${ev.id}`)}
          style={{ ...cardStyle, padding: 16, textAlign: 'left', cursor: 'pointer', border: 'none' }}
        >
          <strong style={{ color: '#fff' }}>{ev.name || 'Event'}</strong>
          {ev.date && <span style={{ display: 'block', fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 4 }}>{ev.date}</span>}
        </button>
      ))}
    </div>
  )
}

function MarketplaceActivityTab({ userId, isOwner, navigate, cardStyle }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [eventsMap, setEventsMap] = useState({})
  useEffect(() => {
    if (!userId || !isOwner) return
    getDocs(query(collectionGroup(db, 'orders'), where('userId', '==', userId)))
      .then((snap) => {
        const list = snap.docs.map((d) => {
          const eventId = d.ref.parent?.parent?.id
          return { id: d.id, eventId, ...d.data(), _ref: d.ref }
        })
        list.sort((a, b) => {
          const aTs = a.createdAt?.seconds ?? (a.createdAt ? new Date(a.createdAt).getTime() / 1000 : 0)
          const bTs = b.createdAt?.seconds ?? (b.createdAt ? new Date(b.createdAt).getTime() / 1000 : 0)
          return bTs - aTs
        })
        setOrders(list)
        const eventIds = [...new Set(list.map((o) => o.eventId).filter(Boolean))]
        if (eventIds.length === 0) return
        return Promise.all(eventIds.map((id) => getDoc(doc(db, 'events', id))))
      })
      .then((snaps) => {
        if (!snaps) return
        const map = {}
        snaps.forEach((s) => {
          if (s.exists()) map[s.id] = s.data()
        })
        setEventsMap(map)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [userId, isOwner])
  if (!isOwner) return <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>Marketplace activity is only visible on your own profile.</p>
  if (loading) return <div style={{ padding: 24, textAlign: 'center', color: 'rgba(255,255,255,0.8)' }}>Loading…</div>
  if (orders.length === 0) return <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>No marketplace activity yet. Purchases and sign-ups made while logged in will appear here.</p>
  const formatPrice = (cents) => cents != null ? '$' + (cents / 100).toFixed(2) : ''
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {orders.map((o) => {
        const ev = o.eventId ? eventsMap[o.eventId] : null
        const eventName = ev?.name || 'Event'
        return (
          <div key={`${o.eventId}-${o.id}`} style={{ ...cardStyle, padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flexstart', gap: 8, flexWrap: 'wrap' }}>
              <div>
                <strong style={{ color: '#fff' }}>{o.type === 'contestant_signup' ? 'Contestant sign-up' : 'Store purchase'}</strong>
                <span style={{ display: 'block', fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 4 }}>{eventName}</span>
              </div>
              {o.amountTotal != null && o.amountTotal > 0 && (
                <span style={{ fontSize: 15, fontWeight: 600, color: gold }}>{formatPrice(o.amountTotal)}</span>
              )}
            </div>
            {o.type === 'store' && o.items?.length > 0 && (
              <ul style={{ margin: '8px 0 0', paddingLeft: 20, fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>
                {o.items.slice(0, 5).map((it, i) => (
                  <li key={i}>{it.name || 'Item'} × {it.quantity || 1}</li>
                ))}
                {o.items.length > 5 && <li>…and {o.items.length - 5} more</li>}
              </ul>
            )}
            {o.type === 'contestant_signup' && o.contestantName && (
              <p style={{ margin: '8px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>{o.contestantName}</p>
            )}
            <button
              type="button"
              onClick={() => o.eventId && navigate(`/user/event/${o.eventId}`)}
              style={{ marginTop: 12, padding: '8px 14px', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 8, color: '#fff', cursor: 'pointer', fontSize: 13 }}
            >
              View event
            </button>
          </div>
        )
      })}
    </div>
  )
}

export default function UserProfile() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const currentUserId = auth.currentUser?.uid
  const isOwner = currentUserId === userId
  const { keysReady } = useMessaging()
  const { showToast } = useToast()

  const [profile, setProfile] = useState(null)
  const [privateData, setPrivateData] = useState(null)
  const [voteCount, setVoteCount] = useState(0)
  const [followersCount, setFollowersCount] = useState(0)
  const [activeTab, setActiveTab] = useState('posts')
  const [loading, setLoading] = useState(true)

  const [posts, setPosts] = useState([])
  const [postsLoading, setPostsLoading] = useState(false)
  const [postText, setPostText] = useState('')
  const [mediaFiles, setMediaFiles] = useState([])
  const [taggedUsers, setTaggedUsers] = useState([])
  const [showTagSearch, setShowTagSearch] = useState(false)
  const [tagSearchQuery, setTagSearchQuery] = useState('')
  const [searchableUsers, setSearchableUsers] = useState([])
  const [posting, setPosting] = useState(false)
  const [createError, setCreateError] = useState('')
  const [postVisibility, setPostVisibility] = useState('public')
  const [postMenuOpen, setPostMenuOpen] = useState(null)
  const [editingPostId, setEditingPostId] = useState(null)
  const [editText, setEditText] = useState('')
  const [editError, setEditError] = useState('')
  const [deletingPostId, setDeletingPostId] = useState(null)
  const [likesByPost, setLikesByPost] = useState({})
  const [commentsByPost, setCommentsByPost] = useState({})
  const [expandedCommentsPostId, setExpandedCommentsPostId] = useState(null)
  const [commentText, setCommentText] = useState('')
  const [submittingCommentPostId, setSubmittingCommentPostId] = useState(null)
  const [sharingPostId, setSharingPostId] = useState(null)
  const [shareModalPost, setShareModalPost] = useState(null)
  const [shareCommentText, setShareCommentText] = useState('')
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [avatarError, setAvatarError] = useState('')
  const [showCreatePost, setShowCreatePost] = useState(false)
  const [showMessageModal, setShowMessageModal] = useState(false)
  const [messageText, setMessageText] = useState('')
  const [messageSending, setMessageSending] = useState(false)
  const [messageError, setMessageError] = useState('')
  const [followLoading, setFollowLoading] = useState(false)
  const fileInputRef = useRef(null)
  const avatarInputRef = useRef(null)
  const tagSearchRef = useRef(null)
  const postMenuRef = useRef(null)
  const searchRef = useRef(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [showSearchDropdown, setShowSearchDropdown] = useState(false)
  const [searchResults, setSearchResults] = useState([])
  const [searchData, setSearchData] = useState({ users: [], events: [], vendorIds: [] })
  const [searchDataLoaded, setSearchDataLoaded] = useState(false)
  const [searchDataLoading, setSearchDataLoading] = useState(false)

  // Load search data when user focuses search or types
  useEffect(() => {
    if (!searchQuery.trim() && !showSearchDropdown) return
    if (searchDataLoaded) return
    setSearchDataLoading(true)
    Promise.all([
      getDocs(collection(db, 'users')),
      getDocs(query(collection(db, 'events'), limit(300))),
      getDocs(query(collection(db, 'marketplaceItems'), limit(500))),
    ])
      .then(([usersSnap, eventsSnap, itemsSnap]) => {
        const users = usersSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        const events = eventsSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        const vendorIds = [...new Set(itemsSnap.docs.map((d) => d.data().authorId || d.data().storeUserId).filter(Boolean))]
        setSearchData({ users, events, vendorIds })
        setSearchDataLoaded(true)
      })
      .catch(() => setSearchDataLoaded(true))
      .finally(() => setSearchDataLoading(false))
  }, [searchQuery, showSearchDropdown, searchDataLoaded])

  // Filter results when searchQuery changes
  useEffect(() => {
    const q = (searchQuery || '').trim().toLowerCase()
    if (!q || q.length < 2) {
      setSearchResults([])
      return
    }
    const { users, events, vendorIds } = searchData
    const results = []
    const seen = new Set()
    users.forEach((u) => {
      const un = (u.username || '').toLowerCase()
      const em = (u.email || '').toLowerCase()
      const fn = (u.firstName || '').toLowerCase()
      const ln = (u.lastName || '').toLowerCase()
      const fullNameLower = `${fn} ${ln}`.trim().toLowerCase()
      if ((un && un.includes(q)) || (em && em.includes(q)) || (fn && fn.includes(q)) || (ln && ln.includes(q)) || (fullNameLower && fullNameLower.includes(q))) {
        const key = `user-${u.id}`
        if (!seen.has(key)) {
          seen.add(key)
          const isDirector = ['free', 'paid', 'paid_one_time'].includes(u.directorAccess)
          const isVendor = u.role === 'vendor' || vendorIds.includes(u.id)
          let type = 'user'
          if (isDirector && isVendor) type = 'director_vendor'
          else if (isDirector) type = 'director'
          else if (isVendor) type = 'vendor'
          const displayName = [u.firstName, u.lastName].filter(Boolean).join(' ')
          const label = displayName ? `@${u.username || u.email || 'User'} (${displayName})` : `@${u.username || u.email || 'User'}`
          results.push({ type, id: u.id, label, path: `/user/profile/${u.id}`, storePath: (isVendor || isDirector) ? `/user/store/${u.id}` : null })
        }
      }
    })
    events.forEach((ev) => {
      const name = (ev.name || '').toLowerCase()
      if (name && name.includes(q) && ev.directorId) {
        const key = `event-${ev.id}`
        if (!seen.has(key)) {
          seen.add(key)
          const director = users.find((x) => x.id === ev.directorId)
          results.push({ type: 'event', id: ev.id, label: ev.name || 'Event', path: `/user/event/${ev.id}`, directorName: director?.username })
        }
      }
    })
    setSearchResults(results.slice(0, 20))
  }, [searchQuery, searchData])

  // Close search dropdown on click outside
  useEffect(() => {
    function handleClick(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSearchDropdown(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  useEffect(() => {
    if (!userId) return
    async function load() {
      try {
        const userSnap = await getDoc(doc(db, 'users', userId))
        if (!userSnap.exists()) {
          setProfile(null)
          setLoading(false)
          return
        }
        const pData = { id: userSnap.id, ...userSnap.data() }
        setProfile(pData)
        setFollowersCount((pData.followerIds || []).length)
        if (isOwner) {
          getDoc(doc(db, 'users', userId, 'private', 'profile')).then((p) => {
            if (p.exists()) setPrivateData(p.data())
          }).catch(() => {})
        }

        const votesSnap = await getDocs(
          query(collectionGroup(db, 'userVotes'), where('userId', '==', userId))
        )
        let totalVotes = 0
        votesSnap.docs.forEach((d) => {
          const data = d.data()
          const votes = data.contestantVotes || {}
          Object.values(votes).forEach((v) => {
            const n = parseInt(v, 10) || 0
            if (n > 0) totalVotes += n
          })
        })
        setVoteCount(totalVotes)
      } catch (e) {
        console.error(e)
      }
      setLoading(false)
    }
    load()
  }, [userId, isOwner])

  useEffect(() => {
    if (!userId) return
    setPostsLoading(true)
    const userPosts = []
    const eventPosts = []
    const merge = async () => {
      const list = []
      userPosts.forEach((d) => {
        const data = d.data()
        list.push({ id: d.id, eventId: null, authorId: data.authorId || userId, isUserPost: true, ...data, _ref: d.ref })
      })
      eventPosts.forEach((d) => {
        const data = d.data()
        const eventId = d.ref.parent?.parent?.id
        list.push({ id: d.id, eventId: eventId || null, authorId: data.directorId || userId, isUserPost: false, ...data, _ref: d.ref })
      })
      let profileFriendIds = []
      if (!isOwner && list.some((p) => p.isUserPost && (p.visibility || 'public') === 'friendsOnly')) {
        const profileSnap = await getDoc(doc(db, 'users', userId))
        profileFriendIds = profileSnap.exists() ? (profileSnap.data().friendIds || []) : []
      }
      const visibility = (p) => p.visibility || 'public'
      const filteredList = list.filter((p) => {
        if (!p.isUserPost) return true
        const vis = visibility(p)
        if (vis === 'onlyMe') return isOwner
        if (vis === 'friendsOnly') return isOwner || profileFriendIds.includes(currentUserId)
        return true
      })
      filteredList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      setPosts(filteredList)
      setPostsLoading(false)
    }
    const unsubUser = onSnapshot(collection(db, 'users', userId, 'posts'), (snap) => {
      userPosts.length = 0
      snap.docs.forEach((d) => userPosts.push(d))
      merge()
    }, (err) => { console.error(err); setPostsLoading(false) })
    const unsubEvents = onSnapshot(
      query(collectionGroup(db, 'posts'), where('directorId', '==', userId)),
      (snap) => {
        eventPosts.length = 0
        snap.docs.forEach((d) => eventPosts.push(d))
        merge()
      },
      (err) => { console.error(err); setPostsLoading(false) }
    )
    return () => { unsubUser(); unsubEvents() }
  }, [userId, isOwner, currentUserId])

  useEffect(() => {
    if (!posts.length || !currentUserId) return
    const loadLikes = async () => {
      const updates = {}
      await Promise.all(posts.map(async (p) => {
        if (!p._ref) return
        try {
          const snap = await getDocs(collection(p._ref, 'likes'))
          const likedByMe = snap.docs.some((d) => d.id === currentUserId)
          updates[`${p.isUserPost ? 'u' : 'e'}-${p.authorId || p.eventId}-${p.id}`] = { count: snap.size, likedByMe }
        } catch (e) {
          updates[`${p.isUserPost ? 'u' : 'e'}-${p.authorId || p.eventId}-${p.id}`] = { count: 0, likedByMe: false }
        }
      }))
      setLikesByPost((prev) => ({ ...prev, ...updates }))
    }
    loadLikes()
  }, [posts, currentUserId])

  async function loadComments(post) {
    if (!post._ref) return
    const key = `${post.isUserPost ? 'u' : 'e'}-${post.authorId || post.eventId}-${post.id}`
    try {
      const snap = await getDocs(collection(post._ref, 'comments'))
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''))
      setCommentsByPost((prev) => ({ ...prev, [key]: list }))
    } catch (e) {
      setCommentsByPost((prev) => ({ ...prev, [key]: [] }))
    }
  }

  async function handleLikeClick(post) {
    if (!currentUserId || !post._ref) return
    const key = `${post.isUserPost ? 'u' : 'e'}-${post.authorId || post.eventId}-${post.id}`
    const likeRef = doc(post._ref, 'likes', currentUserId)
    const current = likesByPost[key] || { count: 0, likedByMe: false }
    try {
      if (current.likedByMe) {
        await deleteDoc(likeRef)
        setLikesByPost((prev) => ({ ...prev, [key]: { count: Math.max(0, current.count - 1), likedByMe: false } }))
      } else {
        await setDoc(likeRef, { createdAt: new Date().toISOString() })
        setLikesByPost((prev) => ({ ...prev, [key]: { count: current.count + 1, likedByMe: true } }))
      }
    } catch (e) {
      console.error(e)
    }
  }

  async function handleCommentSubmit(post, e) {
    e.preventDefault()
    const text = commentText.trim()
    if (!text || !currentUserId || !post._ref) return
    const key = `${post.isUserPost ? 'u' : 'e'}-${post.authorId || post.eventId}-${post.id}`
    setSubmittingCommentPostId(post.id)
    try {
      const userSnap = await getDoc(doc(db, 'users', currentUserId))
      const username = userSnap.exists() ? userSnap.data().username || 'User' : 'User'
      const commentRef = await addDoc(collection(post._ref, 'comments'), {
        userId: currentUserId,
        username,
        text,
        createdAt: new Date().toISOString(),
      })
      const newComment = { id: commentRef.id, userId: currentUserId, username, text, createdAt: new Date().toISOString() }
      setCommentsByPost((prev) => ({ ...prev, [key]: [...(prev[key] || []), newComment] }))
      setCommentText('')
    } catch (e) {
      console.error(e)
    }
    setSubmittingCommentPostId(null)
  }

  useEffect(() => {
    function handleClickOutside(e) {
      if (tagSearchRef.current && !tagSearchRef.current.contains(e.target)) setShowTagSearch(false)
    }
    if (showTagSearch) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showTagSearch])

  useEffect(() => {
    function handleClickOutside(e) {
      if (postMenuRef.current && !postMenuRef.current.contains(e.target)) setPostMenuOpen(null)
    }
    if (postMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [postMenuOpen])

  useEffect(() => {
    if (!showTagSearch) return
    getDocs(collection(db, 'users')).then((snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((u) => u.username && u.id !== currentUserId)
      setSearchableUsers(list)
    }).catch(() => setSearchableUsers([]))
  }, [showTagSearch, currentUserId])

  const filteredUsers = tagSearchQuery.trim()
    ? searchableUsers.filter((u) => (u.username || '').toLowerCase().includes(tagSearchQuery.toLowerCase())).slice(0, 8)
    : searchableUsers.slice(0, 8)

  function addTag(user) {
    if (!taggedUsers.some((t) => t.id === user.id)) setTaggedUsers((prev) => [...prev, { id: user.id, username: user.username }])
    setShowTagSearch(false)
    setTagSearchQuery('')
  }

  function removeTag(idToRemove) {
    setTaggedUsers((prev) => prev.filter((t) => t.id !== idToRemove))
  }

  function handleMediaChange(e) {
    const files = Array.from(e.target.files || [])
    setMediaFiles((prev) => [...prev, ...files].slice(0, 4))
    e.target.value = ''
  }

  function removeMedia(index) {
    setMediaFiles((prev) => prev.filter((_, i) => i !== index))
  }

  async function uploadMedia(file) {
    const ext = file.name.split('.').pop() || 'jpg'
    const path = `users/${currentUserId}/posts/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`
    const storageRef = ref(storage, path)
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Upload timed out.')), 30000))
    await Promise.race([uploadBytes(storageRef, file), timeout])
    return getDownloadURL(storageRef)
  }

  async function handleAvatarUpload(e) {
    const file = e?.target?.files?.[0]
    if (!file || !isOwner || !userId) return
    if (!file.type.startsWith('image/')) {
      setAvatarError('Please select an image file (JPG, PNG, etc.).')
      return
    }
    setAvatarError('')
    setAvatarUploading(true)
    try {
      const oldPhotoUrl = profile?.photoUrl
      if (oldPhotoUrl && oldPhotoUrl.includes('firebasestorage.googleapis.com')) {
        try {
          const match = oldPhotoUrl.match(/\/o\/([^?]+)/)
          if (match) {
            const path = decodeURIComponent(match[1])
            await deleteObject(ref(storage, path))
          }
        } catch (delErr) {
          console.warn('Could not delete old avatar:', delErr)
        }
      }
      const ext = file.name.split('.').pop() || 'jpg'
      const path = `users/${userId}/avatar/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`
      const storageRef = ref(storage, path)
      const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Upload timed out.')), 20000))
      await Promise.race([uploadBytes(storageRef, file), timeout])
      const photoUrl = await getDownloadURL(storageRef)
      await updateDoc(doc(db, 'users', userId), { photoUrl })
      setProfile((p) => (p ? { ...p, photoUrl } : null))
    } catch (err) {
      setAvatarError(err.message || 'Upload failed.')
    }
    setAvatarUploading(false)
    e.target.value = ''
  }

  async function handleCreatePost(e) {
    e.preventDefault()
    setCreateError('')
    const text = (postText || '').trim()
    if (!text && mediaFiles.length === 0) {
      setCreateError('Add some text or a photo/video.')
      return
    }
    if (!currentUserId) return
    const userSnap = await getDoc(doc(db, 'users', currentUserId))
    const userData = userSnap.exists() ? userSnap.data() : {}
    const username = userData.username || 'User'
    // Ensure user doc exists (needed for some Firestore setups)
    if (!userSnap.exists()) {
      try {
        await setDoc(doc(db, 'users', currentUserId), { username: 'User', createdAt: new Date().toISOString() }, { merge: true })
      } catch (err) {
        setCreateError('Could not create user profile. You may need to complete sign-up first.')
        return
      }
    }
    setPosting(true)
    try {
      let mediaUrls = []
      const mediaTypes = []
      if (mediaFiles.length > 0) {
        try {
          for (const file of mediaFiles) {
            const url = await uploadMedia(file)
            mediaUrls.push(url)
            mediaTypes.push(file.type.startsWith('video/') ? 'video' : 'image')
          }
        } catch (uploadErr) {
          const msg = uploadErr.message || ''
          setCreateError(msg.includes('permission') || msg.includes('Permission') ? 'Photo upload denied. Check Firebase Storage rules (Storage → Rules) and ensure you’re logged in.' : `Photo upload failed: ${msg}`)
          setPosting(false)
          return
        }
      }
      const firstMedia = mediaUrls[0] || null
      const mediaUrlsList = mediaUrls.length > 1 ? mediaUrls : null
      const mediaTypesList = mediaTypes.length > 1 ? mediaTypes : null
      let postRef
      try {
        postRef = await addDoc(collection(db, 'users', currentUserId, 'posts'), {
          text: text || null,
          photoUrl: firstMedia,
          mediaUrls: mediaUrlsList,
          mediaTypes: mediaTypesList,
          authorId: currentUserId,
          authorUsername: username,
          taggedUserIds: taggedUsers.map((t) => t.id),
          taggedUsernames: taggedUsers.map((t) => t.username),
          visibility: postVisibility,
          createdAt: new Date().toISOString(),
        })
      } catch (firestoreErr) {
        const msg = firestoreErr.message || ''
        const code = firestoreErr.code || ''
        setCreateError(`Could not save post: ${code ? `[${code}] ` : ''}${msg}`)
        setPosting(false)
        return
      }
      const createdAt = new Date().toISOString()
      const newPost = {
        id: postRef.id,
        eventId: null,
        authorId: currentUserId,
        authorUsername: username,
        authorPhotoUrl: userData.photoUrl || null,
        isUserPost: true,
        text: text || null,
        photoUrl: firstMedia,
        mediaUrls: mediaUrlsList,
        mediaTypes: mediaTypesList,
        taggedUserIds: taggedUsers.map((t) => t.id),
        taggedUsernames: taggedUsers.map((t) => t.username),
        visibility: postVisibility,
        createdAt,
        _ref: postRef,
      }
      setPosts((prev) => [newPost, ...prev])
      setPostText('')
      setMediaFiles([])
      setTaggedUsers([])
      setShowCreatePost(false)
    } catch (err) {
      setCreateError(err.message || 'Failed to post.')
    }
    setPosting(false)
  }

  async function handleDeletePost(post) {
    const postRef = post._ref ?? (post.isUserPost
      ? doc(db, 'users', userId, 'posts', post.id)
      : post.eventId
        ? doc(db, 'events', post.eventId, 'posts', post.id)
        : null)
    if (!postRef) {
      showToast('Could not delete post.', 'error')
      return
    }
    setDeletingPostId(post.id)
    setPostMenuOpen(null)
    try {
      await deleteDoc(postRef)
      setPosts((prev) => prev.filter((p) => {
        const pRef = p._ref ?? (p.isUserPost ? doc(db, 'users', userId, 'posts', p.id) : p.eventId ? doc(db, 'events', p.eventId, 'posts', p.id) : null)
        return pRef?.path !== postRef.path
      }))
      showToast('Post removed.')
    } catch (err) {
      showToast(err.message || 'Could not delete post.', 'error')
    }
    setDeletingPostId(null)
  }

  function handleStartEdit(post) {
    setEditingPostId(post.id)
    setEditText(post.text || '')
    setEditError('')
    setPostMenuOpen(null)
  }

  function handleCancelEdit() {
    setEditingPostId(null)
    setEditText('')
    setEditError('')
  }

  async function handleSaveEdit(post) {
    if (!post._ref) return
    setEditError('')
    try {
      await updateDoc(post._ref, { text: editText.trim() || null })
      setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, text: editText.trim() || null } : p)))
      setEditingPostId(null)
      setEditText('')
    } catch (err) {
      setEditError(err.message || 'Could not update post.')
    }
  }

  const postKey = (p) => `${p.isUserPost ? 'u' : 'e'}-${p.authorId || p.eventId}-${p.id}`

  function openShareModal(post) {
    if (!currentUserId) return
    if (post.authorId === currentUserId || post.directorId === currentUserId) return
    setShareModalPost(post)
    setShareCommentText('')
  }

  async function handleShare(post, shareComment) {
    if (!currentUserId) return
    if (post.authorId === currentUserId || post.directorId === currentUserId) return
    const key = postKey(post)
    setSharingPostId(key)
    try {
      const userSnap = await getDoc(doc(db, 'users', currentUserId))
      const userData = userSnap.exists() ? userSnap.data() : {}
      const username = userData.username || 'User'
      const sharedFrom = {
        authorId: post.authorId || post.directorId,
        authorUsername: post.authorUsername || 'Director',
        postId: post.id,
        eventId: post.eventId || null,
        isUserPost: post.isUserPost,
        text: post.text || null,
        photoUrl: post.photoUrl || null,
        mediaUrls: post.mediaUrls || null,
        mediaTypes: post.mediaTypes || null,
      }
      const sharedPostData = {
        shareComment: (shareComment || '').trim() || null,
        authorId: currentUserId,
        authorUsername: username,
        authorPhotoUrl: userData.photoUrl || null,
        visibility: 'public',
        createdAt: new Date().toISOString(),
        isShared: true,
        sharedFrom,
      }
      const postRef = await addDoc(collection(db, 'users', currentUserId, 'posts'), sharedPostData)
      const newPost = {
        id: postRef.id,
        eventId: null,
        isUserPost: true,
        ...sharedPostData,
        _ref: postRef,
      }
      if (isOwner) {
        setPosts((prev) => [newPost, ...prev])
      }
      setShareModalPost(null)
      setShareCommentText('')
      setPostMenuOpen(null)
    } catch (err) {
      console.error('Share failed:', err)
    }
    setSharingPostId(null)
  }

  async function handleSendMessage(e) {
    e?.preventDefault()
    const text = (messageText || '').trim()
    if (!text || !currentUserId || !userId) {
      setMessageError('Enter a message.')
      return
    }
    if (!keysReady) {
      setMessageError('Encryption keys are not ready. Try refreshing.')
      return
    }
    setMessageSending(true)
    setMessageError('')
    try {
      const keyStorage = await import('../lib/keyStorage')
      const enc = await import('../lib/encryption')
      const myPubSnap = await getDoc(doc(db, 'users', currentUserId, 'private', 'encryptionPublicKey'))
      const myPublicKey = myPubSnap.data()?.publicKey
      const myPrivateKey = await keyStorage.getStoredPrivateKey(currentUserId)
      if (!myPublicKey || !myPrivateKey) {
        setMessageError('Your encryption keys are not ready.')
        setMessageSending(false)
        return
      }
      const recipientPub = (await getDoc(doc(db, 'users', userId, 'private', 'encryptionPublicKey'))).data()?.publicKey
      if (!recipientPub) {
        setMessageError('This user has not set up messaging yet.')
        setMessageSending(false)
        return
      }
      const participantIds = [currentUserId, userId]
      const convSnap = await getDocs(query(collection(db, 'conversations'), where('participantIds', 'array-contains', userId)))
      let convRef = null
      for (const d of convSnap.docs) {
        const ids = d.data().participantIds || []
        if (ids.length === 2 && ids.includes(currentUserId) && ids.includes(userId)) {
          convRef = d.ref
          break
        }
      }
      if (!convRef) {
        const newConv = await addDoc(collection(db, 'conversations'), {
          type: 'dm',
          participantIds,
          createdAt: new Date().toISOString(),
        })
        convRef = doc(db, 'conversations', newConv.id)
      }
      const encryptedPayloads = {}
      for (const rid of participantIds) {
        const pub = (await getDoc(doc(db, 'users', rid, 'private', 'encryptionPublicKey'))).data()?.publicKey
        if (pub) {
          const result = await enc.encryptForRecipient(text, pub, myPrivateKey, myPublicKey)
          encryptedPayloads[rid] = result
        }
      }
      const meSnap = await getDoc(doc(db, 'users', currentUserId))
      const myUsername = meSnap.exists() ? meSnap.data().username : 'User'
      await addDoc(collection(db, 'conversations', convRef.id, 'messages'), {
        senderId: currentUserId,
        senderUsername: myUsername,
        type: 'dm',
        encryptedPayloads,
        createdAt: new Date().toISOString(),
      })
      setMessageText('')
      setShowMessageModal(false)
    } catch (err) {
      setMessageError(err.message || 'Could not send message.')
    }
    setMessageSending(false)
  }

  async function handleFollow() {
    if (!currentUserId || !userId || followLoading) return
    setFollowLoading(true)
    try {
      await Promise.all([
        updateDoc(doc(db, 'users', userId), {
          friendIds: arrayUnion(currentUserId),
          followerIds: arrayUnion(currentUserId),
        }),
        updateDoc(doc(db, 'users', currentUserId), {
          friendIds: arrayUnion(userId),
        }),
      ])
      setProfile((p) => p ? { ...p, friendIds: [...(p.friendIds || []), currentUserId], followerIds: [...(p.followerIds || []), currentUserId] } : null)
      setFollowersCount((c) => c + 1)
    } catch (err) {
      console.error('Follow failed:', err)
    }
    setFollowLoading(false)
  }

  async function handleUnfollow() {
    if (!currentUserId || !userId || followLoading) return
    setFollowLoading(true)
    try {
      await Promise.all([
        updateDoc(doc(db, 'users', userId), {
          friendIds: arrayRemove(currentUserId),
          followerIds: arrayRemove(currentUserId),
        }),
        updateDoc(doc(db, 'users', currentUserId), {
          friendIds: arrayRemove(userId),
        }),
      ])
      setProfile((p) => p ? { ...p, friendIds: (p.friendIds || []).filter((id) => id !== currentUserId), followerIds: (p.followerIds || []).filter((id) => id !== currentUserId) } : null)
      setFollowersCount((c) => Math.max(0, c - 1))
    } catch (err) {
      console.error('Unfollow failed:', err)
    }
    setFollowLoading(false)
  }

  const cardStyle = {
    padding: 0,
    marginBottom: 20,
    overflow: 'hidden',
    ...cardGlass,
    borderRadius: 20,
    border: '1px solid rgba(201,162,39,0.25)',
  }
  const box = { padding: 24, marginBottom: 24, ...cardGlass, borderRadius: 20 }
  const iconBtn = { background: 'none', border: 'none', color: 'rgba(255,255,255,0.9)', cursor: 'pointer', padding: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }
  if (loading) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Loading…</div>
  if (!profile) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Profile not found.</div>

  const topBtnStyle = {
    padding: '8px 12px',
    background: goldLight,
    color: '#1a1428',
    border: `2px solid ${goldDark}`,
    borderRadius: 10,
    cursor: 'pointer',
    fontSize: 12,
    fontWeight: 500,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    minWidth: 0,
    flexShrink: 1,
  }

  return (
    <div style={{ width: '100%', maxWidth: 1100, margin: '0 auto', padding: '0 24px', paddingRight: 'calc(24px + max(12px, env(safe-area-inset-right)) + 16px)' }}>
      {/* Search bar - very top */}
      <div ref={searchRef} style={{ position: 'relative', marginBottom: 16 }}>
        <div style={{ ...cardGlass, borderRadius: 12, overflow: 'hidden' }}>
          <input
            type="text"
            className="ch-search-input"
            placeholder="Search directors, vendors, users…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setShowSearchDropdown(true)}
            style={{
              width: '100%',
              padding: '12px 16px',
              fontSize: 15,
              background: 'transparent',
              border: 'none',
              color: '#fff',
            }}
          />
        </div>
        {showSearchDropdown && (searchResults.length > 0 || searchDataLoading) && (
          <div
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              marginTop: 4,
              maxHeight: 320,
              overflowY: 'auto',
              ...cardGlass,
              borderRadius: 12,
              boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
              zIndex: 1000,
            }}
          >
            {searchDataLoading ? (
              <div style={{ padding: 16, color: 'rgba(255,255,255,0.7)', fontSize: 14 }}>Loading…</div>
            ) : (
              searchResults.map((r) => (
                <Link
                  key={`${r.type}-${r.id}`}
                  to={r.storePath ? r.storePath : r.path}
                  onClick={() => { setShowSearchDropdown(false); setSearchQuery(''); }}
                  style={{
                    display: 'block',
                    padding: '10px 16px',
                    color: '#fff',
                    textDecoration: 'none',
                    fontSize: 14,
                    borderBottom: '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <span>{r.label}</span>
                  {r.type === 'event' && r.directorName && (
                    <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12, marginLeft: 8 }}>• {r.directorName}</span>
                  )}
                  {r.type === 'director' && <span style={{ color: gold, fontSize: 11, marginLeft: 8 }}>Director</span>}
                  {r.type === 'vendor' && <span style={{ color: gold, fontSize: 11, marginLeft: 8 }}>Vendor</span>}
                  {r.type === 'director_vendor' && <span style={{ color: gold, fontSize: 11, marginLeft: 8 }}>Director · Vendor</span>}
                </Link>
              ))
            )}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: 32 }}>
      <input ref={avatarInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarUpload} />

      {/* Left: Avatar box - top left */}
      <div
        style={{
          flex: '0 0 220px',
          position: 'sticky',
          top: 'calc(60px + env(safe-area-inset-top) + 8px)',
          alignSelf: 'flex-start',
          zIndex: 99,
        }}
      >
        <div
          style={{
            padding: 24,
            marginBottom: 8,
            ...cardGlass,
            borderRadius: 20,
          }}
        >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
        <div style={{ position: 'relative', marginBottom: 16 }}>
          <div
            role={isOwner ? 'button' : undefined}
            onClick={isOwner ? () => avatarInputRef.current?.click() : undefined}
            style={{
              width: 120,
              height: 120,
              borderRadius: '50%',
              overflow: 'hidden',
              border: '3px solid rgba(201,162,39,0.4)',
              cursor: isOwner ? 'pointer' : 'default',
              position: 'relative',
              flexShrink: 0,
            }}
            title={isOwner ? 'Upload profile picture' : undefined}
          >
            {profile.photoUrl ? (
              <img src={profile.photoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            ) : (
              <div style={{ width: '100%', height: '100%', background: '#6b6b6b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, color: 'rgba(255,255,255,0.9)' }}>
                {(profile.username || '?')[0].toUpperCase()}
              </div>
            )}
            {isOwner && avatarUploading && (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                <span style={{ color: '#fff', fontSize: 13 }}>Uploading…</span>
              </div>
            )}
          </div>
          {avatarError && <p style={{ margin: '8px 0 0', fontSize: 13, color: '#ff9c9c', textAlign: 'center' }}>{avatarError}</p>}
        </div>
        <h1 style={{ margin: '0 0 8px 0', fontSize: 24, color: '#fff' }}>{`@${profile.username}`}</h1>
        {profile.role === 'vendor' && (
          <span style={{ display: 'inline-block', marginBottom: 8, padding: '4px 10px', background: 'rgba(201,162,39,0.3)', color: gold, borderRadius: 8, fontSize: 12, fontWeight: 600 }}>Vendor</span>
        )}
        {([(isOwner ? privateData : null)?.firstName, (isOwner ? privateData : null)?.lastName].filter(Boolean).join(' ') || [profile?.firstName, profile?.lastName].filter(Boolean).join(' ')) && (
          <p style={{ margin: 0, fontSize: 16, color: 'rgba(255,255,255,0.9)' }}>
            {[(isOwner ? privateData : null)?.firstName, (isOwner ? privateData : null)?.lastName].filter(Boolean).join(' ') || [profile?.firstName, profile?.lastName].filter(Boolean).join(' ')}
          </p>
        )}
        {profile.role === 'vendor' && (profile.businessLegalName || profile.businessType) && (
          <div style={{ marginTop: 8, padding: '12px 0', borderTop: '1px solid rgba(255,255,255,0.15)' }}>
            <p style={{ margin: '0 0 4px', fontSize: 14, fontWeight: 600, color: gold }}>{profile.businessLegalName || 'Business'}</p>
            {profile.businessType && <p style={{ margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>{getBusinessTypeLabel(profile.businessType)}</p>}
            {profile.businessAddress && <p style={{ margin: '4px 0 0', fontSize: 12, color: 'rgba(255,255,255,0.7)', lineHeight: 1.4 }}>{profile.businessAddress}</p>}
          </div>
        )}

        {/* Stats box: Total Votes Cast, Followers */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            marginTop: 16,
            padding: '12px 16px',
            background: 'rgba(255,255,255,0.08)',
            borderRadius: 14,
            border: '1px solid rgba(255,255,255,0.15)',
          }}
        >
          <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.95)' }}>
            Total Votes Cast:{' '}
            <strong style={{ color: '#fff' }}>{voteCount.toLocaleString()}</strong>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="#e91e8c" style={{ marginLeft: 4, verticalAlign: 'middle' }}>
              <path d="M12 2l2.4 7.4h7.6l-6 4.6 2.3 7-6-4.6-6 4.6 2.3-7-6-4.6h7.6z" />
            </svg>
          </span>
          <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.95)' }}>
            Followers:{' '}
            <strong style={{ color: '#fff' }}>{followersCount.toLocaleString()}</strong>
          </span>
        </div>

        {/* Create a Post button - under Total Votes Cast, only for owner on Posts tab */}
        {isOwner && activeTab === 'posts' && (
          <button
            type="button"
            onClick={() => setShowCreatePost((s) => !s)}
            style={{ width: '100%', marginTop: 12, ...topBtnStyle }}
          >
            Create a Post
          </button>
        )}

        {/* Message Me button - for visitors to message the profile owner */}
        {!isOwner && activeTab === 'posts' && (
          <button
            type="button"
            onClick={() => setShowMessageModal(true)}
            style={{
              width: '100%',
              marginTop: 12,
              padding: '8px 12px',
              background: '#e91e8c',
              color: '#fff',
              border: '2px solid #c2185b',
              borderRadius: 10,
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 500,
            }}
          >
            Message Me
          </button>
        )}

        {/* Follow button - link as friends so both can see each other's posts */}
        {!isOwner && activeTab === 'posts' && (
          <button
            type="button"
            onClick={(profile?.friendIds || []).includes(currentUserId) ? handleUnfollow : handleFollow}
            disabled={followLoading}
            style={{
              width: '100%',
              marginTop: 8,
              padding: '8px 12px',
              background: (profile?.friendIds || []).includes(currentUserId) ? 'rgba(255,255,255,0.2)' : goldLight,
              color: (profile?.friendIds || []).includes(currentUserId) ? 'rgba(255,255,255,0.9)' : '#1a1428',
              border: `2px solid ${(profile?.friendIds || []).includes(currentUserId) ? 'rgba(255,255,255,0.4)' : goldDark}`,
              borderRadius: 10,
              cursor: followLoading ? 'wait' : 'pointer',
              fontSize: 12,
              fontWeight: 500,
            }}
          >
            {followLoading ? '…' : (profile?.friendIds || []).includes(currentUserId) ? 'Unfollow' : 'Follow'}
          </button>
        )}

        {/* Visit Store button - for vendors when viewing their profile */}
        {!isOwner && profile?.role === 'vendor' && (
          <button
            type="button"
            onClick={() => navigate(`/user/store/${userId}`)}
            style={{ width: '100%', marginTop: 8, ...topBtnStyle }}
          >
            Visit Store
          </button>
        )}

        {/* Tab / action buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16, width: '100%' }}>
          <button type="button" onClick={() => navigate('/user/messages')} style={topBtnStyle}>
            Open Messaging
          </button>
          <button onClick={() => navigate(isOwner ? '/user' : `/user/profile/${currentUserId}`)} style={topBtnStyle}>
            {isOwner ? 'Home' : '← Back'}
          </button>
          {isOwner && (
            <button type="button" onClick={() => avatarInputRef.current?.click()} disabled={avatarUploading} style={topBtnStyle}>
              {avatarUploading ? '…' : profile.photoUrl ? 'Change photo' : 'Add photo'}
            </button>
          )}
          <button type="button" onClick={() => navigate(`/user/profile/${userId}/gallery`)} style={topBtnStyle}>
            Gallery
          </button>
          <button type="button" onClick={() => setActiveTab('posts')} style={topBtnStyle}>
            Posts
          </button>
          <button type="button" onClick={() => setActiveTab('voted')} style={topBtnStyle}>
            Voted
          </button>
          <button type="button" onClick={() => setActiveTab('marketplace')} style={topBtnStyle}>
            Marketplace
          </button>
          {!isOwner && (
            <ReportButton itemType="profile" itemId={userId} itemLabel={`@${profile.username}`} />
          )}
        </div>
        </div>
      </div>
      </div>

      {/* Center: Feed with wide margins */}
      <div style={{ flex: 1, minWidth: 0, padding: '0 72px 24px', maxWidth: 560, margin: '0 auto' }}>
      {activeTab === 'posts' && (
      <>
      {/* Create Post - only shown when Create a Post button is pressed */}
      {isOwner && showCreatePost && (
        <div style={{ ...cardStyle, padding: 20, marginBottom: 24 }}>
          <h3 style={{ margin: '0 0 16px 0', color: gold, fontFamily: fontSerif, fontSize: 18 }}>Create a Post</h3>
          <form onSubmit={handleCreatePost}>
            <textarea className="ch-post-textarea" value={postText} onChange={(e) => setPostText(e.target.value)} placeholder="What's on your mind?" rows={3}
              style={{ width: '100%', boxSizing: 'border-box', padding: 12, borderRadius: 12, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.08)', color: '#fff', fontSize: 15, resize: 'vertical', minHeight: 80 }} />
            <div style={{ marginTop: 12, marginBottom: 12 }}>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)', marginRight: 10 }}>Visible to:</span>
              <select className="ch-visibility-select" value={postVisibility} onChange={(e) => setPostVisibility(e.target.value)}
                style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.1)', color: '#fff', fontSize: 14, cursor: 'pointer' }}>
                <option value="public">Public</option>
                <option value="friendsOnly">Friends Only</option>
                <option value="onlyMe">Only Me</option>
              </select>
            </div>
            <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <input ref={fileInputRef} type="file" accept={ACCEPT_MEDIA} multiple onChange={handleMediaChange} style={{ display: 'none' }} />
              <button type="button" onClick={() => fileInputRef.current?.click()} style={{ padding: '8px 14px', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 8, color: '#fff', cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></svg>
                Photo/Video
              </button>
              <div ref={tagSearchRef} style={{ position: 'relative' }}>
                <button type="button" onClick={() => setShowTagSearch((s) => !s)} style={{ padding: '8px 14px', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 8, color: '#fff', cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                  Tag
                </button>
                {showTagSearch && (
                  <div style={{ position: 'absolute', top: '100%', left: 0, marginTop: 4, minWidth: 220, maxHeight: 200, overflowY: 'auto', background: 'rgba(30,20,50,0.98)', border: '1px solid rgba(201,162,39,0.3)', borderRadius: 12, boxShadow: '0 4px 20px rgba(0,0,0,0.4)', zIndex: 100 }}>
                    <input type="text" value={tagSearchQuery} onChange={(e) => setTagSearchQuery(e.target.value)} placeholder="Search users..."
                      style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', border: 'none', borderBottom: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#fff', fontSize: 14 }} />
                    {filteredUsers.map((u) => (
                      <button key={u.id} type="button" onClick={() => addTag(u)} style={{ width: '100%', padding: '10px 12px', border: 'none', background: 'none', color: '#fff', cursor: 'pointer', textAlign: 'left', fontSize: 14 }}>@{u.username}</button>
                    ))}
                    {filteredUsers.length === 0 && <div style={{ padding: 12, color: 'rgba(255,255,255,0.6)', fontSize: 13 }}>{tagSearchQuery ? 'No users found' : 'Start typing to search'}</div>}
                  </div>
                )}
              </div>
            </div>
            {taggedUsers.length > 0 && (
              <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {taggedUsers.map((t) => (
                  <span key={t.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 10px', background: 'rgba(201,162,39,0.25)', borderRadius: 999, fontSize: 13, color: gold }}>
                    @{t.username}
                    <button type="button" onClick={() => removeTag(t.id)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 8, margin: -8, minWidth: 44, minHeight: 44, fontSize: 16, lineHeight: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }} aria-label={`Remove @${t.username}`}>×</button>
                  </span>
                ))}
              </div>
            )}
            {mediaFiles.length > 0 && (
              <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {mediaFiles.map((file, i) => (
                  <div key={i} style={{ position: 'relative' }}>
                    {file.type.startsWith('video/') ? (
                      <video src={URL.createObjectURL(file)} style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8 }} muted />
                    ) : (
                      <img src={URL.createObjectURL(file)} alt="" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8 }} />
                    )}
                    <button type="button" onClick={() => removeMedia(i)} style={{ position: 'absolute', top: -8, right: -8, width: 44, height: 44, minWidth: 44, minHeight: 44, borderRadius: '50%', background: 'rgba(200,0,0,0.9)', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 18, lineHeight: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-label="Remove media">×</button>
                  </div>
                ))}
              </div>
            )}
            {createError && <p style={{ margin: '12px 0 0', color: '#ff9c9c', fontSize: 13 }}>{createError}</p>}
            <button type="submit" disabled={posting} style={{ marginTop: 16, padding: '10px 24px', background: gold, color: '#1a1428', border: 'none', borderRadius: 10, fontWeight: 600, cursor: posting ? 'not-allowed' : 'pointer', opacity: posting ? 0.7 : 1 }}>{posting ? 'Posting…' : 'Post'}</button>
          </form>
        </div>
      )}

      {/* Feed - posts by the profile user (shown for own profile and visitors) */}
      {postsLoading ? (
        <div style={{ padding: 24, textAlign: 'center', color: 'rgba(255,255,255,0.8)' }}>Loading posts…</div>
      ) : posts.length === 0 ? (
        <div style={{ ...cardStyle, padding: 24 }}>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.9)' }}>
            {isOwner ? 'No posts yet. Create one above or check back later for updates from the community.' : 'No posts yet.'}
          </p>
        </div>
      ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {posts.map((post) => (
              <div key={`${post.isUserPost ? 'u' : 'e'}-${post.authorId || post.eventId}-${post.id}`} style={cardStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 16px 12px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', border: `2px solid ${gold}`, overflow: 'hidden', flexShrink: 0, background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {post.authorPhotoUrl ? <img src={post.authorPhotoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'rgba(255,255,255,0.7)' }}><circle cx="12" cy="8" r="3" /><path d="M5 20c0-4 3-6 7-6s7 2 7 6" /></svg>
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Link to={`/user/profile/${post.authorId || post.directorId}`} style={{ fontFamily: fontSerif, fontSize: 17, fontWeight: 600, color: gold, textDecoration: 'none' }}>@{post.authorUsername || 'Director'}</Link>
                  </div>
                  {isOwner && (
                    <div ref={postMenuRef} style={{ position: 'relative' }}>
                      <button
                        type="button"
                        style={iconBtn}
                        aria-label="More options"
                        onClick={() => setPostMenuOpen(postMenuOpen === post.id ? null : post.id)}
                        disabled={deletingPostId === post.id}
                      >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="6" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="12" cy="18" r="1.5" /></svg>
                      </button>
                      {postMenuOpen === post.id && (
                        <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: 4, minWidth: 120, background: 'rgba(30,20,50,0.98)', border: '1px solid rgba(201,162,39,0.3)', borderRadius: 12, boxShadow: '0 4px 20px rgba(0,0,0,0.4)', zIndex: 200, overflow: 'hidden' }}>
                          {!post.isShared && post.postType !== 'store_item' && <button type="button" onClick={() => handleStartEdit(post)} style={{ width: '100%', padding: '12px 16px', border: 'none', background: 'none', color: '#fff', cursor: 'pointer', textAlign: 'left', fontSize: 14 }}>Edit</button>}
                          <button type="button" onClick={() => handleDeletePost(post)} disabled={deletingPostId === post.id} style={{ width: '100%', padding: '12px 16px', border: 'none', background: 'none', color: '#ff9c9c', cursor: deletingPostId === post.id ? 'wait' : 'pointer', textAlign: 'left', fontSize: 14 }}>{deletingPostId === post.id ? 'Deleting…' : 'Delete'}</button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div style={{ padding: '12px 16px 0' }}>
                  {editingPostId === post.id ? (
                    <div>
                      <textarea value={editText} onChange={(e) => setEditText(e.target.value)} rows={4} style={{ width: '100%', boxSizing: 'border-box', padding: 12, borderRadius: 12, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.08)', color: '#fff', fontSize: 15, resize: 'vertical' }} />
                      {editError && <p style={{ margin: '8px 0 0', color: '#ff9c9c', fontSize: 13 }}>{editError}</p>}
                      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                        <button type="button" onClick={() => handleSaveEdit(post)} style={{ padding: '8px 16px', background: gold, color: '#1a1428', border: 'none', borderRadius: 8, fontWeight: 600, cursor: 'pointer' }}>Save</button>
                        <button type="button" onClick={handleCancelEdit} style={{ padding: '8px 16px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 8, cursor: 'pointer' }}>Cancel</button>
                      </div>
                    </div>
                  ) : post.isShared && post.sharedFrom ? (
                    (() => {
                      const orig = post.sharedFrom
                      const origMedia = orig.mediaUrls?.length ? orig.mediaUrls : orig.photoUrl ? [orig.photoUrl] : []
                      const origText = orig.text ?? post.text
                      const origTypes = orig.mediaTypes ?? post.mediaTypes
                      return (
                        <>
                          {post.shareComment && (
                            <p style={{ margin: '0 0 12px', fontSize: 16, lineHeight: 1.5, color: 'rgba(255,255,255,0.98)', whiteSpace: 'pre-wrap', paddingLeft: 4, borderLeft: `3px solid ${gold}` }}>{post.shareComment}</p>
                          )}
                          <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 14, padding: 14, border: '1px solid rgba(255,255,255,0.12)' }}>
                            <p style={{ margin: '0 0 10px', fontSize: 12, color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>
                              Shared from <Link to={`/user/profile/${orig.authorId}`} style={{ color: gold, textDecoration: 'none', fontWeight: 600 }}>@{orig.authorUsername}</Link>
                            </p>
                            {origMedia.length > 0 ? (
                              origMedia.map((url, idx) => {
                                const isVideo = (origTypes?.[idx] === 'video') || url?.match(/\.(mp4|webm|mov)(\?|$)/i)
                                return url ? (
                                  <div key={idx} style={{ marginBottom: 8 }}>
                                    {isVideo ? <video src={url} controls style={{ width: '100%', maxHeight: 280, objectFit: 'contain', borderRadius: 10, display: 'block' }} /> : <img src={url} alt="" style={{ width: '100%', maxHeight: 280, objectFit: 'contain', borderRadius: 10, display: 'block' }} />}
                                  </div>
                                ) : null
                              })
                            ) : null}
                            {origText && <p style={{ margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.5, color: 'rgba(255,255,255,0.85)', fontSize: 15 }}>{origText}</p>}
                            {!origText && origMedia.length === 0 && <p style={{ margin: 0, color: 'rgba(255,255,255,0.5)', fontSize: 14 }}>Shared post</p>}
                            {orig.storeUserId && (
                              <Link to={`/user/store/${orig.storeUserId}`} style={{ display: 'inline-block', marginTop: 10, padding: '6px 12px', background: 'rgba(201,162,39,0.25)', color: gold, borderRadius: 8, fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>View store →</Link>
                            )}
                          </div>
                        </>
                      )
                    })()
                  ) : post.postType === 'store_item' ? (
                    <Link to={`/user/store/${post.authorId}`} style={{ textDecoration: 'none', display: 'block' }}>
                      <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 14, padding: 14, border: '1px solid rgba(201,162,39,0.25)', display: 'flex', gap: 16, alignItems: 'center' }}>
                        {post.photoUrl && <img src={post.photoUrl} alt="" style={{ width: 100, height: 100, objectFit: 'cover', borderRadius: 10, flexShrink: 0 }} />}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.5, color: 'rgba(255,255,255,0.95)', fontSize: 15 }}>{post.text}</p>
                          <span style={{ display: 'inline-block', marginTop: 8, padding: '6px 12px', background: 'rgba(201,162,39,0.25)', color: gold, borderRadius: 8, fontSize: 14, fontWeight: 600 }}>View in store →</span>
                        </div>
                      </div>
                    </Link>
                  ) : (post.photoUrl || (post.mediaUrls && post.mediaUrls.length) || post.text) ? (
                    <>
                      {(post.mediaUrls && post.mediaUrls.length > 0 ? post.mediaUrls : post.photoUrl ? [post.photoUrl] : []).map((url, idx) => {
                        const isVideo = (post.mediaTypes && post.mediaTypes[idx] === 'video') || url.match(/\.(mp4|webm|mov)(\?|$)/i)
                        return (
                          <div key={idx} style={{ marginBottom: idx === 0 && post.text ? 12 : 8 }}>
                            {isVideo ? <video src={url} controls style={{ width: '100%', maxHeight: 400, objectFit: 'contain', borderRadius: 12, display: 'block' }} /> : <img src={url} alt="" style={{ width: '100%', maxHeight: 400, objectFit: 'contain', borderRadius: 12, display: 'block' }} />}
                          </div>
                        )
                      })}
                      {post.text && <p style={{ margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.5, color: 'rgba(255,255,255,0.95)' }}>{post.text}</p>}
                    </>
                  ) : (
                    <div style={{ minHeight: 120, borderRadius: 12, background: 'rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.4)', fontSize: 14 }}>No content</div>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 20, padding: '16px 16px 12px', borderTop: '1px solid rgba(255,255,255,0.08)', marginTop: 12 }}>
                  <button
                    type="button"
                    style={iconBtn}
                    aria-label="Like"
                    onClick={() => currentUserId && handleLikeClick(post)}
                    title={(likesByPost[`${post.isUserPost ? 'u' : 'e'}-${post.authorId || post.eventId}-${post.id}`]?.likedByMe ? 'Unlike' : 'Like')}
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill={(likesByPost[`${post.isUserPost ? 'u' : 'e'}-${post.authorId || post.eventId}-${post.id}`]?.likedByMe ? 'currentColor' : 'none')} stroke="currentColor" strokeWidth="2" style={{ color: (likesByPost[`${post.isUserPost ? 'u' : 'e'}-${post.authorId || post.eventId}-${post.id}`]?.likedByMe ? '#e91e8c' : gold) }}>
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                    </svg>
                    {(likesByPost[`${post.isUserPost ? 'u' : 'e'}-${post.authorId || post.eventId}-${post.id}`]?.count || 0) > 0 && (
                      <span style={{ marginLeft: 4, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>{likesByPost[`${post.isUserPost ? 'u' : 'e'}-${post.authorId || post.eventId}-${post.id}`].count}</span>
                    )}
                  </button>
                  <button
                    type="button"
                    style={iconBtn}
                    aria-label="Comment"
                    onClick={() => {
                      const key = `${post.isUserPost ? 'u' : 'e'}-${post.authorId || post.eventId}-${post.id}`
                      const next = expandedCommentsPostId === post.id ? null : post.id
                      setExpandedCommentsPostId(next)
                      if (next && expandedCommentsPostId && next !== expandedCommentsPostId) setCommentText('')
                      if (next && !commentsByPost[key]) loadComments(post)
                    }}
                    title="Comment"
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: '#e91e8c' }}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
                    {(commentsByPost[`${post.isUserPost ? 'u' : 'e'}-${post.authorId || post.eventId}-${post.id}`]?.length || 0) > 0 && (
                      <span style={{ marginLeft: 4, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>{commentsByPost[`${post.isUserPost ? 'u' : 'e'}-${post.authorId || post.eventId}-${post.id}`].length}</span>
                    )}
                  </button>
                  {currentUserId && (
                    <button
                      type="button"
                      style={iconBtn}
                      aria-label="Share"
                      onClick={() => openShareModal(post)}
                      disabled={shareModalPost && postKey(shareModalPost) === postKey(post) && !!sharingPostId}
                      title="Share"
                    >
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: gold }}><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" /></svg>
                    </button>
                  )}
                  {post.eventId && (
                    <button type="button" style={iconBtn} aria-label="View event" onClick={() => navigate(`/user/event/${post.eventId}`)} title="View event"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg></button>
                  )}
                </div>
                {expandedCommentsPostId === post.id && (
                  <div style={{ padding: '0 16px 16px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                    <div style={{ marginTop: 12, marginBottom: 12 }}>
                      {currentUserId ? (
                        <form onSubmit={(e) => handleCommentSubmit(post, e)} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                          <input
                            type="text"
                            value={expandedCommentsPostId === post.id ? commentText : ''}
                            onChange={(e) => setCommentText(e.target.value)}
                            placeholder="Write a comment..."
                            style={{ flex: 1, padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.08)', color: '#fff', fontSize: 14 }}
                          />
                          <button type="submit" disabled={submittingCommentPostId === post.id || !commentText.trim()} style={{ padding: '10px 16px', background: '#e91e8c', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 600, cursor: submittingCommentPostId === post.id ? 'wait' : 'pointer', opacity: (!commentText.trim() || submittingCommentPostId === post.id) ? 0.6 : 1 }}>
                            {submittingCommentPostId === post.id ? '…' : 'Post'}
                          </button>
                        </form>
                      ) : (
                        <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.6)' }}>Sign in to comment.</p>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {(commentsByPost[`${post.isUserPost ? 'u' : 'e'}-${post.authorId || post.eventId}-${post.id}`] || []).map((c) => (
                        <div key={c.id} style={{ padding: '10px 12px', background: 'rgba(255,255,255,0.06)', borderRadius: 12 }}>
                          <Link to={`/user/profile/${c.userId}`} style={{ fontWeight: 600, color: gold, textDecoration: 'none', fontSize: 13 }}>@{c.username}</Link>
                          <p style={{ margin: '4px 0 0', fontSize: 14, color: 'rgba(255,255,255,0.95)', whiteSpace: 'pre-wrap' }}>{c.text}</p>
                          {c.createdAt && <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>{new Date(c.createdAt).toLocaleString()}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div style={{ padding: '0 16px 16px', fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>
                  {post.eventId ? (
                    <button type="button" onClick={() => navigate(`/user/event/${post.eventId}`)} style={{ background: 'none', border: 'none', color: gold, cursor: 'pointer', padding: 0, fontFamily: 'inherit', fontWeight: 600, textDecoration: 'underline' }}>View event</button>
                  ) : (
                    <button type="button" onClick={() => navigate(`/user/profile/${post.authorId}`)} style={{ background: 'none', border: 'none', color: gold, cursor: 'pointer', padding: 0, fontFamily: 'inherit', fontWeight: 600, textDecoration: 'underline' }}>View profile</button>
                  )}
                  {post.taggedUsernames && post.taggedUsernames.length > 0 && (
                    <span style={{ marginLeft: 8, color: 'rgba(255,255,255,0.8)' }}>
                      Tagged {post.taggedUsernames.map((username, i) => {
                        const uid = post.taggedUserIds?.[i]
                        return uid ? <Link key={uid} to={`/user/profile/${uid}`} style={{ color: gold, textDecoration: 'none', marginRight: 4 }}>@{username}</Link> : <span key={i} style={{ marginRight: 4 }}>@{username}</span>
                      })}
                    </span>
                  )}
                  {post.createdAt && <span style={{ marginLeft: 8, color: 'rgba(255,255,255,0.6)' }}>· {new Date(post.createdAt).toLocaleString()}</span>}
                </div>
              </div>
            ))}
          </div>
        )
      }

      {/* Profile details (scoring, etc.) - shown on Posts tab */}
      </>

      )}

      {activeTab === 'voted' && (
        <VotedPageantsTab userId={userId} navigate={navigate} cardStyle={cardStyle} />
      )}

      {activeTab === 'marketplace' && (
        <MarketplaceActivityTab userId={userId} isOwner={isOwner} navigate={navigate} cardStyle={cardStyle} />
      )}

      {/* Profile details (scoring, etc.) - always visible at bottom */}
      <div style={box}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {isOwner && (privateData?.address || privateData?.phoneNumber || privateData?.dateOfBirth) && (
            <>
              {privateData?.address && <p style={{ margin: 0, fontSize: 15 }}><strong>Address:</strong> {privateData.address}</p>}
              {privateData?.phoneNumber && <p style={{ margin: 0, fontSize: 15 }}><strong>Phone:</strong> {privateData.phoneNumber}</p>}
              {privateData?.dateOfBirth && <p style={{ margin: 0, fontSize: 15 }}><strong>Date of birth:</strong> {privateData.dateOfBirth}</p>}
            </>
          )}
          <p style={{ margin: 0, fontSize: 15 }}><strong>Total votes cast:</strong> {voteCount.toLocaleString()} across all events</p>
        </div>
      </div>

      {/* Share modal - add your own text to share */}
      {shareModalPost && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            background: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
          }}
          onClick={() => !sharingPostId && setShareModalPost(null)}
        >
          <div
            style={{
              ...cardGlass,
              borderRadius: 20,
              border: '1px solid rgba(201,162,39,0.35)',
              padding: 24,
              maxWidth: 420,
              width: '100%',
              maxHeight: '85vh',
              overflowY: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 16px', fontSize: 18, color: '#fff' }}>Share post</h3>
            <p style={{ margin: '0 0 12px', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>Add your own text above the shared post (optional)</p>
            <textarea
              value={shareCommentText}
              onChange={(e) => setShareCommentText(e.target.value)}
              placeholder="Add your thoughts..."
              rows={3}
              style={{ width: '100%', boxSizing: 'border-box', padding: 12, borderRadius: 12, border: '1px solid rgba(255,255,255,0.25)', background: 'rgba(255,255,255,0.08)', color: '#fff', fontSize: 15, resize: 'vertical', marginBottom: 16 }}
            />
            <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 12, padding: 12, marginBottom: 20, border: '1px solid rgba(255,255,255,0.12)' }}>
              <p style={{ margin: '0 0 8px', fontSize: 12, color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>Original post from @{shareModalPost.authorUsername || 'Director'}</p>
              {(shareModalPost.mediaUrls?.length ? shareModalPost.mediaUrls : shareModalPost.photoUrl ? [shareModalPost.photoUrl] : []).map((url, idx) => (
                <img key={idx} src={url} alt="" style={{ width: '100%', maxHeight: 120, objectFit: 'contain', borderRadius: 8, marginBottom: 8, display: 'block' }} />
              ))}
              {shareModalPost.text && <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.9)', whiteSpace: 'pre-wrap' }}>{shareModalPost.text}</p>}
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button
                type="button"
                onClick={() => handleShare(shareModalPost, shareCommentText)}
                disabled={sharingPostId === postKey(shareModalPost)}
                style={{ padding: '10px 24px', background: gold, color: '#1a1428', border: 'none', borderRadius: 10, fontWeight: 600, cursor: sharingPostId === postKey(shareModalPost) ? 'not-allowed' : 'pointer', opacity: sharingPostId === postKey(shareModalPost) ? 0.7 : 1 }}
              >
                {sharingPostId === postKey(shareModalPost) ? 'Sharing…' : 'Share'}
              </button>
              <button
                type="button"
                onClick={() => !sharingPostId && setShareModalPost(null)}
                style={{ padding: '10px 24px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 10, cursor: 'pointer' }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Message Me modal - private message to profile owner */}
      {showMessageModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            background: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
          }}
          onClick={() => !messageSending && setShowMessageModal(false)}
        >
          <div
            style={{
              ...cardGlass,
              borderRadius: 20,
              border: '1px solid rgba(233,30,140,0.4)',
              padding: 24,
              maxWidth: 420,
              width: '100%',
              maxHeight: '85vh',
              overflowY: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 16px', fontSize: 18, color: '#fff' }}>Message @{profile?.username}</h3>
            <p style={{ margin: '0 0 12px', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>Send a private message. Messages are end-to-end encrypted.</p>
            <form onSubmit={handleSendMessage}>
              <textarea
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Write your message..."
                rows={4}
                style={{ width: '100%', boxSizing: 'border-box', padding: 12, borderRadius: 12, border: '1px solid rgba(255,255,255,0.25)', background: 'rgba(255,255,255,0.08)', color: '#fff', fontSize: 15, resize: 'vertical', marginBottom: 16 }}
              />
              {messageError && <p style={{ margin: '0 0 12px', color: '#ff9c9c', fontSize: 13 }}>{messageError}</p>}
              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  type="submit"
                  disabled={messageSending || !messageText.trim()}
                  style={{ padding: '10px 24px', background: '#e91e8c', color: '#fff', border: '2px solid #c2185b', borderRadius: 10, fontWeight: 600, cursor: messageSending || !messageText.trim() ? 'not-allowed' : 'pointer', opacity: (messageSending || !messageText.trim()) ? 0.7 : 1 }}
                >
                  {messageSending ? 'Sending…' : 'Send'}
                </button>
                <button
                  type="button"
                  onClick={() => !messageSending && setShowMessageModal(false)}
                  style={{ padding: '10px 24px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 10, cursor: 'pointer' }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
      </div>
    </div>
  )
}
