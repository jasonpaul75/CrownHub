import { useContext, useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  doc, getDoc, getDocs, collection, updateDoc, deleteDoc, setDoc,
} from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { auth, db, storage } from '../firebase'
import { useDirectorContext } from '../DirectorContext'
import { DirectorUpgradePrompt } from './DirectorPaywall'
import { EventDetailContext } from '../EventDetailContext'
import { useToast } from '../context/ToastContext'
import SkeletonLoader from '../components/SkeletonLoader'
import ConfirmDialog from '../components/ConfirmDialog'
import ContestantImport from '../components/ContestantImport'
import { cardGlass } from '../theme'
import { logDirectorAction } from '../lib/auditLog'
import { deleteContestantRelatedData } from '../lib/contestantCleanup'
import {
  buildAreaIdsAfterOptionalToggle,
  normalizeContestantAreaIds,
} from '../lib/contestantAreaIds'

const btnPrimary = { padding: '10px 20px', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }
const btnDanger = { padding: '6px 12px', background: '#c00', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 }
const box = { padding: 24, marginBottom: 24, ...cardGlass, borderRadius: 20 }
const inputStyle = { padding: 10, fontSize: 14, border: '1px solid #ccc', borderRadius: 8 }

export default function EventContestants() {
  const { eventId: paramEventId } = useParams()
  const navigate = useNavigate()
  const { hasEventAccess } = useDirectorContext()
  const ctx = useContext(EventDetailContext)
  const eventId = ctx?.eventId || paramEventId
  const event = ctx?.event ?? null
  const [contestants, setContestants] = useState([])
  const [areas, setAreas] = useState([])
  const [divisions, setDivisions] = useState([])
  const [supremeDivisions, setSupremeDivisions] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [photoUrlEdit, setPhotoUrlEdit] = useState({})
  const [uploadingId, setUploadingId] = useState(null)
  const [contestantRenameId, setContestantRenameId] = useState(null)
  const [contestantRenameValue, setContestantRenameValue] = useState('')
  const [contestantRenameNumber, setContestantRenameNumber] = useState('')
  const [linkEditId, setLinkEditId] = useState(null)
  const [linkEditValue, setLinkEditValue] = useState('')
  const [contestantToRemove, setContestantToRemove] = useState(null)
  const [areaAssignmentSavingId, setAreaAssignmentSavingId] = useState(null)
  const [showImport, setShowImport] = useState(false)
  const [searchContestants, setSearchContestants] = useState('')
  const filterList = (list, q, getText) =>
    !q?.trim() ? list : list.filter((x) => (getText(x) || '').toLowerCase().includes(q.trim().toLowerCase()))

  const { showToast } = useToast()

  useEffect(() => {
    if (!eventId) return
    async function load() {
      try {
        const [contestantsSnap, areasSnap, divisionsSnap, supremeSnap] = await Promise.all([
          getDocs(collection(db, 'events', eventId, 'contestants')),
          getDocs(collection(db, 'events', eventId, 'areas')),
          getDocs(collection(db, 'events', eventId, 'divisions')),
          getDocs(collection(db, 'events', eventId, 'supremeDivisions')),
        ])
        setContestants(contestantsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setAreas(areasSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setDivisions(divisionsSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setSupremeDivisions(supremeSnap.docs.map((d) => ({ id: d.id, ...d.data() })))
      } catch (e) {
        console.error(e)
      }
      setLoading(false)
    }
    load()
  }, [eventId])

  async function loadContestants() {
    if (!eventId) return
    const snap = await getDocs(collection(db, 'events', eventId, 'contestants'))
    setContestants(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
  }

  async function uploadHeadshot(id, file) {
    const ext = file.name.split('.').pop() || 'jpg'
    const path = `events/${eventId}/contestants/${id}/headshot.${ext}`
    const storageRef = ref(storage, path)
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Upload timed out.')), 25000))
    await Promise.race([uploadBytes(storageRef, file), timeout])
    return getDownloadURL(storageRef)
  }

  async function saveContestantAreasAndDivision(contestantId, areaIds, divisionId, supreme) {
    setMessage('')
    const mandatoryAreaIds = areas.filter((a) => a.mandatory !== false).map((a) => a.id)
    const optionalAreaIds = areas.filter((a) => a.mandatory === false).map((a) => a.id)
    const normalized = normalizeContestantAreaIds(areaIds, mandatoryAreaIds, optionalAreaIds)
    setAreaAssignmentSavingId(contestantId)
    try {
      const updates = {
        areaIds: normalized,
        divisionId: divisionId || null,
      }
      if (supreme !== undefined) updates.supreme = !!supreme
      await updateDoc(doc(db, 'events', eventId, 'contestants', contestantId), updates)
      const c = contestants.find((x) => x.id === contestantId)
      await logDirectorAction(eventId, 'contestant_update', {
        contestantId,
        contestantName: c?.name,
        areaIds: normalized,
        divisionId,
        supreme: supreme !== undefined ? !!supreme : undefined,
      })
      await loadContestants()
      showToast('Assignment saved.')
    } catch (err) {
      const msg = err.message || 'Could not save.'
      setMessage(msg)
      showToast(msg, { type: 'error' })
    } finally {
      setAreaAssignmentSavingId(null)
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

  async function saveContestantNameAndNumber(contestantId, name, numberRaw) {
    const trimmed = (name || '').trim()
    if (!trimmed) return
    const numberTrim = (numberRaw || '').trim()
    const numberVal = numberTrim || null
    setMessage('')
    try {
      await updateDoc(doc(db, 'events', eventId, 'contestants', contestantId), {
        name: trimmed,
        number: numberVal,
      })
      setContestantRenameId(null)
      setContestantRenameValue('')
      setContestantRenameNumber('')
      loadContestants()
      showToast('Contestant updated.')
    } catch (err) {
      setMessage(err.message || 'Could not update contestant.')
    }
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

  async function uploadContestantPhoto(contestantId, file) {
    setUploadingId(contestantId)
    setMessage('')
    try {
      const url = await uploadHeadshot(contestantId, file)
      await updateDoc(doc(db, 'events', eventId, 'contestants', contestantId), { photoUrl: url })
      loadContestants()
      showToast('Photo uploaded.')
    } catch (err) {
      setMessage(err.message || 'Could not upload.')
    } finally {
      setUploadingId(null)
    }
  }

  async function saveContestantLinkedUser(contestantId, usernameOrEmpty) {
    setMessage('')
    try {
      if (!usernameOrEmpty || !usernameOrEmpty.trim()) {
        await updateDoc(doc(db, 'events', eventId, 'contestants', contestantId), { linkedUserId: null, linkedUsername: null })
        setLinkEditId(null)
        setLinkEditValue('')
        loadContestants()
        showToast('Link removed.')
        return
      }
      const username = usernameOrEmpty.trim().replace(/^@/, '').toLowerCase().replace(/\s/g, '')
      const key = username
      const snap = await getDoc(doc(db, 'usernames', key))
      if (!snap.exists()) {
        setMessage('User @' + username + ' not found.')
        return
      }
      const userId = snap.data().userId
      await updateDoc(doc(db, 'events', eventId, 'contestants', contestantId), { linkedUserId: userId, linkedUsername: username })
      setLinkEditId(null)
      setLinkEditValue('')
      loadContestants()
      showToast('Linked to Crown Hub user.')
    } catch (err) {
      setMessage(err.message || 'Could not link.')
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
    } finally {
      setContestantToRemove(null)
    }
  }

  async function moveContestantOrder(contestantId, direction) {
    const c = contestants.find((x) => x.id === contestantId)
    if (!c) return
    const groupKey = c.divisionId ?? '_unassigned'
    const list = groupKey === '_unassigned'
      ? contestants.filter((x) => !x.divisionId)
      : contestants.filter((x) => x.divisionId === groupKey)
    const sorted = [...list].sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    const idx = sorted.findIndex((x) => x.id === contestantId)
    if (idx < 0) return
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1
    if (swapIdx < 0 || swapIdx >= sorted.length) return
    setMessage('')
    try {
      const [a, b] = [sorted[idx], sorted[swapIdx]]
      await Promise.all([
        updateDoc(doc(db, 'events', eventId, 'contestants', a.id), { order: swapIdx }),
        updateDoc(doc(db, 'events', eventId, 'contestants', b.id), { order: idx }),
      ])
      loadContestants()
      showToast('Order updated.')
    } catch (err) {
      setMessage(err.message || 'Could not update order.')
    }
  }

  if (loading) return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 800, margin: '0 auto', color: '#fff' }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}><div className="ch-skeleton" style={{ height: 40, width: 140, borderRadius: 8 }} /><div className="ch-skeleton" style={{ height: 40, width: 120, borderRadius: 8 }} /></div>
      <div style={{ ...box, padding: 24 }}>
        <SkeletonLoader variant="list" lines={5} />
        <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2, 3, 4].map((i) => <div key={i} className="ch-skeleton" style={{ height: 72, borderRadius: 12 }} />)}
        </div>
      </div>
    </div>
  )
  if (!event) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>Event not found.</div>
  if (auth.currentUser?.uid !== event.directorId) {
    return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>You don&apos;t have access to this event.</div>
  }
  if (!hasEventAccess) return <DirectorUpgradePrompt />

  const btnSecondary = { padding: '8px 16px', background: 'rgba(255,255,255,0.9)', color: '#1a1a2e', border: '1px solid rgba(201,162,39,0.4)', borderRadius: 8, cursor: 'pointer', fontWeight: 500 }

  const optionalAreas = areas.filter((a) => a.mandatory === false).sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
  const mandatoryAreaIds = areas.filter((a) => a.mandatory !== false).map((a) => a.id)
  const optionalAreaIds = optionalAreas.map((a) => a.id)
  const filteredContestants = filterList(contestants, searchContestants, (c) => `${c.name || ''} ${c.number || ''}`.trim())
  const unassigned = filteredContestants.filter((c) => !c.divisionId)
  function sortByNumberThenOrder(list) {
    return [...list].sort((a, b) => {
      const na = a.number != null && a.number !== '' ? Number(a.number) : null
      const nb = b.number != null && b.number !== '' ? Number(b.number) : null
      if (na != null && nb != null) return na - nb
      if (na != null) return -1
      if (nb != null) return 1
      return (a.order ?? 999) - (b.order ?? 999) || (a.name || '').localeCompare(b.name || '')
    })
  }

  let byDivision
  if (divisions.length === 0) {
    byDivision = [{ division: { id: '_all', name: 'All contestants' }, contestants: sortByNumberThenOrder(filteredContestants) }]
  } else {
    const sortedDivisions = [...divisions].sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    byDivision = sortedDivisions.map((d) => ({
      division: d,
      contestants: sortByNumberThenOrder(filteredContestants.filter((c) => c.divisionId === d.id)),
    }))
    if (unassigned.length > 0) {
      byDivision.unshift({ division: { id: '_unassigned', name: 'Unassigned' }, contestants: sortByNumberThenOrder(unassigned) })
    }
  }

  return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 800, margin: '0 auto', color: '#fff', width: '100%' }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        <button onClick={() => navigate(`/director/event/${eventId}`)} style={btnSecondary}>← Back to event</button>
        <button onClick={() => navigate('/director')} style={btnSecondary}>Back to events</button>
      </div>

      <div style={box}>
        <h2 style={{ marginTop: 0, color: '#fff' }}>Contestants</h2>
        <p style={{ color: 'rgba(255,255,255,0.95)', marginBottom: 16 }}>
          <Link to={`/director/event/${eventId}`} style={{ color: 'var(--ch-gold-light)', textDecoration: 'underline' }}>Add contestants</Link> on the event page.
          {' '}
          <button type="button" onClick={() => setShowImport((v) => !v)} style={{ ...btnPrimary, padding: '8px 16px' }}>{showImport ? 'Hide import' : 'Import CSV'}</button>
        </p>
        {showImport && (
          <ContestantImport
            eventId={eventId}
            areas={areas}
            divisions={divisions}
            contestants={contestants}
            onImported={loadContestants}
            onClose={() => setShowImport(false)}
          />
        )}
        {message && <p style={{ padding: 12, background: 'rgba(200,80,80,0.4)', color: '#fff', borderRadius: 12, marginBottom: 16 }}>{message}</p>}
        {contestants.length > 5 && (
          <input
            type="search"
            placeholder="Filter contestants by name or number…"
            value={searchContestants}
            onChange={(e) => setSearchContestants(e.target.value)}
            style={{ width: '100%', marginBottom: 16, ...inputStyle }}
          />
        )}
        {contestants.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', background: 'rgba(255,255,255,0.05)', borderRadius: 16, border: '1px dashed rgba(201,162,39,0.4)' }}>
            <p style={{ margin: '0 0 12px 0', fontSize: 18, fontWeight: 600, color: 'rgba(255,255,255,0.95)' }}>No contestants yet</p>
            <p style={{ margin: '0 0 20px 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>Add contestants on the event page to get started with judging and scoring.</p>
            <Link to={`/director/event/${eventId}`} style={{ display: 'inline-block', padding: '12px 24px', background: 'var(--ch-gold)', color: '#1a1428', borderRadius: 10, fontWeight: 600, textDecoration: 'none' }}>Add contestants</Link>
          </div>
        ) : (
          <div>
            {byDivision.map(({ division, contestants: list }) => (
              <div key={division.id} style={{ marginBottom: 24 }}>
                <h3 style={{ margin: '0 0 12px 0', fontSize: 16, color: '#fff' }}>{division.name}</h3>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {list.map((c, i) => (
                    <li key={c.id} style={{ padding: 16, marginBottom: 24, background: 'rgba(255,255,255,0.95)', color: '#1a1a2e', border: '1px solid rgba(201,162,39,0.3)', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <button type="button" onClick={() => moveContestantOrder(c.id, 'up')} disabled={i === 0} style={{ padding: '2px 6px', fontSize: 11, background: '#e0e0e0', color: '#333', border: 'none', borderRadius: 4, cursor: i === 0 ? 'not-allowed' : 'pointer', opacity: i === 0 ? 0.5 : 1 }}>↑</button>
                          <button type="button" onClick={() => moveContestantOrder(c.id, 'down')} disabled={i === list.length - 1} style={{ padding: '2px 6px', fontSize: 11, background: '#e0e0e0', color: '#333', border: 'none', borderRadius: 4, cursor: i === list.length - 1 ? 'not-allowed' : 'pointer', opacity: i === list.length - 1 ? 0.5 : 1 }}>↓</button>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
                        {c.photoUrl ? (
                          <img src={c.photoUrl} alt="" style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover' }} />
                        ) : (
                          <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: 'rgba(255,255,255,0.9)' }}>No photo</div>
                        )}
                        {contestantRenameId === c.id ? (
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                            <input
                              value={contestantRenameValue}
                              onChange={(e) => setContestantRenameValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  const trimmed = contestantRenameValue.trim()
                                  if (trimmed) saveContestantNameAndNumber(c.id, trimmed, contestantRenameNumber)
                                }
                                if (e.key === 'Escape') {
                                  setContestantRenameId(null)
                                  setContestantRenameValue('')
                                  setContestantRenameNumber('')
                                }
                              }}
                              autoFocus
                              style={{ padding: '6px 10px', fontSize: 14, border: '1px solid #ccc', borderRadius: 6, minWidth: 140 }}
                              placeholder="Contestant name"
                            />
                            <input
                              value={contestantRenameNumber}
                              onChange={(e) => setContestantRenameNumber(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  const trimmed = contestantRenameValue.trim()
                                  if (trimmed) saveContestantNameAndNumber(c.id, trimmed, contestantRenameNumber)
                                }
                                if (e.key === 'Escape') {
                                  setContestantRenameId(null)
                                  setContestantRenameValue('')
                                  setContestantRenameNumber('')
                                }
                              }}
                              style={{ width: 100, padding: '6px 10px', fontSize: 14, border: '1px solid #ccc', borderRadius: 6 }}
                              placeholder="Number (optional)"
                              aria-label="Contestant number (optional)"
                            />
                            <button type="button" onClick={() => saveContestantNameAndNumber(c.id, contestantRenameValue, contestantRenameNumber)} disabled={!contestantRenameValue.trim()} style={{ ...btnPrimary, padding: '6px 12px', fontSize: 14 }}>Save</button>
                            <button type="button" onClick={() => { setContestantRenameId(null); setContestantRenameValue(''); setContestantRenameNumber(''); }} style={{ padding: '6px 12px', background: '#e0e0e0', color: '#333', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 }}>Cancel</button>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ color: '#1a1a2e', fontWeight: 500 }}>{c.name}{c.number ? ` (#${c.number})` : ''}</span>
                            <button type="button" onClick={() => { setContestantRenameId(c.id); setContestantRenameValue(c.name || ''); setContestantRenameNumber(c.number != null && c.number !== '' ? String(c.number) : ''); }} style={{ padding: '4px 10px', fontSize: 12, background: '#555', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>Edit name & number</button>
                          </div>
                        )}
                        </div>
                      </div>
                      {(optionalAreas.length > 0 || divisions.length > 0 || (supremeDivisions.length > 0 && c.divisionId && supremeDivisions.some((sd) => (sd.divisionIds || []).includes(c.divisionId)))) && (
                        <div style={{ fontSize: 14, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, marginLeft: 'auto', color: '#1a1a2e', minWidth: 0, flex: '1 1 200px' }}>
                          {optionalAreas.length > 0 && (
                            <p style={{ margin: 0, fontSize: 12, color: '#555', textAlign: 'right', lineHeight: 1.35 }}>
                              Optional areas are off by default. Check to add a competition.
                            </p>
                          )}
                          {divisions.length > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#1a1a2e' }}>
                              <strong>Division:</strong>
                              <select
                                value={c.divisionId || ''}
                                disabled={areaAssignmentSavingId === c.id}
                                onChange={(e) => {
                                  const effective = normalizeContestantAreaIds(c.areaIds, mandatoryAreaIds, optionalAreaIds)
                                  saveContestantAreasAndDivision(c.id, effective, e.target.value || null)
                                }}
                                style={{ padding: '4px 8px', fontSize: 14, border: '1px solid #ccc', borderRadius: 6 }}
                              >
                                <option value="">—</option>
                                {[...divisions].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).map((d) => (
                                  <option key={d.id} value={d.id}>{d.name}</option>
                                ))}
                              </select>
                            </div>
                          )}
                          {optionalAreas.map((a) => {
                            const effectiveIds = normalizeContestantAreaIds(c.areaIds, mandatoryAreaIds, optionalAreaIds)
                            const inList = effectiveIds.includes(a.id)
                            const saving = areaAssignmentSavingId === c.id
                            return (
                              <label
                                key={a.id}
                                style={{
                                  cursor: saving ? 'wait' : 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  opacity: saving ? 0.65 : 1,
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={inList}
                                  disabled={saving}
                                  onChange={(e) => {
                                    const next = buildAreaIdsAfterOptionalToggle(
                                      c.areaIds,
                                      a.id,
                                      e.target.checked,
                                      mandatoryAreaIds,
                                      optionalAreaIds
                                    )
                                    saveContestantAreasAndDivision(c.id, next, c.divisionId)
                                  }}
                                />
                                {a.name}
                              </label>
                            )
                          })}
                          {supremeDivisions.length > 0 && c.divisionId && supremeDivisions.some((sd) => (sd.divisionIds || []).includes(c.divisionId)) && (
                            <label style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                              <input
                                type="checkbox"
                                checked={!!c.supreme}
                                onChange={(e) => saveContestantSupreme(c.id, e.target.checked)}
                              />
                              Supreme
                            </label>
                          )}
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <input
                            placeholder="Photo URL"
                            value={photoUrlEdit[`c-${c.id}`] ?? ''}
                            onChange={(e) => setPhotoUrlEdit((p) => ({ ...p, [`c-${c.id}`]: e.target.value }))}
                            style={{ width: 140, padding: '6px 10px', fontSize: 14, border: '1px solid #ccc', borderRadius: 6 }}
                          />
                          <button type="button" onClick={() => saveContestantPhotoUrl(c.id, photoUrlEdit[`c-${c.id}`])} style={{ ...btnPrimary, padding: '6px 12px', fontSize: 14 }}>
                            Save URL
                          </button>
                        </div>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}>
                          {c.linkedUserId ? (
                            <>
                              <span style={{ color: '#1a1a2e' }}>Linked: @{c.linkedUsername || 'user'}</span>
                              <button type="button" onClick={() => saveContestantLinkedUser(c.id, '')} style={{ padding: '4px 10px', fontSize: 12, background: '#777', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>Unlink</button>
                            </>
                          ) : linkEditId === c.id ? (
                            <>
                              <input
                                value={linkEditValue}
                                onChange={(e) => setLinkEditValue(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') saveContestantLinkedUser(c.id, linkEditValue)
                                  if (e.key === 'Escape') { setLinkEditId(null); setLinkEditValue(''); }
                                }}
                                placeholder="@username"
                                autoFocus
                                style={{ width: 100, padding: '4px 8px', fontSize: 13, border: '1px solid #ccc', borderRadius: 6 }}
                              />
                              <button type="button" onClick={() => saveContestantLinkedUser(c.id, linkEditValue)} disabled={!linkEditValue.trim()} style={{ ...btnPrimary, padding: '4px 10px', fontSize: 12 }}>Save</button>
                              <button type="button" onClick={() => { setLinkEditId(null); setLinkEditValue(''); }} style={{ padding: '4px 10px', fontSize: 12, background: '#e0e0e0', color: '#333', border: 'none', borderRadius: 6, cursor: 'pointer' }}>Cancel</button>
                            </>
                          ) : (
                            <button type="button" onClick={() => { setLinkEditId(c.id); setLinkEditValue(''); }} style={{ padding: '4px 10px', fontSize: 12, background: '#555', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}>Link user</button>
                          )}
                        </div>
                        <input
                          id={`contestant-photo-${c.id}`}
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            const f = e.target.files?.[0]
                            if (f) uploadContestantPhoto(c.id, f)
                            e.target.value = ''
                          }}
                        />
                        <button type="button" onClick={() => document.getElementById(`contestant-photo-${c.id}`)?.click()} disabled={uploadingId === c.id} style={{ padding: '6px 12px', fontSize: 14, background: '#555', color: '#fff', border: 'none', borderRadius: 6, cursor: uploadingId === c.id ? 'not-allowed' : 'pointer' }}>
                          {uploadingId === c.id ? 'Uploading…' : 'Upload'}
                        </button>
                        <button type="button" onClick={() => setContestantToRemove(c)} style={btnDanger}>Remove</button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
      <ConfirmDialog
        open={!!contestantToRemove}
        title="Remove contestant?"
        message={contestantToRemove
          ? `Remove ${contestantToRemove.name || 'this contestant'}? Any saved scores, deductions, and result entries for them will also be deleted.`
          : ''}
        confirmLabel="Remove"
        onConfirm={() => contestantToRemove && removeContestant(contestantToRemove.id)}
        onCancel={() => setContestantToRemove(null)}
      />
    </div>
  )
}
