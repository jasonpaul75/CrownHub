/**
 * Admin-only: create or edit a single judge score document (criterion breakdown).
 * Used when judges finalized an area but raw score rows were never written to Firestore.
 */
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { cardGlass } from '../theme'
import { getCriteriaList } from '../criteriaUtils'
import { buildJudgeScorePayload, judgeScoreDocId } from '../lib/judgeScoreFirestore'

const box = { padding: 24, ...cardGlass, borderRadius: 20, marginBottom: 24 }

/** Score docs use Firebase Auth UID when the judge profile is linked; otherwise the judge roster doc id (station judging). */
function scoreJudgeFirestoreId(judgeRow) {
  const uid = judgeRow?.userId && String(judgeRow.userId).trim()
  return uid || judgeRow?.id || ''
}

/** Firestore may return numeric fields as number or string; never call `.localeCompare` on a raw number. */
function compareJudgeRows(a, b) {
  const na = typeof a.number === 'number' && Number.isFinite(a.number) ? a.number : parseFloat(String(a.number ?? '').trim())
  const nb = typeof b.number === 'number' && Number.isFinite(b.number) ? b.number : parseFloat(String(b.number ?? '').trim())
  const da = Number.isFinite(na) ? na : 9999
  const db = Number.isFinite(nb) ? nb : 9999
  if (da !== db) return da - db
  return String(a.name ?? '').localeCompare(String(b.name ?? ''), undefined, { sensitivity: 'base' })
}

export default function AdminEventJudgeScores() {
  const { eventId } = useParams()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [event, setEvent] = useState(null)
  const [judges, setJudges] = useState([])
  const [contestants, setContestants] = useState([])
  const [areas, setAreas] = useState([])

  const [selectedJudgeId, setSelectedJudgeId] = useState('')
  const [selectedAreaId, setSelectedAreaId] = useState('')
  const [selectedContestantId, setSelectedContestantId] = useState('')

  const [comment, setComment] = useState('')
  /** { [criterionName]: numeric string | number } */
  const [criterionValues, setCriterionValues] = useState({})
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')

  useEffect(() => {
    if (!eventId) return
    async function load() {
      setLoadError('')
      setLoading(true)
      try {
        const eventRef = doc(db, 'events', eventId)
        const eventSnap = await getDoc(eventRef)
        if (!eventSnap.exists()) {
          setEvent(null)
          setLoading(false)
          return
        }
        setEvent({ id: eventSnap.id, ...eventSnap.data() })

        const [judgesSnap, contestantsSnap, areasSnap] = await Promise.all([
          getDocs(collection(db, 'events', eventId, 'judges')),
          getDocs(collection(db, 'events', eventId, 'contestants')),
          getDocs(collection(db, 'events', eventId, 'areas')),
        ])
        const jRows = judgesSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        const cRows = contestantsSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        const aRows = areasSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        jRows.sort(compareJudgeRows)
        cRows.sort((a, b) => {
          const na = a.number != null && a.number !== '' ? Number(a.number) : 999
          const nb = b.number != null && b.number !== '' ? Number(b.number) : 999
          if (na !== nb) return na - nb
          return String(a.name ?? '').localeCompare(String(b.name ?? ''), undefined, { sensitivity: 'base' })
        })
        aRows.sort((a, b) => (a.order ?? 999) - (b.order ?? 999))

        setJudges(jRows)
        setContestants(cRows)
        setAreas(aRows)
        setSelectedJudgeId(jRows[0]?.id || '')
        setSelectedAreaId(aRows[0]?.id || '')
        setSelectedContestantId(cRows[0]?.id || '')
      } catch (e) {
        setLoadError(e?.message || 'Could not load event.')
      }
      setLoading(false)
    }
    load()
  }, [eventId])

  const selectedJudge = judges.find((j) => j.id === selectedJudgeId)
  const selectedArea = areas.find((a) => a.id === selectedAreaId)
  const selectedContestant = contestants.find((c) => c.id === selectedContestantId)

  const minScore = parseFloat(event?.scoringMin) || 0.1
  const maxScore = parseFloat(event?.scoringMax) || 10

  const criteria = useMemo(() => (selectedArea ? getCriteriaList(selectedArea) : []), [selectedArea])

  useEffect(() => {
    if (!eventId || !selectedJudge || !selectedArea || !selectedContestant) return
    const jid = scoreJudgeFirestoreId(selectedJudge)
    if (!jid) return

    let cancelled = false
    async function loadDoc() {
      const docId = judgeScoreDocId(jid, selectedContestant.id, selectedArea.id)
      const snap = await getDoc(doc(db, 'events', eventId, 'scores', docId))
      if (cancelled) return
      const vals = {}
      const list = getCriteriaList(selectedArea)
      const existingScores = snap.exists() ? (snap.data().scores || {}) : {}
      for (const cr of list) {
        const v = existingScores[cr.name]
        vals[cr.name] = v != null && String(v).trim() !== '' ? Number(v) : minScore
      }
      setCriterionValues(vals)
      setComment(snap.exists() && snap.data().comment ? String(snap.data().comment) : '')
    }
    loadDoc()
    return () => { cancelled = true }
  }, [eventId, selectedJudge, selectedArea, selectedContestant, minScore])

  async function handleSave() {
    setSaveMsg('')
    if (!eventId || !selectedJudge || !selectedArea || !selectedContestant) {
      setSaveMsg('Pick a judge, area, and contestant.')
      return
    }
    const jid = scoreJudgeFirestoreId(selectedJudge)
    if (!jid) return
    const list = getCriteriaList(selectedArea)
    if (!list.length) {
      setSaveMsg('This area has no scoring criteria.')
      return
    }
    const sanitized = {}
    for (const cr of list) {
      let v = criterionValues[cr.name]
      v = typeof v === 'number' ? v : parseFloat(String(v ?? minScore))
      if (!Number.isFinite(v)) v = minScore
      sanitized[cr.name] = Math.min(maxScore, Math.max(minScore, v))
    }
    const judgeEmailLower = (selectedJudge.email || '').toLowerCase() || null
    const key = `${selectedContestant.id}_${selectedArea.id}`
    const scoresState = { [key]: sanitized }
    const commentsState = { [key]: comment }

    const docId = judgeScoreDocId(jid, selectedContestant.id, selectedArea.id)
    const ref = doc(db, 'events', eventId, 'scores', docId)
    const payload = buildJudgeScorePayload({
      contestantId: selectedContestant.id,
      areaId: selectedArea.id,
      area: selectedArea,
      judgeId: jid,
      judgeEmail: judgeEmailLower,
      scoresState,
      commentsState,
      minScore,
    })

    setSaving(true)
    try {
      await setDoc(ref, payload)
      setSaveMsg('Saved. Ask the director to open Scores and run “Refresh results from raw scores” so totals match.')
    } catch (e) {
      setSaveMsg(e?.message || 'Could not save.')
    }
    setSaving(false)
  }

  if (loading) return <div style={{ padding: 24, color: '#fff' }}>Loading event…</div>
  if (loadError) return <div style={{ padding: 24, color: '#ffb3b3' }}>{loadError}</div>
  if (!event) return <div style={{ padding: 24, color: '#fff' }}>Event not found.</div>

  return (
    <div style={{ maxWidth: 640, color: '#fff' }}>
      <div style={{ marginBottom: 24 }}>
        <Link to="/admin#events" style={{ color: '#e8d48b' }}>← Back to admin</Link>
      </div>
      <h1 style={{ marginTop: 0, fontSize: 22 }}>Fix judge scores</h1>
      <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: 14, lineHeight: 1.5 }}>
        Event: <strong>{event.name}</strong> ({eventId}). Use this when contestant score sheets are missing a judge’s row for an area
        (usually because scores were never written to Firestore before the area was finalized). After saving, the director should run
        <strong> Scores → Refresh results from raw scores</strong> so overall results match the fixed breakdown.
      </p>

      <div style={box}>
        <label style={{ display: 'block', fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Judge</label>
        <select
          value={selectedJudgeId}
          onChange={(e) => setSelectedJudgeId(e.target.value)}
          style={{ width: '100%', padding: 10, borderRadius: 8, marginBottom: 16 }}
        >
          {judges.map((j) => (
            <option key={j.id} value={j.id}>
              {j.name || j.email || j.id} (#{j.number ?? '—'}) {j.userId ? `· linked UID` : '· roster id only'}
            </option>
          ))}
        </select>

        <label style={{ display: 'block', fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Area</label>
        <select
          value={selectedAreaId}
          onChange={(e) => setSelectedAreaId(e.target.value)}
          style={{ width: '100%', padding: 10, borderRadius: 8, marginBottom: 16 }}
        >
          {areas.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>

        <label style={{ display: 'block', fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Contestant</label>
        <select
          value={selectedContestantId}
          onChange={(e) => setSelectedContestantId(e.target.value)}
          style={{ width: '100%', padding: 10, borderRadius: 8, marginBottom: 16 }}
        >
          {contestants.map((c) => (
            <option key={c.id} value={c.id}>
              #{c.number ?? '?'} — {c.name || c.id}
            </option>
          ))}
        </select>

        {!selectedJudge || !scoreJudgeFirestoreId(selectedJudge) ? (
          <p style={{ color: '#ffb3b3' }}>Judge row invalid.</p>
        ) : criteria.length === 0 ? (
          <p>This area has no criteria configured.</p>
        ) : (
          <>
            <p style={{ fontSize: 13, opacity: 0.85 }}>
              Firestore judge key: <code style={{ wordBreak: 'break-all', color: '#e8d48b' }}>{scoreJudgeFirestoreId(selectedJudge)}</code>
            </p>
            {criteria.map((cr) => (
              <div key={cr.name} style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 14, marginBottom: 6 }}>{cr.name}</label>
                <input
                  type="number"
                  step={0.01}
                  min={minScore}
                  max={maxScore}
                  value={criterionValues[cr.name] ?? minScore}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value)
                    setCriterionValues((prev) => ({
                      ...prev,
                      [cr.name]: Number.isFinite(v) ? v : prev[cr.name] ?? minScore,
                    }))
                  }}
                  style={{ width: '100%', padding: 10, borderRadius: 8 }}
                />
              </div>
            ))}
            <label style={{ display: 'block', fontSize: 14, marginBottom: 6 }}>Comment (optional)</label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              style={{ width: '100%', padding: 10, borderRadius: 8, marginBottom: 16 }}
            />
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving}
              style={{ padding: '12px 24px', background: '#c9a227', color: '#1a1428', border: 'none', borderRadius: 10, fontWeight: 700, cursor: saving ? 'wait' : 'pointer' }}
            >
              {saving ? 'Saving…' : 'Save score doc'}
            </button>
          </>
        )}
        {saveMsg && (
          <p style={{ marginTop: 16, padding: 12, background: saveMsg.includes('Could not') ? 'rgba(200,80,80,0.35)' : 'rgba(80,160,80,0.35)', borderRadius: 8, fontSize: 14 }}>
            {saveMsg}
          </p>
        )}
      </div>
    </div>
  )
}
