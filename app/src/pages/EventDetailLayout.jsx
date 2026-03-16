import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link, Outlet } from 'react-router-dom'
import {
  doc, getDoc, collection, addDoc, getDocs, deleteDoc, updateDoc, setDoc,
  arrayUnion, arrayRemove,
} from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { auth, db, storage, functions, httpsCallable } from '../firebase'
import { signOut } from 'firebase/auth'
import { useDirectorContext } from '../DirectorContext'
import { DirectorUpgradePrompt } from './DirectorPaywall'
import { getCriteriaList } from '../criteriaUtils'
import { getErrorMessage } from '../errorMessages'
import { EventDetailContext } from '../EventDetailContext'
import { cardGlass } from '../theme'

const MAX_CRITERIA_PER_AREA = 5

const SUBCOLLECTIONS = ['contestants', 'judges', 'areas', 'areaResults', 'divisions', 'supremeDivisions', 'deductions', 'posts', 'products', 'services', 'orders', 'scores', 'userScores', 'userVotes', 'ticketedPortions', 'tickets', '_meta']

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
  const [areaWeightEdit, setAreaWeightEdit] = useState({}) // { areaId: string }
  const [stationLinkCopied, setStationLinkCopied] = useState(null) // judgeId when just copied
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
  }, [eventId])

  // Migrate judgeEmails for events created before we added this field
  useEffect(() => {
    if (!eventId || !event || judges.length === 0) return
    const emails = event.judgeEmails || []
    if (emails.length > 0) return
    const judgeEmails = judges.map((j) => j.email).filter(Boolean)
    if (judgeEmails.length === 0) return
    updateDoc(doc(db, 'events', eventId), { judgeEmails }).catch(() => {})
  }, [eventId, event?.id, judges.length])

  async function addContestant(e) {
    e.preventDefault()
    setMessage('')
    setSaving(true)
    try {
      const registrationEnabled = !!event?.registrationEnabled
      if (registrationEnabled) {
        const emailTrim = (contestantForm.email || '').trim()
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
            setMessage('Contestant added and email sent. Photo upload failed — use Photo URL to add later.')
          }
        }
        setContestantForm({ name: '', number: '', email: '', phone: '', photoFile: null, photoUrl: '' })
        loadContestants()
        setMessage('Contestant added. QR code and invoice emailed.')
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
        setMessage('Contestant added.')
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
      setMessage('Store background uploaded.')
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
      setMessage('Store background removed.')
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
      setMessage('Pageant logo uploaded.')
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
      setMessage('Pageant logo removed.')
    } catch (err) {
      setMessage(err.message || 'Could not remove.')
    }
  }

  async function removeContestant(id) {
    try {
      await deleteDoc(doc(db, 'events', eventId, 'contestants', id))
      loadContestants()
    } catch (err) {
      setMessage(err.message || 'Could not remove contestant.')
    }
  }

  async function addJudge(e) {
    e.preventDefault()
    setMessage('')
    setSaving(true)
    try {
      const name = judgeForm.name.trim() || null
      if (!name) {
        setMessage('Enter a judge name.')
        setSaving(false)
        return
      }
      let photoUrl = (judgeForm.photoUrl || '').trim() || null
      const nextNum = judges.length === 0 ? 1 : Math.max(...judges.map((j) => j.number || 0), 0) + 1
      const docRef = await addDoc(collection(db, 'events', eventId, 'judges'), {
        name,
        photoUrl,
        number: nextNum,
      })
      if (!photoUrl && judgeForm.photoFile) {
        try {
          const uploadedUrl = await uploadHeadshot('judges', docRef.id, judgeForm.photoFile)
          await updateDoc(doc(db, 'events', eventId, 'judges', docRef.id), { photoUrl: uploadedUrl })
        } catch (upErr) {
          setMessage('Photo upload requires a paid plan. Use "Photo URL" instead.')
        }
      }
      setJudgeForm({ name: '', photoFile: null, photoUrl: '' })
      loadJudges()
    } catch (err) {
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
      setMessage('Photo URL saved.')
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
      setMessage('Photo URL saved.')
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
      setMessage('Photo uploaded.')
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
      setMessage('Photo uploaded.')
    } catch (err) {
      setMessage(formatUploadError(err))
    } finally {
      setUploadingId(null)
    }
  }

  async function removeJudge(id) {
    try {
      const j = judges.find((x) => x.id === id)
      if (j?.email) {
        await updateDoc(doc(db, 'events', eventId), { judgeEmails: arrayRemove(j.email) })
      }
      await deleteDoc(doc(db, 'events', eventId, 'judges', id))
      loadJudges()
    } catch (err) {
      setMessage(err.message || 'Could not remove judge.')
    }
  }

  async function addArea(e) {
    e.preventDefault()
    if (!areaForm.trim()) return
    setMessage('')
    setSaving(true)
    try {
      const maxOrder = Math.max(-1, ...areas.map((a) => a.order ?? 999))
      await addDoc(collection(db, 'events', eventId, 'areas'), {
        name: areaForm.trim(),
        criteria: [],
        order: maxOrder + 1,
      })
      setAreaForm('')
      loadAreas()
    } catch (err) {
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
    setMessage('')
    setSaving(true)
    try {
      const maxOrder = Math.max(-1, ...divisions.map((d) => d.order ?? 999))
      await addDoc(collection(db, 'events', eventId, 'divisions'), {
        name: divisionForm.trim(),
        order: maxOrder + 1,
      })
      setDivisionForm('')
      loadDivisions()
      setMessage('Division added.')
    } catch (err) {
      setMessage(err.message || 'Could not add division.')
    }
    setSaving(false)
  }

  async function updateDivision(id, updates) {
    setMessage('')
    try {
      await updateDoc(doc(db, 'events', eventId, 'divisions', id), updates)
      loadDivisions()
      setMessage('Division updated.')
    } catch (err) {
      setMessage(err.message || 'Could not update division.')
    }
  }

  async function removeDivision(id) {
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
      setMessage('Supreme division added.')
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
      setMessage('Supreme division updated.')
    } catch (err) {
      setMessage(err.message || 'Could not update.')
    }
  }

  async function removeSupremeDivision(id) {
    try {
      await deleteDoc(doc(db, 'events', eventId, 'supremeDivisions', id))
      loadSupremeDivisions()
      setMessage('Supreme division removed.')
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
      setMessage('Order updated.')
    } catch (err) {
      setMessage(err.message || 'Could not update order.')
    }
  }

  async function saveContestantSupreme(contestantId, supreme) {
    setMessage('')
    try {
      await updateDoc(doc(db, 'events', eventId, 'contestants', contestantId), { supreme: !!supreme })
      loadContestants()
      setMessage('Supreme eligibility saved.')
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
      setMessage('Weight saved.')
    } catch (err) {
      setMessage(err.message || 'Could not save weight.')
    }
  }

  async function saveAreaMandatory(areaId, mandatory) {
    setMessage('')
    try {
      await updateDoc(doc(db, 'events', eventId, 'areas', areaId), { mandatory: !!mandatory })
      loadAreas()
      setMessage('Competition type saved.')
    } catch (err) {
      setMessage(err.message || 'Could not save.')
    }
  }

  async function saveAreaUseCriterionWeights(areaId, useCriterionWeights) {
    setMessage('')
    try {
      await updateDoc(doc(db, 'events', eventId, 'areas', areaId), { useCriterionWeights: !!useCriterionWeights })
      loadAreas()
      setMessage('Saved.')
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
      setMessage('Order updated.')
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
      setMessage('Order updated.')
    } catch (err) {
      setMessage(err.message || 'Could not update order.')
    }
  }

  async function saveContestantAreasAndDivision(contestantId, areaIds, divisionId) {
    setMessage('')
    try {
      await updateDoc(doc(db, 'events', eventId, 'contestants', contestantId), {
        areaIds: areaIds || [],
        divisionId: divisionId || null,
      })
      loadContestants()
      setMessage('Assignment saved.')
    } catch (err) {
      setMessage(err.message || 'Could not save.')
    }
  }

  async function saveJudgeDivisions(judgeId, divisionIds) {
    setMessage('')
    try {
      await updateDoc(doc(db, 'events', eventId, 'judges', judgeId), {
        divisionIds: divisionIds || [],
      })
      loadJudges()
      setMessage('Judge divisions saved.')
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
      setMessage('Judge weight saved.')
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

  async function addProduct(e) {
    e.preventDefault()
    const priceCents = Math.round(parseFloat(productForm.price || 0) * 100)
    if (!productForm.name.trim() || priceCents < 0) {
      setMessage('Name and valid price required.')
      return
    }
    setMessage('')
    setSaving(true)
    try {
      await addDoc(collection(db, 'events', eventId, 'products'), {
        name: productForm.name.trim(),
        price: priceCents,
        description: (productForm.description || '').trim() || null,
        imageUrl: (productForm.imageUrl || '').trim() || null,
      })
      setProductForm({ name: '', price: '', description: '', imageUrl: '' })
      loadProducts()
      setMessage('Product added.')
    } catch (err) {
      setMessage(err.message || 'Could not add product.')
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
      setMessage('Product updated.')
    } catch (err) {
      setMessage(err.message || 'Could not update product.')
    }
    setSaving(false)
  }

  async function removeProduct(id) {
    setMessage('')
    try {
      await deleteDoc(doc(db, 'events', eventId, 'products', id))
      loadProducts()
      setMessage('Product removed.')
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
    setSaving(true)
    try {
      await addDoc(collection(db, 'events', eventId, 'services'), {
        name: serviceForm.name.trim(),
        price: priceCents,
        description: (serviceForm.description || '').trim() || null,
      })
      setServiceForm({ name: '', price: '', description: '' })
      loadServices()
      setMessage('Service added.')
    } catch (err) {
      setMessage(err.message || 'Could not add service.')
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
      setMessage('Service updated.')
    } catch (err) {
      setMessage(err.message || 'Could not update service.')
    }
    setSaving(false)
  }

  async function removeService(id) {
    setMessage('')
    try {
      await deleteDoc(doc(db, 'events', eventId, 'services', id))
      loadServices()
      setMessage('Service removed.')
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
      setMessage('Ticketed portion added.')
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
      setMessage('Portion removed.')
    } catch (err) {
      setMessage(err.message || 'Could not remove portion.')
    }
  }

  async function saveDeduction(contestantId, areaId, deduction, comment) {
    const d = parseFloat(deduction) || 0
    setMessage('')
    try {
      const docId = `${contestantId}_${areaId}`
      if (d === 0 && !comment) {
        await deleteDoc(doc(db, 'events', eventId, 'deductions', docId))
      } else {
        await setDoc(doc(db, 'events', eventId, 'deductions', docId), {
          contestantId,
          areaId,
          deduction: d,
          comment: (comment || '').trim() || null,
        })
      }
      loadDeductions()
      setDeductionForm((f) => ({ ...f, [`${contestantId}_${areaId}`]: { deduction: '', comment: '' } }))
      setMessage('Deduction saved.')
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
      setMessage('Event finished and removed.')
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
      loadEvent()
      setMessage('Scoring range saved.')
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
          saveJudgeWeight,
          copyStationLink,
          stationLinkCopied,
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
      {message && <p style={{ padding: 12, background: message.includes('Could not') ? 'rgba(200,80,80,0.4)' : 'rgba(80,180,80,0.4)', color: '#fff', borderRadius: 12 }}>{message}</p>}
      <Outlet />
      </EventDetailContext.Provider>
    </div>
  )
}