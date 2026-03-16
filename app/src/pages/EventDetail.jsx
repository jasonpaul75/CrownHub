import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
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
import { cardGlass } from '../theme'

const MAX_CRITERIA_PER_AREA = 5

const SUBCOLLECTIONS = ['contestants', 'judges', 'areas', 'areaResults', 'divisions', 'deductions', 'posts', 'products', 'services', 'orders', 'scores', 'userScores', 'ticketedPortions', 'tickets', '_meta']

export default function EventDetail() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const { hasEventAccess, userDoc } = useDirectorContext()
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [contestants, setContestants] = useState([])
  const [judges, setJudges] = useState([])
  const [areas, setAreas] = useState([])
  const [contestantForm, setContestantForm] = useState({ name: '', number: '', photoFile: null, photoUrl: '' })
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
      setContestantForm({ name: '', number: '', photoFile: null, photoUrl: '' })
      loadContestants()
      setMessage('Contestant added.')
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

  async function removeDivision(id) {
    try {
      await deleteDoc(doc(db, 'events', eventId, 'divisions', id))
      loadDivisions()
    } catch (err) {
      setMessage(err.message || 'Could not remove division.')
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
    padding: 20,
    marginBottom: 24,
    marginLeft: 'auto',
    marginRight: 'auto',
    maxWidth: 700,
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
        <button onClick={() => navigate('/director')} style={{ padding: '8px 16px', marginBottom: 24, background: '#f0f0f0', color: 'rgba(255,255,255,0.95)', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
          ← Back to dashboard
        </button>
        <DirectorUpgradePrompt title="Upgrade to manage events" message="Upgrade to a monthly subscription to manage events, judges, and scoring." />
      </div>
    )
  }

  const isOwner = auth.currentUser?.uid === event.directorId
  if (!isOwner) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>You don&apos;t have access to this event.</div>

  return (
    <div style={{ padding: 24, maxWidth: 800, margin: '0 auto', textAlign: 'center', color: '#fff' }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button
          onClick={() => navigate('/director')}
          style={{ padding: '8px 16px', background: '#f0f0f0', color: 'rgba(255,255,255,0.95)', border: 'none', borderRadius: 8, cursor: 'pointer' }}
        >
          ← Back home
        </button>
        <button
          onClick={() => setShowFinishConfirm(true)}
          disabled={saving}
          style={{ padding: '8px 16px', background: '#8b0000', color: '#fff', border: 'none', borderRadius: 8, cursor: saving ? 'not-allowed' : 'pointer' }}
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
      <h1>{event.name}</h1>
      <p><strong>Date:</strong> {event.date}</p>
      <p><strong>Location:</strong> {event.location}</p>
      {event.schedule && <p><strong>Schedule:</strong><br /><span style={{ whiteSpace: 'pre-wrap' }}>{event.schedule}</span></p>}

      {/* Event store (public page) */}
      <div style={box}>
        <h2 style={{ marginTop: 0 }}>Event store</h2>
        <p style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 16 }}>
          Enable a public store page to sell merchandise, accept contestant sign-ups, and offer services. Payments go directly to your Stripe account.
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 16 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={!!event.publicStoreEnabled}
              onChange={async (e) => {
                setMessage('')
                try {
                  await updateDoc(doc(db, 'events', eventId), { publicStoreEnabled: e.target.checked })
                  loadEvent()
                  setMessage(e.target.checked ? 'Store enabled.' : 'Store disabled.')
                } catch (err) {
                  setMessage(err.message || 'Could not update.')
                }
              }}
            />
            <span>Enable public store</span>
          </label>
        </div>
        <p style={{ margin: '0 0 16px 0', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => navigate(`/director/event/${eventId}/orders`)}
            style={{ ...btnPrimary, padding: '8px 16px', background: '#555', fontSize: 14 }}
          >
            View orders
          </button>
          <button
            type="button"
            onClick={() => navigate(`/director/event/${eventId}/scanner`)}
            style={{ ...btnPrimary, padding: '8px 16px', background: '#1e40af', fontSize: 14 }}
          >
            Open ticket scanner
          </button>
        </p>
        <div style={{ marginTop: 16, padding: 16, background: '#f8f8f8', borderRadius: 8 }}>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600 }}>Stripe Connect (direct payouts)</p>
          <p style={{ margin: '0 0 12px 0', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
            Connect your Stripe account to receive payments from merchandise, sign-ups, and services.
          </p>
          {userDoc?.stripeConnectAccountId ? (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ color: '#0a0', fontWeight: 600 }}>✓ Stripe connected</span>
              <button
                type="button"
                disabled={connectLoading}
                onClick={async () => {
                  setConnectLoading(true)
                  setMessage('')
                  try {
                    const createLink = httpsCallable(functions, 'createAccountLink')
                    const { data } = await createLink({ type: 'account_update', origin: window.location.origin, returnPath: `/director/event/${eventId}` })
                    if (data?.url) window.location.href = data.url
                    else setMessage('Could not open Stripe.')
                  } catch (err) {
                    setMessage(err.message || 'Could not open Stripe dashboard.')
                  }
                  setConnectLoading(false)
                }}
                style={{ ...btnPrimary, padding: '8px 16px', background: '#555' }}
              >
                {connectLoading ? 'Opening…' : 'Manage Stripe'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={connectLoading}
              onClick={async () => {
                setConnectLoading(true)
                setMessage('')
                try {
                  const createAccount = httpsCallable(functions, 'createConnectAccount')
                  await createAccount({})
                  const createLink = httpsCallable(functions, 'createAccountLink')
                  const { data } = await createLink({ origin: window.location.origin, returnPath: `/director/event/${eventId}` })
                  if (data?.url) window.location.href = data.url
                  else setMessage('Account created. Refresh to continue.')
                } catch (err) {
                  setMessage(err.message || 'Could not connect Stripe.')
                }
                setConnectLoading(false)
              }}
              style={{ ...btnPrimary, padding: '10px 20px' }}
            >
              {connectLoading ? 'Connecting…' : 'Connect Stripe'}
            </button>
          )}
        </div>
        {event.publicStoreEnabled && (
          <div style={{ padding: 16, background: '#f0f5ff', borderRadius: 8, marginTop: 16 }}>
            <p style={{ margin: '0 0 8px 0', fontWeight: 600 }}>Store link</p>
            <p style={{ margin: '0 0 12px 0', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>Share this link for merchandise, sign-up, and services.</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <code style={{ flex: 1, minWidth: 200, padding: '10px 12px', background: '#fff', borderRadius: 6, border: '1px solid #ddd', fontSize: 14 }}>
                {typeof window !== 'undefined' ? `${window.location.origin}/e/${eventId}` : `.../e/${eventId}`}
              </code>
              <button
                type="button"
                onClick={() => {
                  const url = `${window.location.origin}/e/${eventId}`
                  navigator.clipboard.writeText(url).then(() => setMessage('Link copied!')).catch(() => setMessage('Could not copy.'))
                }}
                style={{ ...btnPrimary, padding: '10px 16px' }}
              >
                Copy link
              </button>
              <button
                type="button"
                onClick={() => {
                  const url = `${window.location.origin}/e/${eventId}`
                  window.open(url, '_blank', 'noopener')
                }}
                style={{ ...btnPrimary, padding: '10px 16px', background: '#555' }}
              >
                Open store →
              </button>
            </div>
          </div>
        )}

        {/* Contestant sign-up */}
        <div style={{ marginTop: 24, padding: 16, background: '#f0f5ff', borderRadius: 8 }}>
          <h3 style={{ margin: '0 0 12px 0' }}>Contestant sign-up</h3>
          <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: 14, marginBottom: 16 }}>Allow contestants to sign up via the public store. Set entry fee (0 for free).</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={!!event.signUpEnabled}
                onChange={async (e) => {
                  setMessage('')
                  try {
                    await updateDoc(doc(db, 'events', eventId), { signUpEnabled: e.target.checked })
                    loadEvent()
                    setMessage(e.target.checked ? 'Sign-up enabled.' : 'Sign-up disabled.')
                  } catch (err) {
                    setMessage(err.message || 'Could not update.')
                  }
                }}
              />
              <span>Enable contestant sign-up</span>
            </label>
            {event.signUpEnabled && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ fontWeight: 600 }}>Entry fee ($):</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={signUpFeeInput !== '' ? signUpFeeInput : ((event.signUpFeeCents ?? 0) / 100).toFixed(2)}
                  onChange={(e) => setSignUpFeeInput(e.target.value)}
                  onBlur={async () => {
                    const val = Math.round(parseFloat(signUpFeeInput || (event.signUpFeeCents ?? 0) / 100) * 100)
                    setSignUpFeeInput('')
                    setMessage('')
                    try {
                      await updateDoc(doc(db, 'events', eventId), { signUpFeeCents: Math.max(0, val) })
                      loadEvent()
                      setMessage('Entry fee updated.')
                    } catch (err) {
                      setMessage(err.message || 'Could not update.')
                    }
                  }}
                  style={{ width: 80, ...inputStyle }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Event tickets */}
        <div style={{ marginTop: 24, padding: 16, background: '#f0fdf4', borderRadius: 8, border: '1px solid #86efac' }}>
          <h3 style={{ margin: '0 0 12px 0' }}>Event tickets</h3>
          <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: 14, marginBottom: 16 }}>
            Define ticket types (main event, Prelims Day 1, Finals, VIP). Customers buy on the store and receive QR codes by email. Use the scanner to validate at entry.
          </p>
          <form onSubmit={addPortion} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div style={{ flex: 1, minWidth: 140 }}>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, fontWeight: 600 }}>Name</label>
                <input placeholder="e.g. Main Event, Finals, VIP" value={portionForm.name} onChange={(e) => setPortionForm((p) => ({ ...p, name: e.target.value }))} required style={inputStyle} />
              </div>
              <div style={{ width: 100 }}>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, fontWeight: 600 }}>Price ($)</label>
                <input type="number" step="0.01" min="0" placeholder="25.00" value={portionForm.price} onChange={(e) => setPortionForm((p) => ({ ...p, price: e.target.value }))} required style={inputStyle} />
              </div>
              <div style={{ flex: 1, minWidth: 160 }}>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, fontWeight: 600 }}>Date/time (optional)</label>
                <input type="datetime-local" value={portionForm.dateTime} onChange={(e) => setPortionForm((p) => ({ ...p, dateTime: e.target.value }))} style={inputStyle} />
              </div>
              <div style={{ width: 80 }}>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, fontWeight: 600 }}>Capacity</label>
                <input type="number" min="0" placeholder="—" value={portionForm.capacity} onChange={(e) => setPortionForm((p) => ({ ...p, capacity: e.target.value }))} style={inputStyle} />
              </div>
              <button type="submit" disabled={saving} style={btnPrimary}>{saving ? 'Adding…' : 'Add ticket type'}</button>
            </div>
          </form>
          {ticketedPortions.length > 0 ? (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {[...ticketedPortions].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).map((p) => (
                <li key={p.id} style={{ padding: '12px 0', borderBottom: '1px solid #ddd', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <strong>{p.name}</strong> — ${((p.price || 0) / 100).toFixed(2)}
                    {p.dateTime && <span style={{ marginLeft: 8, fontSize: 13, color: 'rgba(255,255,255,0.9)' }}>{new Date(p.dateTime).toLocaleString()}</span>}
                    {p.capacity > 0 && <span style={{ marginLeft: 8, fontSize: 13, color: 'rgba(255,255,255,0.9)' }}>(max {p.capacity})</span>}
                  </div>
                  <button type="button" onClick={() => removePortion(p.id)} style={btnDanger}>Remove</button>
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0 }}>No ticket types yet. Add ticket types to sell on the store.</p>
          )}
        </div>

        {/* Merchandise */}
        <div style={{ marginTop: 24, padding: 16, background: '#f8f9fa', borderRadius: 8 }}>
          <h3 style={{ margin: '0 0 12px 0' }}>Merchandise</h3>
          <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: 14, marginBottom: 16 }}>Add products to sell on the event store. Price in dollars (e.g. 15.99).</p>
          {productEditing ? (
            <form onSubmit={updateProduct} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
              <input placeholder="Product name" value={productEditing.name} onChange={(e) => setProductEditing((p) => ({ ...p, name: e.target.value }))} required style={inputStyle} />
              <input type="number" step="0.01" min="0" placeholder="Price (e.g. 15.99)" value={productEditing.price} onChange={(e) => setProductEditing((p) => ({ ...p, price: e.target.value }))} required style={inputStyle} />
              <input placeholder="Description (optional)" value={productEditing.description || ''} onChange={(e) => setProductEditing((p) => ({ ...p, description: e.target.value }))} style={inputStyle} />
              <input placeholder="Image URL (optional)" value={productEditing.imageUrl || ''} onChange={(e) => setProductEditing((p) => ({ ...p, imageUrl: e.target.value }))} style={inputStyle} />
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" disabled={saving} style={btnPrimary}>{saving ? 'Saving…' : 'Save'}</button>
                <button type="button" onClick={() => setProductEditing(null)} style={{ ...btnPrimary, background: '#666' }}>Cancel</button>
              </div>
            </form>
          ) : (
            <form onSubmit={addProduct} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
              <input placeholder="Product name" value={productForm.name} onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))} required style={inputStyle} />
              <input type="number" step="0.01" min="0" placeholder="Price (e.g. 15.99)" value={productForm.price} onChange={(e) => setProductForm((p) => ({ ...p, price: e.target.value }))} required style={inputStyle} />
              <input placeholder="Description (optional)" value={productForm.description} onChange={(e) => setProductForm((p) => ({ ...p, description: e.target.value }))} style={inputStyle} />
              <input placeholder="Image URL (optional)" value={productForm.imageUrl} onChange={(e) => setProductForm((p) => ({ ...p, imageUrl: e.target.value }))} style={inputStyle} />
              <button type="submit" disabled={saving} style={btnPrimary}>{saving ? 'Adding…' : 'Add product'}</button>
            </form>
          )}
          {products.length > 0 ? (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {products.map((p) => (
                <li key={p.id} style={{ padding: '12px 0', borderBottom: '1px solid #eee', display: 'flex', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  {p.imageUrl && <img src={p.imageUrl} alt="" style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 8 }} />}
                  <div style={{ flex: 1, minWidth: 120 }}>
                    <strong>{p.name}</strong> — ${((p.price || 0) / 100).toFixed(2)}
                    {p.description && <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.9)', marginTop: 4 }}>{p.description}</div>}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" onClick={() => setProductEditing({ id: p.id, name: p.name, price: String((p.price || 0) / 100), description: p.description || '', imageUrl: p.imageUrl || '' })} style={{ ...btnPrimary, padding: '6px 12px', fontSize: 14 }}>Edit</button>
                    <button type="button" onClick={() => removeProduct(p.id)} style={btnDanger}>Remove</button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0 }}>No products yet. Add products to sell on the store.</p>
          )}
        </div>

        {/* Services */}
        <div style={{ marginTop: 24, padding: 16, background: '#f8f9fa', borderRadius: 8 }}>
          <h3 style={{ margin: '0 0 12px 0' }}>Services</h3>
          <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: 14, marginBottom: 16 }}>Add services (e.g. headshots, coaching). Price in dollars.</p>
          {serviceEditing ? (
            <form onSubmit={updateService} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
              <input placeholder="Service name" value={serviceEditing.name} onChange={(e) => setServiceEditing((s) => ({ ...s, name: e.target.value }))} required style={inputStyle} />
              <input type="number" step="0.01" min="0" placeholder="Price (e.g. 49.99)" value={serviceEditing.price} onChange={(e) => setServiceEditing((s) => ({ ...s, price: e.target.value }))} required style={inputStyle} />
              <input placeholder="Description (optional)" value={serviceEditing.description || ''} onChange={(e) => setServiceEditing((s) => ({ ...s, description: e.target.value }))} style={inputStyle} />
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" disabled={saving} style={btnPrimary}>{saving ? 'Saving…' : 'Save'}</button>
                <button type="button" onClick={() => setServiceEditing(null)} style={{ ...btnPrimary, background: '#666' }}>Cancel</button>
              </div>
            </form>
          ) : (
            <form onSubmit={addService} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
              <input placeholder="Service name" value={serviceForm.name} onChange={(e) => setServiceForm((s) => ({ ...s, name: e.target.value }))} required style={inputStyle} />
              <input type="number" step="0.01" min="0" placeholder="Price (e.g. 49.99)" value={serviceForm.price} onChange={(e) => setServiceForm((s) => ({ ...s, price: e.target.value }))} required style={inputStyle} />
              <input placeholder="Description (optional)" value={serviceForm.description} onChange={(e) => setServiceForm((s) => ({ ...s, description: e.target.value }))} style={inputStyle} />
              <button type="submit" disabled={saving} style={btnPrimary}>{saving ? 'Adding…' : 'Add service'}</button>
            </form>
          )}
          {services.length > 0 ? (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {services.map((s) => (
                <li key={s.id} style={{ padding: '12px 0', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 120 }}>
                    <strong>{s.name}</strong> — ${((s.price || 0) / 100).toFixed(2)}
                    {s.description && <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.9)', marginTop: 4 }}>{s.description}</div>}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" onClick={() => setServiceEditing({ id: s.id, name: s.name, price: String((s.price || 0) / 100), description: s.description || '' })} style={{ ...btnPrimary, padding: '6px 12px', fontSize: 14 }}>Edit</button>
                    <button type="button" onClick={() => removeService(s.id)} style={btnDanger}>Remove</button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0 }}>No services yet. Add services to offer on the store.</p>
          )}
        </div>
      </div>

      {message && <p style={{ padding: 12, background: message.includes('Could not') ? 'rgba(200,80,80,0.4)' : 'rgba(80,180,80,0.4)', color: '#fff', borderRadius: 12 }}>{message}</p>}

      {/* Scoring range */}
      <div style={box}>
        <h2 style={{ marginTop: 0 }}>Scoring range</h2>
        <p style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 16 }}>Set the min and max scores judges can give (e.g. 0.1 to 10.0).</p>
        <form onSubmit={saveScoringRange} style={{ display: 'flex', gap: 16, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Min score</label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="10"
              value={event.scoringMin ?? 0.1}
              onChange={(e) => setEvent({ ...event, scoringMin: e.target.value })}
              style={{ width: 100, ...inputStyle }}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Max score</label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="10"
              value={event.scoringMax ?? 10}
              onChange={(e) => setEvent({ ...event, scoringMax: e.target.value })}
              style={{ width: 100, ...inputStyle }}
            />
          </div>
          <button type="submit" disabled={saving} style={btnPrimary}>{saving ? 'Saving…' : 'Save range'}</button>
        </form>
      </div>

      {/* Divisions / Age groups */}
      <div style={box}>
        <h2 style={{ marginTop: 0 }}>Divisions / Age groups</h2>
        <p style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 16 }}>Define divisions (e.g. Teen, Miss, Ms). Assign contestants and judges to divisions.</p>
        <form onSubmit={addDivision} style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
          <input
            placeholder="e.g. Teen, Miss, Ms"
            value={divisionForm}
            onChange={(e) => setDivisionForm(e.target.value)}
            style={{ flex: 1, ...inputStyle }}
          />
          <button type="submit" disabled={saving} style={btnPrimary}>Add division</button>
        </form>
        {divisions.length === 0 ? (
          <p style={{ color: 'rgba(255,255,255,0.9)' }}>No divisions yet. Add divisions to assign contestants and judges.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {[...divisions].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).map((d, i, arr) => (
              <li key={d.id} style={{ padding: '12px 0', borderBottom: '1px solid #eee', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontWeight: 600 }}>{d.name}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 12, color: '#888' }}>Order:</span>
                    <button type="button" onClick={() => moveDivisionOrder(d.id, 'up')} disabled={i === 0} style={{ padding: '4px 8px', fontSize: 12, background: '#e0e0e0', border: 'none', borderRadius: 4, cursor: i === 0 ? 'not-allowed' : 'pointer' }}>↑</button>
                    <button type="button" onClick={() => moveDivisionOrder(d.id, 'down')} disabled={i === arr.length - 1} style={{ padding: '4px 8px', fontSize: 12, background: '#e0e0e0', border: 'none', borderRadius: 4, cursor: i === arr.length - 1 ? 'not-allowed' : 'pointer' }}>↓</button>
                    <button type="button" onClick={() => removeDivision(d.id)} style={btnDanger}>Remove</button>
                  </div>
                </div>
                {judges.length > 0 && (
                  <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
                    <strong>Judges:</strong>{' '}
                    {[...judges].sort((a, b) => (a.number || 999) - (b.number || 999)).map((j) => {
                      const cur = j.divisionIds || []
                      const inList = !cur.length || (Array.isArray(cur) && cur.includes(d.id))
                      return (
                        <label key={j.id} style={{ marginRight: 16, cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={inList}
                            onChange={(e) => {
                              const base = Array.isArray(j.divisionIds) && j.divisionIds.length > 0 ? j.divisionIds : divisions.map((x) => x.id)
                              const next = [...base]
                              if (e.target.checked) {
                                if (!next.includes(d.id)) next.push(d.id)
                              } else {
                                const i = next.indexOf(d.id)
                                if (i >= 0) next.splice(i, 1)
                              }
                              saveJudgeDivisions(j.id, next)
                            }}
                          />
                          {' '}Judge #{j.number ?? '?'}
                        </label>
                      )
                    })}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Contestants */}
      <div style={box}>
        <h2 style={{ marginTop: 0 }}>Contestants</h2>
        <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: 14, marginBottom: 16 }}>
          Upload photo or use URL.
        </p>
        <form onSubmit={addContestant} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16, alignItems: 'flex-end' }}>
          <input
            placeholder="Name"
            value={contestantForm.name}
            onChange={(e) => setContestantForm((f) => ({ ...f, name: e.target.value }))}
            required
            style={{ flex: 1, minWidth: 120, ...inputStyle }}
          />
          <input
            placeholder="Number (optional)"
            value={contestantForm.number}
            onChange={(e) => setContestantForm((f) => ({ ...f, number: e.target.value }))}
            style={{ width: 100, ...inputStyle }}
          />
          <input
            placeholder="Photo URL (paste image link)"
            value={contestantForm.photoUrl}
            onChange={(e) => setContestantForm((f) => ({ ...f, photoUrl: e.target.value }))}
            style={{ flex: 1, minWidth: 200, ...inputStyle }}
          />
          <label style={{ ...btnPrimary, padding: '10px 16px', display: 'inline-block', cursor: 'pointer' }}>
            {contestantForm.photoFile ? 'File ✓' : 'Or upload file'}
            <input
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) setContestantForm((prev) => ({ ...prev, photoFile: f }))
                e.target.value = ''
              }}
            />
          </label>
          <button type="submit" disabled={saving} style={btnPrimary}>Add contestant</button>
        </form>
        {contestants.length === 0 ? (
          <p style={{ color: 'rgba(255,255,255,0.9)', marginTop: 16 }}>No contestants yet.</p>
        ) : (
          <p style={{ marginTop: 16 }}>
            <Link to={`/director/event/${eventId}/contestants`} style={{ color: '#1a1a2e', fontWeight: 600, textDecoration: 'underline' }}>
              View contestants ({contestants.length}) →
            </Link>
          </p>
        )}
      </div>

      {/* Judges */}
      <div style={box}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
          <h2 style={{ marginTop: 0 }}>Judges</h2>
          <button
            type="button"
            onClick={() => navigate('/director/judges')}
            style={{ padding: '8px 16px', background: '#555', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 14 }}
          >
            Existing judges →
          </button>
        </div>
        <p style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 16 }}>Add judges by name. Judge numbers (Judge #1, Judge #2, etc.) are auto-generated. Use Photo URL (free) or Upload file (paid plan).</p>
        <p style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 16, fontSize: 14 }}>
          <strong>Judge stations:</strong> Use &quot;Copy station link&quot; to get a link for each judge&apos;s device. Open that link on a tablet or laptop at the judging station — no judge login required.
        </p>
        {stationLinkError && <p style={{ color: '#c00', marginBottom: 12, fontSize: 14 }}>{stationLinkError}</p>}
        <form onSubmit={addJudge} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16, alignItems: 'flex-end' }}>
          <input
            placeholder="Judge name"
            value={judgeForm.name}
            onChange={(e) => setJudgeForm((f) => ({ ...f, name: e.target.value }))}
            required
            style={{ flex: 1, minWidth: 180, ...inputStyle }}
          />
          <input
            placeholder="Photo URL (paste image link)"
            value={judgeForm.photoUrl}
            onChange={(e) => setJudgeForm((f) => ({ ...f, photoUrl: e.target.value }))}
            style={{ flex: 1, minWidth: 200, ...inputStyle }}
          />
          <label style={{ ...btnPrimary, padding: '10px 16px', display: 'inline-block', cursor: 'pointer' }}>
            {judgeForm.photoFile ? 'File ✓' : 'Or upload file'}
            <input
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) setJudgeForm((prev) => ({ ...prev, photoFile: f }))
                e.target.value = ''
              }}
            />
          </label>
          <button type="submit" disabled={saving} style={btnPrimary}>Add judge</button>
        </form>
        {judges.length === 0 ? (
          <p style={{ color: 'rgba(255,255,255,0.9)' }}>No judges yet.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {[...judges].sort((a, b) => (a.number || 999) - (b.number || 999)).map((j) => (
              <li key={j.id} style={{ padding: '12px 0', borderBottom: '1px solid #eee', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
                    {j.photoUrl ? (
                      <img src={j.photoUrl} alt="" style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: 'rgba(255,255,255,0.9)' }}>No photo</div>
                    )}
                    <span>Judge #{j.number ?? '?'} — {j.name || 'Unnamed'}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <input
                      placeholder="Paste photo URL"
                      value={photoUrlEdit[`j-${j.id}`] ?? ''}
                      onChange={(e) => setPhotoUrlEdit((p) => ({ ...p, [`j-${j.id}`]: e.target.value }))}
                      style={{ width: 180, padding: '6px 10px', fontSize: 14, border: '1px solid #ccc', borderRadius: 6 }}
                    />
                    <button type="button" onClick={() => saveJudgePhotoUrl(j.id, photoUrlEdit[`j-${j.id}`])} style={{ ...btnPrimary, padding: '6px 12px', fontSize: 14 }}>
                      Save URL
                    </button>
                  </div>
                  <input
                    id={`judge-photo-${j.id}`}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) uploadJudgePhoto(j.id, f)
                      e.target.value = ''
                    }}
                  />
                  <button type="button" onClick={() => document.getElementById(`judge-photo-${j.id}`)?.click()} disabled={uploadingId === j.id} style={{ padding: '6px 12px', fontSize: 14, background: '#555', color: '#fff', border: 'none', borderRadius: 6, cursor: uploadingId === j.id ? 'not-allowed' : 'pointer' }}>
                    {uploadingId === j.id ? 'Uploading…' : 'Upload file'}
                  </button>
                  <button type="button" onClick={() => copyStationLink(j.id)} style={{ padding: '6px 12px', fontSize: 14, background: '#1e40af', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>
                    {stationLinkCopied === j.id ? 'Copied!' : 'Copy station link'}
                  </button>
                  <button type="button" onClick={() => removeJudge(j.id)} style={btnDanger}>Remove</button>
                </div>
                </div>
                {divisions.length > 0 && (
                  <div style={{ paddingTop: 8, borderTop: '1px solid #eee', fontSize: 14 }}>
                    <strong>Divisions:</strong>{' '}
                    {divisions.map((d) => {
                      const cur = j.divisionIds
                      const inList = !cur || cur.length === 0 || (Array.isArray(cur) && cur.includes(d.id))
                      return (
                        <label key={d.id} style={{ marginRight: 12, cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={inList}
                            onChange={(e) => {
                              const base = Array.isArray(j.divisionIds) && j.divisionIds.length > 0 ? j.divisionIds : divisions.map((x) => x.id)
                              const next = [...base]
                              if (e.target.checked) {
                                if (!next.includes(d.id)) next.push(d.id)
                              } else {
                                const i = next.indexOf(d.id)
                                if (i >= 0) next.splice(i, 1)
                              }
                              saveJudgeDivisions(j.id, next)
                            }}
                          />
                          {d.name}
                        </label>
                      )
                    })}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Areas of competition */}
      <div style={box}>
        <h2 style={{ marginTop: 0 }}>Areas of competition</h2>
        <p style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 16 }}>Add areas (e.g. Evening Gown, Interview). For each area, add up to 5 scoring criteria (e.g. Poise, Stage presence).</p>
        <form onSubmit={addArea} style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
          <input
            placeholder="e.g. Evening Gown"
            value={areaForm}
            onChange={(e) => setAreaForm(e.target.value)}
            style={{ flex: 1, ...inputStyle }}
          />
          <button type="submit" disabled={saving} style={btnPrimary}>Add area</button>
        </form>
        {areas.length === 0 ? (
          <p style={{ color: 'rgba(255,255,255,0.9)' }}>No areas yet.</p>
        ) : (
          <div>
            {(() => {
              const sortedAreas = [...areas].sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
              return sortedAreas.map((area, i) => (
              <div key={area.id} style={{ marginBottom: 24, padding: 16, background: '#f8f8f8', borderRadius: 8, overflow: 'hidden', minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                  <h3 style={{ margin: 0 }}>{area.name}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 0 }}>
                    <span style={{ fontSize: 12, color: '#888' }}>Order:</span>
                    <button type="button" onClick={() => moveAreaOrder(area.id, 'up')} disabled={i === 0} style={{ padding: '4px 8px', fontSize: 12, background: '#e0e0e0', border: 'none', borderRadius: 4, cursor: i === 0 ? 'not-allowed' : 'pointer' }}>↑</button>
                    <button type="button" onClick={() => moveAreaOrder(area.id, 'down')} disabled={i === sortedAreas.length - 1} style={{ padding: '4px 8px', fontSize: 12, background: '#e0e0e0', border: 'none', borderRadius: 4, cursor: i === sortedAreas.length - 1 ? 'not-allowed' : 'pointer' }}>↓</button>
                    <label style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>Weight (0–1):</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="1"
                      value={area.weight ?? (1 / Math.max(areas.length, 1))}
                      onChange={(e) => setAreas((prev) => prev.map((a) => a.id === area.id ? { ...a, weight: e.target.value } : a))}
                      onBlur={(e) => saveAreaWeight(area.id, e.target.value)}
                      style={{ width: 70, padding: '6px 8px', fontSize: 14, border: '1px solid #ccc', borderRadius: 6 }}
                    />
                    <label style={{ fontSize: 14, cursor: 'pointer', marginLeft: 8 }}>
                      <input
                        type="checkbox"
                        checked={area.mandatory !== false}
                        onChange={() => saveAreaMandatory(area.id, true)}
                      />
                      {' '}Mandatory
                    </label>
                    <label style={{ fontSize: 14, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={area.mandatory === false}
                        onChange={() => saveAreaMandatory(area.id, false)}
                      />
                      {' '}Optional
                    </label>
                    <label style={{ fontSize: 14, cursor: 'pointer', marginLeft: 8, overflowWrap: 'break-word', wordBreak: 'break-word' }}>
                      <input
                        type="checkbox"
                        checked={area.useCriterionWeights === true}
                        onChange={(e) => saveAreaUseCriterionWeights(area.id, e.target.checked)}
                      />
                      {' '}Subcategory weights
                    </label>
                    <button type="button" onClick={() => removeArea(area.id)} style={btnDanger}>Remove area</button>
                  </div>
                </div>
                <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', marginBottom: 8 }}>
                  Criteria (max {MAX_CRITERIA_PER_AREA}){area.useCriterionWeights ? '. Weights sum to 1 — higher = more important.' : '.'}
                </p>
                <ul style={{ listStyle: 'none', padding: 0, marginBottom: 12 }}>
                  {getCriteriaList(area).map((cr, i) => (
                    <li key={i} style={{ padding: '8px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <span style={{ flex: 1, minWidth: 120 }}>{cr.name}</span>
                      {area.useCriterionWeights && (
                        <>
                          <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.9)' }}>Weight:</label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            max="1"
                            value={cr.weight}
                            onChange={(e) => setAreas((prev) => prev.map((a) => {
                              if (a.id !== area.id) return a
                              const list = getCriteriaList(a)
                              const updated = list.map((c) => c.name === cr.name ? { ...c, weight: parseFloat(e.target.value) || 0 } : c)
                              return { ...a, criteria: updated }
                            }))}
                            onBlur={(e) => saveCriterionWeight(area.id, cr.name, e.target.value)}
                            style={{ width: 60, padding: '4px 6px', fontSize: 13, border: '1px solid #ccc', borderRadius: 4 }}
                          />
                        </>
                      )}
                      <button type="button" onClick={() => removeCriterion(area.id, cr.name)} style={btnDanger}>Remove</button>
                    </li>
                  ))}
                </ul>
                {getCriteriaList(area).length < MAX_CRITERIA_PER_AREA && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      const val = criteriaForms[area.id] || ''
                      addCriterion(area.id, val)
                    }}
                    style={{ display: 'flex', gap: 8 }}
                  >
                    <input
                      placeholder="Add criterion (e.g. Content, Attire, Timing)"
                      value={criteriaForms[area.id] || ''}
                      onChange={(e) => setCriteriaForms((f) => ({ ...f, [area.id]: e.target.value }))}
                      style={{ flex: 1, ...inputStyle }}
                    />
                    <button type="submit" style={btnPrimary}>Add</button>
                  </form>
                )}
              </div>
            ))
            })()}
          </div>
        )}
      </div>

      {/* Point deductions */}
      <div style={box}>
        <h2 style={{ marginTop: 0 }}>Point deductions</h2>
        <p style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 16 }}>Apply point deductions per contestant per area. Deductions are subtracted from scores and comments are attached to results.</p>
        {contestants.length === 0 || areas.length === 0 ? (
          <p style={{ color: 'rgba(255,255,255,0.9)' }}>Add contestants and areas first.</p>
        ) : (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const { contestantId, areaId, deduction, comment } = addDeductionForm
                if (!contestantId || !areaId) return
                saveDeduction(contestantId, areaId, deduction, comment)
                setAddDeductionForm({ contestantId: '', areaId: '', deduction: '', comment: '' })
              }}
              style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 20, alignItems: 'flex-end' }}
            >
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, fontWeight: 600 }}>Contestant</label>
                <select
                  value={addDeductionForm.contestantId || ''}
                  onChange={(e) => setAddDeductionForm((f) => ({ ...f, contestantId: e.target.value }))}
                  required
                  style={{ minWidth: 160, ...inputStyle }}
                >
                  <option value="">Select…</option>
                  {contestants.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}{c.number ? ` (#${c.number})` : ''}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, fontWeight: 600 }}>Area</label>
                <select
                  value={addDeductionForm.areaId || ''}
                  onChange={(e) => setAddDeductionForm((f) => ({ ...f, areaId: e.target.value }))}
                  required
                  style={{ minWidth: 140, ...inputStyle }}
                >
                  <option value="">Select…</option>
                  {areas.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, fontWeight: 600 }}>Points</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="0"
                  value={addDeductionForm.deduction ?? ''}
                  onChange={(e) => setAddDeductionForm((f) => ({ ...f, deduction: e.target.value }))}
                  style={{ width: 80, ...inputStyle }}
                />
              </div>
              <div style={{ flex: 1, minWidth: 200 }}>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, fontWeight: 600 }}>Comment</label>
                <input
                  placeholder="Reason for deduction"
                  value={addDeductionForm.comment ?? ''}
                  onChange={(e) => setAddDeductionForm((f) => ({ ...f, comment: e.target.value }))}
                  style={{ width: '100%', ...inputStyle }}
                />
              </div>
              <button type="submit" disabled={saving} style={btnPrimary}>Save deduction</button>
            </form>
            {Object.keys(deductions).length > 0 && (
              <div style={{ marginTop: 16 }}>
                <strong style={{ display: 'block', marginBottom: 8 }}>Existing deductions</strong>
                <ul style={{ listStyle: 'none', padding: 0 }}>
                  {Object.entries(deductions).map(([key, { deduction, comment }]) => {
                    const [cid, aid] = key.split('_')
                    const c = contestants.find((x) => x.id === cid)
                    const a = areas.find((x) => x.id === aid)
                    const editing = deductionForm[key]
                    const btnSecondary = { padding: '6px 12px', background: '#f0f0f0', color: 'rgba(255,255,255,0.95)', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 }
                    return (
                      <li key={key} style={{ padding: '10px 0', borderBottom: '1px solid #eee', display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                        <span style={{ flex: '1 1 200px', fontSize: 14 }}>
                          <strong>{c?.name ?? '?'}{c?.number ? ` (#${c.number})` : ''}</strong> — {a?.name ?? '?'}: <strong>-{Number(deduction).toFixed(1)}</strong> pts
                          {comment && <span style={{ color: 'rgba(255,255,255,0.9)', marginLeft: 8 }}>— {comment}</span>}
                        </span>
                        {editing ? (
                          <>
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              placeholder="Points"
                              value={editing.deduction}
                              onChange={(e) => setDeductionForm((f) => ({ ...f, [key]: { ...editing, deduction: e.target.value } }))}
                              style={{ width: 70, padding: '6px 8px', fontSize: 14, border: '1px solid #ccc', borderRadius: 6 }}
                            />
                            <input
                              placeholder="Comment"
                              value={editing.comment}
                              onChange={(e) => setDeductionForm((f) => ({ ...f, [key]: { ...editing, comment: e.target.value } }))}
                              style={{ flex: 1, minWidth: 120, padding: '6px 8px', fontSize: 14, border: '1px solid #ccc', borderRadius: 6 }}
                            />
                            <button type="button" onClick={() => { saveDeduction(cid, aid, editing.deduction, editing.comment); setDeductionForm((f) => { const n = { ...f }; delete n[key]; return n }); loadDeductions(); }} style={{ ...btnPrimary, padding: '6px 12px', fontSize: 14 }}>Save</button>
                            <button type="button" onClick={() => setDeductionForm((f) => { const n = { ...f }; delete n[key]; return n })} style={btnSecondary}>Cancel</button>
                          </>
                        ) : (
                          <button type="button" onClick={() => setDeductionForm((f) => ({ ...f, [key]: { deduction: String(deduction), comment: comment || '' } }))} style={{ ...btnSecondary, padding: '4px 10px', fontSize: 13 }}>Edit</button>
                        )}
                        <button type="button" onClick={() => saveDeduction(cid, aid, 0, '')} style={btnDanger}>Remove</button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </>
        )}
      </div>

      <div style={box}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h2 style={{ marginTop: 0 }}>Judge scoring results</h2>
            <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0 }}>Rankings submitted by judges. Results appear here after judges finish scoring each area.</p>
          </div>
          <button type="button" onClick={() => loadAreaResults()} style={{ ...btnPrimary, padding: '8px 16px', fontSize: 14 }}>
            Refresh results
          </button>
        </div>
        {areaResults.length === 0 ? (
          <p style={{ color: 'rgba(255,255,255,0.9)' }}>No results yet. Judges must complete scoring and click &quot;Finish scoring&quot; for each area.</p>
        ) : (
          <>
            {/* Mandatory competition areas */}
            {areas.filter((a) => a.mandatory !== false).map((area) => {
              const resultsForArea = areaResults.filter((r) => r.areaId === area.id)
              if (resultsForArea.length === 0) return null
              const contestantToDivision = Object.fromEntries(contestants.map((c) => [c.id, c.divisionId ?? '_unassigned']))
              const sortedDivisions = divisions.length > 0 ? [...divisions].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)) : []
              const divsWithUnassigned = contestants.some((c) => !c.divisionId)
                ? [...sortedDivisions, { id: '_unassigned', name: 'Unassigned' }]
                : sortedDivisions
              return (
                <div key={area.id} style={{ marginBottom: 32 }}>
                  <h3 style={{ margin: '0 0 12px 0', fontSize: 18 }}>{area.name} <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.9)', fontWeight: 'normal' }}>(Mandatory)</span></h3>
                  {resultsForArea.map((res) => {
                    const byDiv = {}
                    for (const r of res.rankings || []) {
                      const divId = contestantToDivision[r.contestantId] ?? '_unassigned'
                      if (!byDiv[divId]) byDiv[divId] = []
                      byDiv[divId].push(r)
                    }
                    return (
                      <div key={res.id} style={{ marginBottom: 16, padding: 12, background: '#f8f8f8', borderRadius: 8 }}>
                        <p style={{ margin: '0 0 8px 0', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
                          From {res.judgeEmail}
                          {res.finalizedAt && (
                            <span style={{ marginLeft: 8, fontSize: 12 }}>— {new Date(res.finalizedAt).toLocaleString()}</span>
                          )}
                        </p>
                        {divisions.length === 0 ? (
                          <ol style={{ margin: 0, paddingLeft: 20 }}>
                            {(res.rankings || []).map((r, i) => (
                              <li key={r.contestantId || i} style={{ padding: '4px 0' }}>
                                <strong>#{r.rank}</strong> {r.contestantName}
                                {r.contestantNumber ? ` (#${r.contestantNumber})` : ''} — {r.totalScore} pts
                              </li>
                            ))}
                          </ol>
                        ) : (
                          divsWithUnassigned.filter((d) => (byDiv[d.id] || []).length > 0).map((div) => (
                            <div key={div.id} style={{ marginBottom: 12 }}>
                              <h4 style={{ margin: '0 0 6px 0', fontSize: 14, color: '#555' }}>{div.name}</h4>
                              <ol style={{ margin: 0, paddingLeft: 20 }}>
                                {(byDiv[div.id] || []).map((r, i) => (
                                  <li key={r.contestantId || i} style={{ padding: '2px 0' }}>
                                    <strong>#{r.rank}</strong> {r.contestantName}
                                    {r.contestantNumber ? ` (#${r.contestantNumber})` : ''} — {r.totalScore} pts
                                  </li>
                                ))}
                              </ol>
                            </div>
                          ))
                        )}
                      </div>
                    )
                  })}
                </div>
              )
            })}
            {/* Optional competition areas */}
            {areas.filter((a) => a.mandatory === false).length > 0 && (
              <div style={{ marginTop: 32, paddingTop: 24, borderTop: '2px solid #ddd' }}>
                <h3 style={{ margin: '0 0 16px 0', fontSize: 18, color: '#555' }}>Optional competition</h3>
                {areas.filter((a) => a.mandatory === false).map((area) => {
                  const resultsForArea = areaResults.filter((r) => r.areaId === area.id)
                  if (resultsForArea.length === 0) return null
                  const contestantToDivision = Object.fromEntries(contestants.map((c) => [c.id, c.divisionId ?? '_unassigned']))
                  const sortedDivisions = divisions.length > 0 ? [...divisions].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)) : []
                  const divsWithUnassigned = contestants.some((c) => !c.divisionId) ? [...sortedDivisions, { id: '_unassigned', name: 'Unassigned' }] : sortedDivisions
                  return (
                    <div key={area.id} style={{ marginBottom: 32 }}>
                      <h4 style={{ margin: '0 0 12px 0', fontSize: 16 }}>{area.name}</h4>
                      {resultsForArea.map((res) => {
                        const byDiv = {}
                        for (const r of res.rankings || []) {
                          const divId = contestantToDivision[r.contestantId] ?? '_unassigned'
                          if (!byDiv[divId]) byDiv[divId] = []
                          byDiv[divId].push(r)
                        }
                        return (
                          <div key={res.id} style={{ marginBottom: 16, padding: 12, background: '#f8f8f8', borderRadius: 8 }}>
                            <p style={{ margin: '0 0 8px 0', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
                              From {res.judgeEmail}
                              {res.finalizedAt && (
                                <span style={{ marginLeft: 8, fontSize: 12 }}>— {new Date(res.finalizedAt).toLocaleString()}</span>
                              )}
                            </p>
                            {divisions.length === 0 ? (
                              <ol style={{ margin: 0, paddingLeft: 20 }}>
                                {(res.rankings || []).map((r, i) => (
                                  <li key={r.contestantId || i} style={{ padding: '4px 0' }}>
                                    <strong>#{r.rank}</strong> {r.contestantName}
                                    {r.contestantNumber ? ` (#${r.contestantNumber})` : ''} — {r.totalScore} pts
                                  </li>
                                ))}
                              </ol>
                            ) : (
                              divsWithUnassigned.filter((d) => (byDiv[d.id] || []).length > 0).map((div) => (
                                <div key={div.id} style={{ marginBottom: 12 }}>
                                  <h4 style={{ margin: '0 0 6px 0', fontSize: 14, color: '#555' }}>{div.name}</h4>
                                  <ol style={{ margin: 0, paddingLeft: 20 }}>
                                    {(byDiv[div.id] || []).map((r, i) => (
                                      <li key={r.contestantId || i} style={{ padding: '2px 0' }}>
                                        <strong>#{r.rank}</strong> {r.contestantName}
                                        {r.contestantNumber ? ` (#${r.contestantNumber})` : ''} — {r.totalScore} pts
                                      </li>
                                    ))}
                                  </ol>
                                </div>
                              ))
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )
                })}
              </div>
            )}
            {/* Overall ranking (when we have results from all mandatory areas) */}
            {areas.length > 0 && (() => {
              const mandatoryAreaIds = new Set(areas.filter((a) => a.mandatory !== false).map((a) => a.id))
              const judgeIds = [...new Set(areaResults.map((r) => r.judgeId))]
              const judgesWithAllAreas = judgeIds.filter((jid) => {
                const submittedAreas = new Set(areaResults.filter((r) => r.judgeId === jid).map((r) => r.areaId))
                return mandatoryAreaIds.size > 0 && [...mandatoryAreaIds].every((aid) => submittedAreas.has(aid))
              })
              if (judgesWithAllAreas.length === 0) return null
              const contestantTotals = {}
              for (const c of contestants) contestantTotals[c.id] = { name: c.name, number: c.number, divisionId: c.divisionId ?? '_unassigned', sum: 0, count: 0 }
              for (const jid of judgesWithAllAreas) {
                for (const aid of mandatoryAreaIds) {
                  const res = areaResults.find((r) => r.judgeId === jid && r.areaId === aid)
                  if (res?.rankings) {
                    for (const r of res.rankings) {
                      if (contestantTotals[r.contestantId]) {
                        contestantTotals[r.contestantId].sum += r.totalScore
                        contestantTotals[r.contestantId].count += 1
                      }
                    }
                  }
                }
              }
              const overallList = Object.entries(contestantTotals)
                .filter(([, v]) => v.count > 0)
                .map(([cid, v]) => ({ contestantId: cid, ...v, avg: v.sum / v.count }))
                .sort((a, b) => b.avg - a.avg)
              if (overallList.length === 0) return null
              const sortedDivisions = divisions.length > 0 ? [...divisions].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)) : []
              const divsWithUnassigned = contestants.some((c) => !c.divisionId) ? [...sortedDivisions, { id: '_unassigned', name: 'Unassigned' }] : sortedDivisions
              const byDivision = {}
              for (const r of overallList) {
                const divId = r.divisionId ?? '_unassigned'
                if (!byDivision[divId]) byDivision[divId] = []
                byDivision[divId].push(r)
              }
              return (
                <div style={{ marginTop: 24, padding: 16, background: '#e8f4e8', borderRadius: 8 }}>
                  <h3 style={{ margin: '0 0 12px 0', fontSize: 18 }}>Overall (combined mandatory areas)</h3>
                  <p style={{ margin: '0 0 16px 0', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
                    Average score across {judgesWithAllAreas.length} judge{judgesWithAllAreas.length > 1 ? 's' : ''} who completed all mandatory areas
                  </p>
                  {divisions.length === 0 ? (
                    <ol style={{ margin: 0, paddingLeft: 20 }}>
                      {overallList.map((r, i) => (
                        <li key={r.contestantId} style={{ padding: '4px 0' }}>
                          <strong>#{i + 1}</strong> {r.name}
                          {r.number ? ` (#${r.number})` : ''} — {r.avg.toFixed(2)} pts avg
                        </li>
                      ))}
                    </ol>
                  ) : (
                    divsWithUnassigned.filter((d) => (byDivision[d.id] || []).length > 0).map((div) => (
                      <div key={div.id} style={{ marginBottom: 16 }}>
                        <h4 style={{ margin: '0 0 8px 0', fontSize: 16, color: 'rgba(255,255,255,0.95)' }}>{div.name}</h4>
                        <ol style={{ margin: 0, paddingLeft: 20 }}>
                          {(byDivision[div.id] || []).map((r, i) => (
                            <li key={r.contestantId} style={{ padding: '4px 0' }}>
                              <strong>#{i + 1}</strong> {r.name}
                              {r.number ? ` (#${r.number})` : ''} — {r.avg.toFixed(2)} pts avg
                            </li>
                          ))}
                        </ol>
                      </div>
                    ))
                  )}
                </div>
              )
            })()}
          </>
        )}
      </div>

      <button
        onClick={() => signOut(auth)}
        style={{ marginTop: 24, padding: '10px 20px', background: '#666', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}
      >
        Sign out
      </button>
    </div>
  )
}
