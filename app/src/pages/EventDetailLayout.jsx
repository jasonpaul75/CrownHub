import { useState, useEffect } from 'react'
import { useParams, useNavigate, useLocation, NavLink, Outlet } from 'react-router-dom'
import {
  doc, getDoc, collection, addDoc, getDocs, deleteDoc, updateDoc, setDoc,
  arrayUnion, arrayRemove,
} from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { auth, db, storage, functions, httpsCallable } from '../firebase'
import { useDirectorContext } from '../DirectorContext'
import { DirectorUpgradePrompt } from './DirectorPaywall'
import { getCriteriaList } from '../criteriaUtils'
import { getErrorMessage } from '../errorMessages'
import { logDirectorAction } from '../lib/auditLog'
import { deleteContestantRelatedData } from '../lib/contestantCleanup'
import { normalizeContestantAreaIds } from '../lib/contestantAreaIds'
import { EventDetailContext } from '../EventDetailContext'
import { useToast } from '../context/ToastContext'
import { useUnsavedChanges } from '../hooks/useUnsavedChanges'
import UnsavedChangesPrompt from '../components/UnsavedChangesPrompt'
import { cardGlass } from '../theme'

const MAX_CRITERIA_PER_AREA = 5

const SUBCOLLECTIONS = ['contestants', 'judges', 'areas', 'areaResults', 'divisions', 'supremeDivisions', 'deductions', 'posts', 'products', 'services', 'orders', 'scores', 'userScores', 'userVotes', 'ticketedPortions', 'tickets', '_meta']

const EVENT_TABS = [
  { path: '', label: 'Home' },
  { path: 'management', label: 'Management' },
  { path: 'judging', label: 'Judging' },
  { path: 'store', label: 'Store' },
  { path: 'scores', label: 'Results' },
  { path: 'social', label: 'Social' },
  { path: 'messages', label: 'Messages' },
  { path: 'schedule', label: 'Schedule' },
]

function EventSubNav({ eventId }) {
  const location = useLocation()
  const base = `/director/event/${eventId}`
  const currentPath = location.pathname.replace(base, '').replace(/^\//, '').split('/')[0] || ''
  return (
    <nav
      role="navigation"
      aria-label="Event sections"
      style={{
        display: 'flex',
        gap: 8,
        overflowX: 'auto',
        padding: '12px 0 16px',
        marginBottom: 8,
        WebkitOverflowScrolling: 'touch',
        scrollbarWidth: 'thin',
      }}
    >
      {EVENT_TABS.map(({ path, label }) => {
        const to = path ? `${base}/${path}` : base
        const isActive = path ? currentPath === path : !currentPath
        return (
          <NavLink
            key={path || 'home'}
            to={to}
            end={!path}
            style={{
              flexShrink: 0,
              padding: '8px 14px',
              fontSize: 14,
              fontWeight: isActive ? 600 : 500,
              color: isActive ? '#1a1428' : 'rgba(255,255,255,0.9)',
              background: isActive ? 'var(--ch-gold-light)' : 'rgba(255,255,255,0.15)',
              border: `1px solid ${isActive ? 'var(--ch-gold-dark)' : 'rgba(255,255,255,0.3)'}`,
              borderRadius: 10,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            {label}
          </NavLink>
        )
      })}
    </nav>
  )
}

export default function EventDetailLayout() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const { hasEventAccess, userDoc } = useDirectorContext()
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [contestants, setContestants] = useState([])
  const [judges, setJudges] = useState([])
  const [areas, setAreas] = useState([])
  const [contestantForm, setContestantForm] = useState({ name: '', number: '', email: '', phone: '', photoFile: null, photoUrl: '' })
  const [judgeForm, setJudgeForm] = useState({ name: '', email: '', photoFile: null, photoUrl: '' })
  const [photoUrlEdit, setPhotoUrlEdit] = useState({}) // { contestantId: url } or { judgeId: url }
  const [uploadingId, setUploadingId] = useState(null)
  const [areaForm, setAreaForm] = useState('')
  const [criteriaForms, setCriteriaForms] = useState({})
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [areaResults, setAreaResults] = useState([])
  const [divisions, setDivisions] = useState([])
  const [divisionForm, setDivisionForm] = useState('')
  const [supremeDivisions, setSupremeDivisions] = useState([])
  const [deductions, setDeductions] = useState({}) // { contestantId_areaId: { deduction, comment } }
  const [deductionForm, setDeductionForm] = useState({}) // { contestantId_areaId: { deduction, comment } }
  const [addDeductionForm, setAddDeductionForm] = useState({ contestantId: '', areaId: '', deduction: '', comment: '' })
  const [stationLinkCopied, setStationLinkCopied] = useState(null) // judgeId when just copied
  const [stationLinkSmsSent, setStationLinkSmsSent] = useState(null) // judgeId when SMS just sent
  const [stationLinkError, setStationLinkError] = useState('')
  const [connectLoading, setConnectLoading] = useState(false)
  const [products, setProducts] = useState([])
  const [productForm, setProductForm] = useState({ name: '', price: '', description: '', imageUrl: '' })
  const [productEditing, setProductEditing] = useState(null) // { id, name, price, description, imageUrl }
  const [services, setServices] = useState([])
  const [serviceForm, setServiceForm] = useState({ name: '', price: '', description: '' })
  const [serviceEditing, setServiceEditing] = useState(null) // { id, name, price, description }
  const [signUpFeeInput, setSignUpFeeInput] = useState('')
  const [showFinishConfirm, setShowFinishConfirm] = useState(false)
  const [ticketedPortions, setTicketedPortions] = useState([])
  const [portionForm, setPortionForm] = useState({ name: '', price: '', dateTime: '', capacity: '' })
  const [parentDirty, setParentDirty] = useState(false)
  const [childDirty, setChildDirty] = useState(false)
  const isDirty = parentDirty || childDirty
  const setDirty = (v) => setChildDirty(!!v)
  const location = useLocation()

  const { showToast } = useToast()
  const { blocker } = useUnsavedChanges(isDirty)

  // Sync parent form dirty state; children use setDirty for their local state
  useEffect(() => {
    const hasContent =
      (contestantForm?.name || contestantForm?.number || contestantForm?.email || contestantForm?.phone || contestantForm?.photoUrl) ||
      (judgeForm?.name || judgeForm?.email || judgeForm?.photoUrl) ||
      areaForm ||
      Object.values(criteriaForms || {}).some(Boolean) ||
      divisionForm ||
      Object.keys(deductionForm || {}).length > 0 ||
      (addDeductionForm?.contestantId || addDeductionForm?.areaId || addDeductionForm?.deduction || addDeductionForm?.comment) ||
      (productForm?.name || productForm?.price || productForm?.description || productForm?.imageUrl) ||
      productEditing ||
      (serviceForm?.name || serviceForm?.price || serviceForm?.description) ||
      serviceEditing ||
      (portionForm?.name || portionForm?.price || portionForm?.dateTime || portionForm?.capacity) ||
      signUpFeeInput
    setParentDirty(!!hasContent)
  }, [contestantForm, judgeForm, areaForm, criteriaForms, divisionForm, deductionForm, addDeductionForm, productForm, productEditing, serviceForm, serviceEditing, portionForm, signUpFeeInput])

  // Reset child dirty when navigating between tabs
  useEffect(() => {
    setChildDirty(false)
  }, [location.pathname])

  function loadEvent() {
    if (!eventId) return
    getDoc(doc(db, 'events', eventId)).then((snap) => {
      if (snap.exists()) setEvent({ id: snap.id, ...snap.data() })
    })
  }

  function loadContestants() {
    if (!eventId) return
    getDocs(collection(db, 'events', eventId, 'contestants')).then((snap) => {
      setContestants(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    })
  }

  async function loadJudges() {
    if (!eventId) return
    const snap = await getDocs(collection(db, 'events', eventId, 'judges'))
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    const needsMigration = list.some((j) => j.number == null)
    if (needsMigration && list.length > 0) {
      const sorted = [...list].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
      for (let i = 0; i < sorted.length; i++) {
        if (sorted[i].number == null) {
          await updateDoc(doc(db, 'events', eventId, 'judges', sorted[i].id), { number: i + 1 })
        }
      }
      const after = await getDocs(collection(db, 'events', eventId, 'judges'))
      setJudges(after.docs.map((d) => ({ id: d.id, ...d.data() })))
    } else {
      setJudges(list)
    }
  }

  function loadAreas() {
    if (!eventId) return
    getDocs(collection(db, 'events', eventId, 'areas')).then((snap) => {
      setAreas(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    })
  }

  function loadAreaResults() {
    if (!eventId) return
    getDocs(collection(db, 'events', eventId, 'areaResults')).then((snap) => {
      setAreaResults(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    })
  }

  function loadDivisions() {
    if (!eventId) return
    getDocs(collection(db, 'events', eventId, 'divisions')).then((snap) => {
      setDivisions(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    })
  }

  function loadSupremeDivisions() {
    if (!eventId) return
    getDocs(collection(db, 'events', eventId, 'supremeDivisions')).then((snap) => {
      setSupremeDivisions(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    })
  }

  function loadDeductions() {
    if (!eventId) return
    getDocs(collection(db, 'events', eventId, 'deductions')).then((snap) => {
      const map = {}
      snap.docs.forEach((d) => {
        const data = d.data()
        const key = `${data.contestantId}_${data.areaId}`
        map[key] = { deduction: data.deduction ?? 0, comment: data.comment || '' }
      })
      setDeductions(map)
    })
  }

  function loadProducts() {
    if (!eventId) return
    getDocs(collection(db, 'events', eventId, 'products')).then((snap) => {
      setProducts(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    })
  }

  function loadServices() {
    if (!eventId) return
    getDocs(collection(db, 'events', eventId, 'services')).then((snap) => {
      setServices(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    })
  }

  function loadTicketedPortions() {
    if (!eventId) return
    getDocs(collection(db, 'events', eventId, 'ticketedPortions')).then((snap) => {
      setTicketedPortions(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    })
  }

  useEffect(() => {
    async function init() {
      loadEvent()
      loadContestants()
      await loadJudges()
      loadAreas()
      loadAreaResults()
      loadDivisions()
      loadSupremeDivisions()
      loadDeductions()
      loadProducts()
      loadServices()
      loadTicketedPortions()
      setLoading(false)
    }
    init()
    // Intentionally only when eventId changes — avoid re-fetch storms; loaders close over latest callbacks per render.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount/eventId only
  }, [eventId])

  // Keep judgeEmails on the event in sync with judge docs (lowercase for auth token + rules match)
  useEffect(() => {
    if (!eventId || !event || judges.length === 0) return
    const fromJudges = [...new Set(judges.map((j) => (j.email || '').trim().toLowerCase()).filter((e) => e.includes('@')))]
    const current = event.judgeEmails || []
    const same =
      fromJudges.length === current.length &&
      fromJudges.every((e) => current.includes(e)) &&
      current.every((e) => fromJudges.includes((e || '').toLowerCase()))
    if (fromJudges.length === 0 || same) return
    updateDoc(doc(db, 'events', eventId), { judgeEmails: fromJudges }).catch(() => {})
  }, [eventId, event, judges])

  async function addContestant(e) {
    e.preventDefault()
    setMessage('')
    setSaving(true)
    try {
      const registrationEnabled = !!event?.registrationEnabled
      if (registrationEnabled) {
        const emailTrim = (contestantForm.email || '').trim().toLowerCase()
        if (!emailTrim || !emailTrim.includes('@')) {
          setMessage('Email is required to send the QR code.')
          setSaving(false)
          return
        }
        let photoUrl = (contestantForm.photoUrl || '').trim() || null
        const addManual = httpsCallable(functions, 'addManualContestantWithRegistration')
        const { data } = await addManual({
          eventId,
          name: contestantForm.name.trim(),
          email: emailTrim,
          phone: (contestantForm.phone || '').trim() || null,
          number: (contestantForm.number || '').trim() || null,
          photoUrl,
          optionalAreaIds: [], // Director can extend form later for optional selection
        })
        if (contestantForm.photoFile && data?.contestantId) {
          try {
            const uploadedUrl = await uploadHeadshot('contestants', data.contestantId, contestantForm.photoFile)
            await updateDoc(doc(db, 'events', eventId, 'contestants', data.contestantId), { photoUrl: uploadedUrl })
          } catch (upErr) {
            showToast('Contestant added and email sent. Photo upload failed — use Photo URL to add later.')
          }
        }
        setContestantForm({ name: '', number: '', email: '', phone: '', photoFile: null, photoUrl: '' })
        loadContestants()
        await logDirectorAction(eventId, 'contestant_add', { name: contestantForm.name.trim(), email: emailTrim })
        showToast('Contestant added. QR code and invoice emailed.')
      } else {
        let photoUrl = (contestantForm.photoUrl || '').trim() || null
        const mandatoryAreaIds = areas.filter((a) => a.mandatory !== false).map((a) => a.id)
        const maxOrder = Math.max(-1, ...contestants.map((c) => c.order ?? 999))
        const docRef = await addDoc(collection(db, 'events', eventId, 'contestants'), {
          name: contestantForm.name.trim(),
          number: contestantForm.number.trim() || null,
          photoUrl,
          areaIds: mandatoryAreaIds,
          order: maxOrder + 1,
        })
        if (!photoUrl && contestantForm.photoFile) {
          try {
            const uploadedUrl = await uploadHeadshot('contestants', docRef.id, contestantForm.photoFile)
            await updateDoc(doc(db, 'events', eventId, 'contestants', docRef.id), { photoUrl: uploadedUrl })
          } catch (upErr) {
            setMessage('Photo upload requires a paid plan. Use "Photo URL" instead — paste a link to the image.')
          }
        }
        setContestantForm({ name: '', number: '', email: '', phone: '', photoFile: null, photoUrl: '' })
        loadContestants()
        await logDirectorAction(eventId, 'contestant_add', { name: contestantForm.name.trim() })
        showToast('Contestant added.')
      }
    } catch (err) {
      setMessage(err.message || 'Could not add contestant.')
    }
    setSaving(false)
  }

  async function uploadHeadshot(type, id, file) {
    const ext = file.name.split('.').pop() || 'jpg'
    const path = `events/${eventId}/${type}/${id}/headshot.${ext}`
    const storageRef = ref(storage, path)
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Upload timed out. Check Firebase Storage is enabled.')), 25000))
    await Promise.race([uploadBytes(storageRef, file), timeout])
    return getDownloadURL(storageRef)
  }

  function formatUploadError(err) {
    const msg = err?.message || 'Could not upload photo.'
    if (/storage|Storage|permission|bucket/i.test(msg)) {
      return `${msg} — Make sure Firebase Storage is enabled (Build → Storage → Get started). See FIREBASE_STORAGE_SETUP.txt.`
    }
    return msg
  }

  async function uploadStoreBackground(file) {
    setMessage('')
    setSaving(true)
    try {
      const ext = file.name.split('.').pop() || 'jpg'
      const path = `events/${eventId}/store/background.${ext}`
      const storageRef = ref(storage, path)
      const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Upload timed out.')), 25000))
      await Promise.race([uploadBytes(storageRef, file), timeout])
      const url = await getDownloadURL(storageRef)
      await updateDoc(doc(db, 'events', eventId), { storeBackgroundUrl: url })
      loadEvent()
      showToast('Store background uploaded.')
    } catch (err) {
      setMessage(formatUploadError(err))
    }
    setSaving(false)
  }

  async function removeStoreBackground() {
    setMessage('')
    try {
      await updateDoc(doc(db, 'events', eventId), { storeBackgroundUrl: null })
      loadEvent()
      showToast('Store background removed.')
    } catch (err) {
      setMessage(err.message || 'Could not remove.')
    }
  }

  async function uploadScheduleLogo(file) {
    setMessage('')
    setSaving(true)
    try {
      const ext = file.name.split('.').pop() || 'jpg'
      const path = `events/${eventId}/schedule/logo.${ext}`
      const storageRef = ref(storage, path)
      const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Upload timed out.')), 25000))
      await Promise.race([uploadBytes(storageRef, file), timeout])
      const url = await getDownloadURL(storageRef)
      await updateDoc(doc(db, 'events', eventId), { scheduleLogoUrl: url })
      loadEvent()
      showToast('Pageant logo uploaded.')
    } catch (err) {
      setMessage(formatUploadError(err))
    }
    setSaving(false)
  }

  async function removeScheduleLogo() {
    setMessage('')
    try {
      await updateDoc(doc(db, 'events', eventId), { scheduleLogoUrl: null })
      loadEvent()
      showToast('Pageant logo removed.')
    } catch (err) {
      setMessage(err.message || 'Could not remove.')
    }
  }

  async function removeContestant(id) {
    const item = contestants.find((c) => c.id === id)
    if (!item) return
    const { id: _docId, ...data } = item
    try {
      const cleaned = await deleteContestantRelatedData(db, eventId, id)
      await deleteDoc(doc(db, 'events', eventId, 'contestants', id))
      await logDirectorAction(eventId, 'contestant_remove', {
        contestantId: id,
        contestantName: item.name,
        scoresRemoved: cleaned.scores,
        deductionsRemoved: cleaned.deductions,
        areaResultsUpdated: cleaned.areaResults,
      })
      loadContestants()
      const extra =
        cleaned.scores > 0 || cleaned.deductions > 0
          ? ` Removed ${cleaned.scores} score record(s) and ${cleaned.deductions} deduction(s).`
          : ''
      showToast(`Contestant removed.${extra}`, {
        action: {
          label: 'Undo',
          onClick: () => {
            setDoc(doc(db, 'events', eventId, 'contestants', id), data).then(loadContestants).catch((e) => showToast(e.message || 'Could not restore.', 'error'))
          },
        },
      })
    } catch (err) {
      setMessage(err.message || 'Could not remove contestant.')
    }
  }

  async function addJudge(e) {
    e.preventDefault()
    setMessage('')
    const name = judgeForm.name.trim() || null
    if (!name) {
      setMessage('Enter a judge name.')
      return
    }
    const photoUrl = (judgeForm.photoUrl || '').trim() || null
    const nextNum = judges.filter((j) => !j._pending).length === 0 ? 1 : Math.max(...judges.filter((j) => !j._pending).map((j) => j.number || 0), 0) + 1
    const pendingId = `_pending_${Date.now()}`
    const photoFileToUpload = judgeForm.photoFile
    const pendingJudge = { id: pendingId, name, photoUrl, number: nextNum, _pending: true }
    setJudges((prev) => [...prev, pendingJudge])
    setJudgeForm({ name: '', photoFile: null, photoUrl: '' })
    setSaving(true)
    try {
      const docRef = await addDoc(collection(db, 'events', eventId, 'judges'), {
        name,
        photoUrl,
        number: nextNum,
      })
      if (!photoUrl && photoFileToUpload) {
        try {
          const uploadedUrl = await uploadHeadshot('judges', docRef.id, photoFileToUpload)
          await updateDoc(doc(db, 'events', eventId, 'judges', docRef.id), { photoUrl: uploadedUrl })
        } catch (upErr) {
          showToast('Photo upload requires a paid plan. Use "Photo URL" instead.')
        }
      }
      loadJudges()
    } catch (err) {
      setJudges((prev) => prev.filter((j) => j.id !== pendingId))
      setJudgeForm({ name, photoFile: photoFileToUpload, photoUrl: photoUrl || '' })
      setMessage(err.message || 'Could not add judge.')
    }
    setSaving(false)
  }

  async function saveContestantPhotoUrl(contestantId, url) {
    const trimmed = (url || '').trim()
    if (!trimmed) return
    setMessage('')
    try {
      await updateDoc(doc(db, 'events', eventId, 'contestants', contestantId), { photoUrl: trimmed })
      setPhotoUrlEdit((p) => ({ ...p, [contestantId]: '' }))
      loadContestants()
      showToast('Photo URL saved.')
    } catch (err) {
      setMessage(err.message || 'Could not save.')
    }
  }

  async function saveJudgePhotoUrl(judgeId, url) {
    const trimmed = (url || '').trim()
    if (!trimmed) return
    setMessage('')
    try {
      await updateDoc(doc(db, 'events', eventId, 'judges', judgeId), { photoUrl: trimmed })
      setPhotoUrlEdit((p) => ({ ...p, [judgeId]: '' }))
      loadJudges()
      showToast('Photo URL saved.')
    } catch (err) {
      setMessage(err.message || 'Could not save.')
    }
  }

  async function uploadContestantPhoto(contestantId, file) {
    setUploadingId(contestantId)
    setMessage('')
    try {
      const url = await uploadHeadshot('contestants', contestantId, file)
      await updateDoc(doc(db, 'events', eventId, 'contestants', contestantId), { photoUrl: url })
      loadContestants()
      showToast('Photo uploaded.')
    } catch (err) {
      setMessage(formatUploadError(err))
    } finally {
      setUploadingId(null)
    }
  }

  async function uploadJudgePhoto(judgeId, file) {
    setUploadingId(judgeId)
    setMessage('')
    try {
      const url = await uploadHeadshot('judges', judgeId, file)
      await updateDoc(doc(db, 'events', eventId, 'judges', judgeId), { photoUrl: url })
      loadJudges()
      showToast('Photo uploaded.')
    } catch (err) {
      setMessage(formatUploadError(err))
    } finally {
      setUploadingId(null)
    }
  }

  async function removeJudge(id) {
    const j = judges.find((x) => x.id === id)
    if (!j) return
    if (j._pending) {
      setJudges((prev) => prev.filter((x) => x.id !== id))
      showToast('Judge removed.')
      return
    }
    const { id: _docId, ...data } = j
    try {
      if (j?.email) {
        const je = (j.email || '').trim().toLowerCase()
        await updateDoc(doc(db, 'events', eventId), { judgeEmails: arrayRemove(je) })
      }
      await deleteDoc(doc(db, 'events', eventId, 'judges', id))
      loadJudges()
      showToast('Judge removed.', {
        action: {
          label: 'Undo',
          onClick: () => {
            setDoc(doc(db, 'events', eventId, 'judges', id), data)
              .then(() =>
                j?.email
                  ? updateDoc(doc(db, 'events', eventId), { judgeEmails: arrayUnion((j.email || '').trim().toLowerCase()) }).then(() => {})
                  : Promise.resolve()
              )
              .then(loadJudges)
              .catch((e) => showToast(e.message || 'Could not restore.', 'error'))
          },
        },
      })
    } catch (err) {
      setMessage(err.message || 'Could not remove judge.')
    }
  }

  async function addArea(e) {
    e.preventDefault()
    if (!areaForm.trim()) return
    const name = areaForm.trim()
    setMessage('')
    const maxOrder = Math.max(-1, ...areas.filter((a) => !a._pending).map((a) => a.order ?? 999))
    const pendingId = `_pending_${Date.now()}`
    const pendingArea = { id: pendingId, name, criteria: [], order: maxOrder + 1, _pending: true }
    setAreas((prev) => [...prev, pendingArea])
    setAreaForm('')
    setSaving(true)
    try {
      await addDoc(collection(db, 'events', eventId, 'areas'), {
        name,
        criteria: [],
        order: maxOrder + 1,
      })
      loadAreas()
    } catch (err) {
      setAreas((prev) => prev.filter((a) => a.id !== pendingId))
      setAreaForm(name)
      setMessage(err.message || 'Could not add area.')
    }
    setSaving(false)
  }

  async function addCriterion(areaId, criterion) {
    if (!criterion?.trim()) return
    const area = areas.find((a) => a.id === areaId)
    if (!area || (area.criteria || []).length >= MAX_CRITERIA_PER_AREA) return
    setMessage('')
    try {
      const existing = (area.criteria || []).map((c) => (typeof c === 'string' ? { name: c, weight: 1 } : { name: c.name, weight: c.weight ?? 1 }))
      const n = existing.length + 1
      const newCriteria = [
        ...existing.map((c) => ({ ...c, weight: 1 / n })),
        { name: criterion.trim(), weight: 1 / n },
      ]
      await updateDoc(doc(db, 'events', eventId, 'areas', areaId), { criteria: newCriteria })
      loadAreas()
      setCriteriaForms((f) => ({ ...f, [areaId]: '' }))
    } catch (err) {
      setMessage(err.message || 'Could not add criterion.')
    }
  }

  async function removeCriterion(areaId, criterionName) {
    const area = areas.find((a) => a.id === areaId)
    if (!area) return
    try {
      const existing = (area.criteria || []).map((c) => (typeof c === 'string' ? { name: c, weight: 1 } : { name: c.name, weight: c.weight ?? 1 }))
      const filtered = existing.filter((c) => c.name !== criterionName)
      const n = Math.max(filtered.length, 1)
      const newCriteria = filtered.map((c) => ({ ...c, weight: 1 / n }))
      await updateDoc(doc(db, 'events', eventId, 'areas', areaId), { criteria: newCriteria })
      loadAreas()
    } catch (err) {
      setMessage(err.message || 'Could not remove criterion.')
    }
  }

  async function saveCriterionWeight(areaId, criterionName, weight) {
    const w = parseFloat(weight)
    if (isNaN(w) || w < 0 || w > 1) return
    const area = areas.find((a) => a.id === areaId)
    if (!area) return
    try {
      const existing = (area.criteria || []).map((c) => (typeof c === 'string' ? { name: c, weight: 1 } : { name: c.name, weight: c.weight ?? 1 }))
      const updated = existing.map((c) => (c.name === criterionName ? { ...c, weight: w } : c))
      await updateDoc(doc(db, 'events', eventId, 'areas', areaId), { criteria: updated })
      loadAreas()
    } catch (err) {
      setMessage(err.message || 'Could not save weight.')
    }
  }

  async function removeArea(id) {
    const a = areas.find((x) => x.id === id)
    if (a?._pending) {
      setAreas((prev) => prev.filter((x) => x.id !== id))
      return
    }
    try {
      await deleteDoc(doc(db, 'events', eventId, 'areas', id))
      loadAreas()
    } catch (err) {
      setMessage(err.message || 'Could not remove area.')
    }
  }

  async function addDivision(e) {
    e.preventDefault()
    if (!divisionForm.trim()) return
    const name = divisionForm.trim()
    setMessage('')
    const maxOrder = Math.max(-1, ...divisions.filter((d) => !d._pending).map((d) => d.order ?? 999))
    const pendingId = `_pending_${Date.now()}`
    const pendingDivision = { id: pendingId, name, order: maxOrder + 1, _pending: true }
    setDivisions((prev) => [...prev, pendingDivision])
    setDivisionForm('')
    setSaving(true)
    try {
      await addDoc(collection(db, 'events', eventId, 'divisions'), {
        name,
        order: maxOrder + 1,
      })
      loadDivisions()
      showToast('Division added.')
    } catch (err) {
      setDivisions((prev) => prev.filter((d) => d.id !== pendingId))
      setDivisionForm(name)
      setMessage(err.message || 'Could not add division.')
    }
    setSaving(false)
  }

  async function updateDivision(id, updates) {
    setMessage('')
    try {
      await updateDoc(doc(db, 'events', eventId, 'divisions', id), updates)
      loadDivisions()
      showToast('Division updated.')
    } catch (err) {
      setMessage(err.message || 'Could not update division.')
    }
  }

  async function removeDivision(id) {
    const d = divisions.find((x) => x.id === id)
    if (d?._pending) {
      setDivisions((prev) => prev.filter((x) => x.id !== id))
      return
    }
    try {
      await deleteDoc(doc(db, 'events', eventId, 'divisions', id))
      loadDivisions()
    } catch (err) {
      setMessage(err.message || 'Could not remove division.')
    }
  }

  async function addSupremeDivision(name, divisionIds) {
    if (!name?.trim() || !divisionIds?.length) return
    setMessage('')
    setSaving(true)
    try {
      const maxOrder = Math.max(-1, ...supremeDivisions.map((sd) => sd.order ?? -1))
      await addDoc(collection(db, 'events', eventId, 'supremeDivisions'), {
        name: name.trim(),
        divisionIds: divisionIds || [],
        order: maxOrder + 1,
      })
      loadSupremeDivisions()
      await logDirectorAction(eventId, 'supreme_division_add', { name, divisionIds })
      showToast('Supreme division added.')
    } catch (err) {
      setMessage(err.message || 'Could not add supreme division.')
    }
    setSaving(false)
  }

  async function updateSupremeDivision(id, updates) {
    setMessage('')
    try {
      await updateDoc(doc(db, 'events', eventId, 'supremeDivisions', id), updates)
      loadSupremeDivisions()
      await logDirectorAction(eventId, 'supreme_division_update', { id, updates })
      showToast('Supreme division updated.')
    } catch (err) {
      setMessage(err.message || 'Could not update.')
    }
  }

  async function removeSupremeDivision(id) {
    try {
      await deleteDoc(doc(db, 'events', eventId, 'supremeDivisions', id))
      loadSupremeDivisions()
      await logDirectorAction(eventId, 'supreme_division_remove', { id })
      showToast('Supreme division removed.')
    } catch (err) {
      setMessage(err.message || 'Could not remove supreme division.')
    }
  }

  async function moveSupremeDivisionOrder(supremeDivisionId, direction) {
    const sorted = [...supremeDivisions].sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    const idx = sorted.findIndex((sd) => sd.id === supremeDivisionId)
    if (idx < 0) return
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1
    if (swapIdx < 0 || swapIdx >= sorted.length) return
    setMessage('')
    try {
      const [a, b] = [sorted[idx], sorted[swapIdx]]
      await Promise.all([
        updateDoc(doc(db, 'events', eventId, 'supremeDivisions', a.id), { order: swapIdx }),
        updateDoc(doc(db, 'events', eventId, 'supremeDivisions', b.id), { order: idx }),
      ])
      loadSupremeDivisions()
      showToast('Order updated.')
    } catch (err) {
      setMessage(err.message || 'Could not update order.')
    }
  }

  async function saveContestantSupreme(contestantId, supreme) {
    setMessage('')
    try {
      const c = contestants.find((x) => x.id === contestantId)
      await updateDoc(doc(db, 'events', eventId, 'contestants', contestantId), { supreme: !!supreme })
      await logDirectorAction(eventId, 'contestant_supreme', { contestantId, supreme: !!supreme, contestantName: c?.name })
      loadContestants()
      showToast('Supreme eligibility saved.')
    } catch (err) {
      setMessage(err.message || 'Could not save.')
    }
  }

  async function saveAreaWeight(areaId, weight) {
    const w = parseFloat(weight)
    if (isNaN(w) || w < 0 || w > 1) {
      setMessage('Weight must be 0–1 (e.g. 0.25 for 25%).')
      return
    }
    setMessage('')
    try {
      await updateDoc(doc(db, 'events', eventId, 'areas', areaId), { weight: w })
      loadAreas()
      showToast('Weight saved.')
    } catch (err) {
      setMessage(err.message || 'Could not save weight.')
    }
  }

  async function saveAreaMandatory(areaId, mandatory) {
    setMessage('')
    try {
      await updateDoc(doc(db, 'events', eventId, 'areas', areaId), { mandatory: !!mandatory })
      loadAreas()
      showToast('Competition type saved.')
    } catch (err) {
      setMessage(err.message || 'Could not save.')
    }
  }

  async function saveAreaUseCriterionWeights(areaId, useCriterionWeights) {
    setMessage('')
    try {
      await updateDoc(doc(db, 'events', eventId, 'areas', areaId), { useCriterionWeights: !!useCriterionWeights })
      loadAreas()
      showToast('Saved.')
    } catch (err) {
      setMessage(err.message || 'Could not save.')
    }
  }

  async function moveAreaOrder(areaId, direction) {
    const sorted = [...areas].sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    const idx = sorted.findIndex((a) => a.id === areaId)
    if (idx < 0) return
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1
    if (swapIdx < 0 || swapIdx >= sorted.length) return
    setMessage('')
    try {
      const [a, b] = [sorted[idx], sorted[swapIdx]]
      await Promise.all([
        updateDoc(doc(db, 'events', eventId, 'areas', a.id), { order: swapIdx }),
        updateDoc(doc(db, 'events', eventId, 'areas', b.id), { order: idx }),
      ])
      loadAreas()
      showToast('Order updated.')
    } catch (err) {
      setMessage(err.message || 'Could not update order.')
    }
  }

  async function moveDivisionOrder(divisionId, direction) {
    const sorted = [...divisions].sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    const idx = sorted.findIndex((d) => d.id === divisionId)
    if (idx < 0) return
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1
    if (swapIdx < 0 || swapIdx >= sorted.length) return
    setMessage('')
    try {
      const [a, b] = [sorted[idx], sorted[swapIdx]]
      await Promise.all([
        updateDoc(doc(db, 'events', eventId, 'divisions', a.id), { order: swapIdx }),
        updateDoc(doc(db, 'events', eventId, 'divisions', b.id), { order: idx }),
      ])
      loadDivisions()
      showToast('Order updated.')
    } catch (err) {
      setMessage(err.message || 'Could not update order.')
    }
  }

  async function saveContestantAreasAndDivision(contestantId, areaIds, divisionId) {
    setMessage('')
    const mandatoryAreaIds = areas.filter((a) => a.mandatory !== false).map((a) => a.id)
    const optionalAreaIds = areas.filter((a) => a.mandatory === false).map((a) => a.id)
    const normalized = normalizeContestantAreaIds(areaIds, mandatoryAreaIds, optionalAreaIds)
    try {
      await updateDoc(doc(db, 'events', eventId, 'contestants', contestantId), {
        areaIds: normalized,
        divisionId: divisionId || null,
      })
      const c = contestants.find((x) => x.id === contestantId)
      await logDirectorAction(eventId, 'contestant_update', {
        contestantId,
        contestantName: c?.name,
        areaIds: normalized,
        divisionId,
      })
      loadContestants()
      showToast('Assignment saved.')
    } catch (err) {
      const msg = err.message || 'Could not save.'
      setMessage(msg)
      showToast(msg, { type: 'error' })
    }
  }

  async function saveJudgeDivisions(judgeId, divisionIds) {
    setMessage('')
    try {
      await updateDoc(doc(db, 'events', eventId, 'judges', judgeId), {
        divisionIds: divisionIds || [],
      })
      loadJudges()
      showToast('Judge divisions saved.')
    } catch (err) {
      setMessage(err.message || 'Could not save.')
    }
  }

  async function saveJudgeAreas(judgeId, areaIds) {
    setMessage('')
    try {
      await updateDoc(doc(db, 'events', eventId, 'judges', judgeId), {
        areaIds: areaIds || [],
      })
      loadJudges()
      showToast('Judge areas saved.')
    } catch (err) {
      setMessage(err.message || 'Could not save.')
    }
  }

  async function saveJudgeWeight(judgeId, weight) {
    setMessage('')
    try {
      const w = parseFloat(weight)
      const val = Number.isFinite(w) && w > 0 ? w : 1
      await updateDoc(doc(db, 'events', eventId, 'judges', judgeId), { weight: val })
      loadJudges()
      showToast('Judge weight saved.')
    } catch (err) {
      setMessage(err.message || 'Could not save.')
    }
  }

  async function copyStationLink(judgeId) {
    setStationLinkError('')
    try {
      const gen = httpsCallable(functions, 'generateStationLink')
      const { data } = await gen({ eventId, judgeId, origin: window.location.origin })
      await navigator.clipboard.writeText(data.url)
      setStationLinkCopied(judgeId)
      setTimeout(() => setStationLinkCopied(null), 2000)
    } catch (err) {
      setStationLinkError(err.message || 'Could not generate link.')
    }
  }

  async function sendStationLinkSms(judgeId, phoneNumber) {
    if (!phoneNumber?.trim()) return
    setStationLinkError('')
    try {
      const sendSms = httpsCallable(functions, 'sendStationLinkSms')
      await sendSms({ eventId, judgeId, phoneNumber: phoneNumber.trim() })
      setStationLinkSmsSent(judgeId)
      showToast('SMS sent.')
      setTimeout(() => setStationLinkSmsSent(null), 2000)
    } catch (err) {
      let msg = err?.message || err?.details || 'Could not send SMS.'
      // Generic 403 often means App Check or permission; give actionable hint
      if (msg.includes('403') && !msg.toLowerCase().includes('director')) {
        msg = 'Access denied (403). Ensure you are the event director. If App Check is enforced, verify reCAPTCHA is configured in your environment.'
      }
      setStationLinkError(msg)
      showToast(msg, 'error')
    }
  }

  async function addProduct(e) {
    e.preventDefault()
    const priceCents = Math.round(parseFloat(productForm.price || 0) * 100)
    if (!productForm.name.trim() || priceCents < 0) {
      setMessage('Name and valid price required.')
      return
    }
    setMessage('')
    const formData = { ...productForm }
    const temp = {
      id: `pending-${Date.now()}`,
      name: formData.name.trim(),
      price: priceCents,
      description: (formData.description || '').trim() || null,
      imageUrl: (formData.imageUrl || '').trim() || null,
      _pending: true,
    }
    setProducts((prev) => [...prev, temp])
    setProductForm({ name: '', price: '', description: '', imageUrl: '' })
    setSaving(true)
    try {
      await addDoc(collection(db, 'events', eventId, 'products'), {
        name: temp.name,
        price: temp.price,
        description: temp.description,
        imageUrl: temp.imageUrl,
      })
      loadProducts()
      showToast('Product added.')
    } catch (err) {
      setProducts((prev) => prev.filter((p) => !p._pending))
      setProductForm(formData)
      setMessage(err.message || 'Could not add product.')
      showToast(err.message || 'Could not add product.', 'error')
    }
    setSaving(false)
  }

  async function updateProduct(e) {
    e.preventDefault()
    if (!productEditing) return
    const priceCents = Math.round(parseFloat(productEditing.price || 0) * 100)
    if (!productEditing.name.trim() || priceCents < 0) {
      setMessage('Name and valid price required.')
      return
    }
    setMessage('')
    setSaving(true)
    try {
      await updateDoc(doc(db, 'events', eventId, 'products', productEditing.id), {
        name: productEditing.name.trim(),
        price: priceCents,
        description: (productEditing.description || '').trim() || null,
        imageUrl: (productEditing.imageUrl || '').trim() || null,
      })
      setProductEditing(null)
      loadProducts()
      showToast('Product updated.')
    } catch (err) {
      setMessage(err.message || 'Could not update product.')
    }
    setSaving(false)
  }

  async function removeProduct(id) {
    const item = products.find((p) => p.id === id)
    if (!item) return
    if (item._pending) {
      setProducts((prev) => prev.filter((p) => p.id !== id))
      showToast('Removed.')
      return
    }
    const { id: _docId, ...data } = item
    setMessage('')
    try {
      await deleteDoc(doc(db, 'events', eventId, 'products', id))
      loadProducts()
      showToast('Product removed.', {
        action: {
          label: 'Undo',
          onClick: () => {
            setDoc(doc(db, 'events', eventId, 'products', id), data).then(loadProducts).catch((e) => showToast(e.message || 'Could not restore.', 'error'))
          },
        },
      })
    } catch (err) {
      setMessage(err.message || 'Could not remove product.')
    }
  }

  async function addService(e) {
    e.preventDefault()
    const priceCents = Math.round(parseFloat(serviceForm.price || 0) * 100)
    if (!serviceForm.name.trim() || priceCents < 0) {
      setMessage('Name and valid price required.')
      return
    }
    setMessage('')
    const formData = { ...serviceForm }
    const temp = {
      id: `pending-${Date.now()}`,
      name: formData.name.trim(),
      price: priceCents,
      description: (formData.description || '').trim() || null,
      _pending: true,
    }
    setServices((prev) => [...prev, temp])
    setServiceForm({ name: '', price: '', description: '' })
    setSaving(true)
    try {
      await addDoc(collection(db, 'events', eventId, 'services'), {
        name: temp.name,
        price: temp.price,
        description: temp.description,
      })
      loadServices()
      showToast('Service added.')
    } catch (err) {
      setServices((prev) => prev.filter((s) => !s._pending))
      setServiceForm(formData)
      setMessage(err.message || 'Could not add service.')
      showToast(err.message || 'Could not add service.', 'error')
    }
    setSaving(false)
  }

  async function updateService(e) {
    e.preventDefault()
    if (!serviceEditing) return
    const priceCents = Math.round(parseFloat(serviceEditing.price || 0) * 100)
    if (!serviceEditing.name.trim() || priceCents < 0) {
      setMessage('Name and valid price required.')
      return
    }
    setMessage('')
    setSaving(true)
    try {
      await updateDoc(doc(db, 'events', eventId, 'services', serviceEditing.id), {
        name: serviceEditing.name.trim(),
        price: priceCents,
        description: (serviceEditing.description || '').trim() || null,
      })
      setServiceEditing(null)
      loadServices()
      showToast('Service updated.')
    } catch (err) {
      setMessage(err.message || 'Could not update service.')
    }
    setSaving(false)
  }

  async function removeService(id) {
    const item = services.find((s) => s.id === id)
    if (!item) return
    if (item._pending) {
      setServices((prev) => prev.filter((s) => s.id !== id))
      showToast('Removed.')
      return
    }
    const { id: _docId, ...data } = item
    setMessage('')
    try {
      await deleteDoc(doc(db, 'events', eventId, 'services', id))
      loadServices()
      showToast('Service removed.', {
        action: {
          label: 'Undo',
          onClick: () => {
            setDoc(doc(db, 'events', eventId, 'services', id), data).then(loadServices).catch((e) => showToast(e.message || 'Could not restore.', 'error'))
          },
        },
      })
    } catch (err) {
      setMessage(err.message || 'Could not remove service.')
    }
  }

  async function addPortion(e) {
    e.preventDefault()
    const priceCents = Math.round(parseFloat(portionForm.price || 0) * 100)
    if (!portionForm.name.trim() || priceCents < 0) {
      setMessage('Name and valid price required.')
      return
    }
    setMessage('')
    setSaving(true)
    try {
      const maxOrder = Math.max(-1, ...ticketedPortions.map((p) => p.order ?? 999))
      await addDoc(collection(db, 'events', eventId, 'ticketedPortions'), {
        name: portionForm.name.trim(),
        price: priceCents,
        dateTime: (portionForm.dateTime || '').trim() || null,
        capacity: parseInt(portionForm.capacity, 10) > 0 ? parseInt(portionForm.capacity, 10) : null,
        order: maxOrder + 1,
      })
      setPortionForm({ name: '', price: '', dateTime: '', capacity: '' })
      loadTicketedPortions()
      showToast('Ticketed portion added.')
    } catch (err) {
      setMessage(err.message || 'Could not add portion.')
    }
    setSaving(false)
  }

  async function removePortion(id) {
    setMessage('')
    try {
      await deleteDoc(doc(db, 'events', eventId, 'ticketedPortions', id))
      loadTicketedPortions()
      showToast('Portion removed.')
    } catch (err) {
      setMessage(err.message || 'Could not remove portion.')
    }
  }

  async function saveDeduction(contestantId, areaId, deduction, comment) {
    const d = parseFloat(deduction) || 0
    setMessage('')
    try {
      const docId = `${contestantId}_${areaId}`
      const contestant = contestants.find((c) => c.id === contestantId)
      const area = areas.find((a) => a.id === areaId)
      if (d === 0 && !comment) {
        await deleteDoc(doc(db, 'events', eventId, 'deductions', docId))
        await logDirectorAction(eventId, 'deduction_remove', {
          contestantId, areaId, contestantName: contestant?.name, areaName: area?.name,
        })
      } else {
        await setDoc(doc(db, 'events', eventId, 'deductions', docId), {
          contestantId,
          areaId,
          deduction: d,
          comment: (comment || '').trim() || null,
        })
        await logDirectorAction(eventId, 'deduction_save', {
          contestantId, areaId, deduction: d, comment: (comment || '').trim() || null,
          contestantName: contestant?.name, areaName: area?.name,
        })
      }
      loadDeductions()
      setDeductionForm((f) => ({ ...f, [`${contestantId}_${areaId}`]: { deduction: '', comment: '' } }))
      showToast('Deduction saved.')
    } catch (err) {
      setMessage(err.message || 'Could not save deduction.')
    }
  }

  async function finishEvent() {
    setShowFinishConfirm(false)
    setMessage('')
    setSaving(true)
    const isPaidOneTime = userDoc?.directorAccess === 'paid_one_time'
    try {
      try {
        const expire = httpsCallable(functions, 'expireEventCredits')
        await expire({ eventId })
      } catch (e) {
        console.error('Could not expire event credits:', e)
      }
      for (const sub of SUBCOLLECTIONS) {
        try {
          const snap = await getDocs(collection(db, 'events', eventId, sub))
          for (const d of snap.docs) {
            await deleteDoc(doc(db, 'events', eventId, sub, d.id))
          }
        } catch (e) {
          if (e?.code !== 'not-found') throw e
        }
      }
      await deleteDoc(doc(db, 'events', eventId))
      if (isPaidOneTime) {
        try {
          const reset = httpsCallable(functions, 'resetPaidOneTimeAfterFinish')
          await reset({})
        } catch (e) {
          console.error('Could not reset paid_one_time slot:', e)
        }
      }
      showToast('Event finished and removed.')
      navigate('/director')
    } catch (err) {
      setMessage(getErrorMessage(err, 'Could not delete event. Please try again.'))
    }
    setSaving(false)
  }

  async function saveScoringRange(e) {
    e.preventDefault()
    const min = parseFloat(event.scoringMin)
    const max = parseFloat(event.scoringMax)
    if (min < 0 || max > 10 || min >= max) {
      setMessage('Min must be 0–10, max must be 0–10, and min must be less than max.')
      return
    }
    setMessage('')
    setSaving(true)
    try {
      await updateDoc(doc(db, 'events', eventId), {
        scoringMin: min,
        scoringMax: max,
      })
      await logDirectorAction(eventId, 'scoring_range', { scoringMin: min, scoringMax: max })
      loadEvent()
      showToast('Scoring range saved.')
    } catch (err) {
      setMessage(err.message || 'Could not save.')
    }
    setSaving(false)
  }

  const box = {
    padding: 'clamp(12px, 4vw, 20px)',
    marginBottom: 24,
    marginLeft: 'auto',
    marginRight: 'auto',
    maxWidth: 700,
    width: '100%',
    ...cardGlass,
    borderRadius: 20,
  }

  const inputStyle = { width: '100%', padding: 10, fontSize: 16, border: '1px solid #ccc', borderRadius: 8 }
  const btnPrimary = { padding: '10px 20px', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }
  const btnDanger = { padding: '6px 12px', background: '#c00', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 }

  if (loading) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Loading event…</div>
  if (!event) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Event not found.</div>

  if (!hasEventAccess) {
    return (
      <div style={{ padding: 24 }}>
        <button onClick={() => navigate('/director')} style={{ padding: '8px 16px', marginBottom: 24, background: '#f0f0f0', color: '#333', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
          ← Back to dashboard
        </button>
        <DirectorUpgradePrompt title="Upgrade to manage events" message="Upgrade to a monthly subscription to manage events, judges, and scoring." />
      </div>
    )
  }

  const isOwner = auth.currentUser?.uid === event.directorId
  if (!isOwner) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>You don&apos;t have access to this event.</div>

  return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 800, margin: '0 auto', textAlign: 'center', color: '#fff', width: '100%' }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button
          onClick={() => navigate('/director')}
          style={{ padding: '10px 20px', background: 'rgba(255,255,255,0.95)', color: '#1a1a2e', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 500 }}
        >
          ← Back home
        </button>
        <button
          onClick={() => setShowFinishConfirm(true)}
          disabled={saving}
          className="ch-btn"
style={{ padding: '10px 20px', borderRadius: 10, cursor: saving ? 'not-allowed' : 'pointer', boxShadow: '0 0 20px rgba(201,162,39,0.4)' }}
        >
          {saving ? 'Finishing…' : 'Finish event'}
        </button>
      </div>

      {showFinishConfirm && (
        <div style={{ marginBottom: 24, padding: 24, background: 'rgba(0,0,0,0.5)', borderRadius: 12, border: '2px solid rgba(255,255,255,0.3)', maxWidth: 480, marginLeft: 'auto', marginRight: 'auto' }}>
          <h3 style={{ margin: '0 0 12px 0' }}>Close event and delete all data?</h3>
          <p style={{ margin: '0 0 16px 0', lineHeight: 1.5, opacity: 0.95, fontWeight: 600 }}>
            All event data will be permanently deleted upon confirmation.
          </p>
          <p style={{ margin: '0 0 20px 0', lineHeight: 1.5, opacity: 0.95 }}>
            This will permanently delete <strong>{event.name}</strong> and everything in it — contestants, judges (judges are event-specific and will be removed; no judge retention), scores, areas, store items, tickets, orders, and social posts. This cannot be undone.
          </p>
          <p style={{ margin: '0 0 20px 0', fontSize: 14, opacity: 0.9 }}>
            {userDoc?.directorAccess === 'paid_one_time' ? 'You will need to pay the one-time fee again to create another event.' : 'You can create new events whenever you want.'}
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => setShowFinishConfirm(false)}
              style={{ padding: '10px 20px', background: '#555', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              onClick={finishEvent}
              disabled={saving}
              style={{ padding: '10px 20px', background: '#8b0000', color: '#fff', border: 'none', borderRadius: 8, cursor: saving ? 'not-allowed' : 'pointer' }}
            >
              {saving ? 'Finishing…' : 'Yes, finish and delete'}
            </button>
          </div>
        </div>
      )}
      <EventDetailContext.Provider
        value={{
          eventId,
          navigate,
          isDirty,
          setDirty,
          event,
          setEvent,
          loadEvent,
          contestants,
          loadContestants,
          judges,
          loadJudges,
          areas,
          setAreas,
          loadAreas,
          divisions,
          loadDivisions,
          supremeDivisions,
          loadSupremeDivisions,
          addSupremeDivision,
          updateSupremeDivision,
          removeSupremeDivision,
          moveSupremeDivisionOrder,
          saveContestantSupreme,
          deductions,
          loadDeductions,
          areaResults,
          loadAreaResults,
          products,
          loadProducts,
          services,
          loadServices,
          ticketedPortions,
          loadTicketedPortions,
          message,
          setMessage,
          showToast,
          saving,
          setSaving,
          contestantForm,
          setContestantForm,
          judgeForm,
          setJudgeForm,
          photoUrlEdit,
          setPhotoUrlEdit,
          uploadingId,
          setUploadingId,
          areaForm,
          setAreaForm,
          criteriaForms,
          setCriteriaForms,
          divisionForm,
          setDivisionForm,
          deductionForm,
          setDeductionForm,
          addDeductionForm,
          setAddDeductionForm,
          productForm,
          setProductForm,
          productEditing,
          setProductEditing,
          serviceForm,
          setServiceForm,
          serviceEditing,
          setServiceEditing,
          signUpFeeInput,
          setSignUpFeeInput,
          portionForm,
          setPortionForm,
          userDoc,
          box,
          inputStyle,
          btnPrimary,
          btnDanger,
          addContestant,
          removeContestant,
          uploadHeadshot,
          formatUploadError,
          uploadStoreBackground,
          removeStoreBackground,
          uploadScheduleLogo,
          removeScheduleLogo,
          saveContestantPhotoUrl,
          saveJudgePhotoUrl,
          uploadContestantPhoto,
          uploadJudgePhoto,
          addJudge,
          removeJudge,
          addArea,
          addCriterion,
          removeCriterion,
          saveCriterionWeight,
          removeArea,
          addDivision,
          updateDivision,
          removeDivision,
          saveAreaWeight,
          saveAreaMandatory,
          saveAreaUseCriterionWeights,
          moveAreaOrder,
          moveDivisionOrder,
          saveContestantAreasAndDivision,
          saveJudgeDivisions,
          saveJudgeAreas,
          saveJudgeWeight,
          copyStationLink,
          sendStationLinkSms,
          stationLinkCopied,
          stationLinkSmsSent,
          stationLinkError,
          addProduct,
          updateProduct,
          removeProduct,
          addService,
          updateService,
          removeService,
          addPortion,
          removePortion,
          saveDeduction,
          saveScoringRange,
          MAX_CRITERIA_PER_AREA,
          getCriteriaList,
          updateDoc,
          doc,
          db,
          connectLoading,
          setConnectLoading,
          functions,
          httpsCallable,
        }}
      >
      <UnsavedChangesPrompt blocker={blocker} />
      {message && <p style={{ padding: 12, background: message.includes('Could not') ? 'rgba(200,80,80,0.4)' : 'rgba(80,180,80,0.4)', color: '#fff', borderRadius: 12 }}>{message}</p>}
      {!location.pathname.endsWith('/wizard') && <EventSubNav eventId={eventId} />}
      <Outlet />
      </EventDetailContext.Provider>
    </div>
  )
}