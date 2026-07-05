/**
 * Guided Setup Wizard — step-by-step flow for new event setup.
 * Step 1 (Basics): at /director/event/new/wizard — creates event
 * Steps 2–6: at /director/event/:eventId/wizard — uses EventDetailContext
 */
import { useState } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { useContext } from 'react'
import { auth, functions, httpsCallable } from '../firebase'
import { EventDetailContext } from '../EventDetailContext'
import { useDirectorContext } from '../DirectorContext'
import { useToast } from '../context/ToastContext'
import { getErrorMessage } from '../errorMessages'
import { gold, goldLight, cardGlass, btnSecondary, fontSerif, fontSans } from '../theme'

const STEPS = [
  { id: 1, label: 'Basics', key: 'basics' },
  { id: 2, label: 'Divisions', key: 'divisions' },
  { id: 3, label: 'Areas', key: 'areas' },
  { id: 4, label: 'Judges', key: 'judges' },
  { id: 5, label: 'Store', key: 'store' },
  { id: 6, label: 'Review', key: 'review' },
]

/** Step 1: Create event (name, date, location) — used when eventId is "new" */
function StepBasicsCreate({ onSuccess }) {
  const { canCreate } = useDirectorContext()
  const { showToast } = useToast()
  const [form, setForm] = useState({ name: '', date: '', location: '' })
  const [creating, setCreating] = useState(false)
  const [errors, setErrors] = useState({})

  async function handleSubmit(e) {
    e.preventDefault()
    const err = {}
    if (!form.name?.trim()) err.name = 'Event name is required'
    if (!form.date) err.date = 'Date is required'
    if (!form.location?.trim()) err.location = 'Location is required'
    setErrors(err)
    if (Object.keys(err).length > 0) return
    if (!auth.currentUser?.uid || !canCreate) return
    setCreating(true)
    try {
      const createEvent = httpsCallable(functions, 'createEvent')
      const { data } = await createEvent({
        name: form.name.trim(),
        date: form.date,
        location: form.location.trim(),
        schedule: '',
      })
      showToast('Event created!')
      onSuccess(data.eventId)
    } catch (err) {
      setErrors({ submit: getErrorMessage(err, 'Could not create event.') })
      setCreating(false)
    }
  }

  const inputStyle = {
    width: '100%',
    padding: '12px 18px',
    fontSize: 16,
    border: 'none',
    borderRadius: 999,
    background: '#fff',
    color: '#333',
    boxSizing: 'border-box',
    ...(errors.name || errors.date || errors.location ? {} : {}),
  }

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 420, margin: '0 auto' }}>
      <div style={{ marginBottom: 20 }}>
        <label style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>Event name</label>
        <input
          type="text"
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          placeholder="e.g. Miss Galaxy 2026"
          style={{ ...inputStyle, ...(errors.name ? { boxShadow: '0 0 0 2px #e57373' } : {}) }}
        />
        {errors.name && <p role="alert" style={{ marginTop: 4, fontSize: 13, color: '#e57373' }}>{errors.name}</p>}
      </div>
      <div style={{ marginBottom: 20 }}>
        <label style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>Date</label>
        <input
          type="date"
          value={form.date}
          onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
          style={{ ...inputStyle, ...(errors.date ? { boxShadow: '0 0 0 2px #e57373' } : {}) }}
        />
        {errors.date && <p role="alert" style={{ marginTop: 4, fontSize: 13, color: '#e57373' }}>{errors.date}</p>}
      </div>
      <div style={{ marginBottom: 24 }}>
        <label style={{ display: 'block', marginBottom: 8, fontWeight: 500, color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>Location</label>
        <input
          type="text"
          value={form.location}
          onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
          placeholder="e.g. Grand Ballroom, Atlanta GA"
          style={{ ...inputStyle, ...(errors.location ? { boxShadow: '0 0 0 2px #e57373' } : {}) }}
        />
        {errors.location && <p role="alert" style={{ marginTop: 4, fontSize: 13, color: '#e57373' }}>{errors.location}</p>}
      </div>
      {errors.submit && <p role="alert" style={{ marginBottom: 16, fontSize: 13, color: '#e57373' }}>{errors.submit}</p>}
      <button type="submit" disabled={creating} className="ch-btn-dark">
        {creating ? 'Creating…' : 'Create event'}
      </button>
    </form>
  )
}

/** Steps 2–6: Edit existing event — uses EventDetailContext */
function StepDivisions({ ctx, onNext }) {
  const { divisions, divisionForm, setDivisionForm, addDivision, removeDivision, saving } = ctx
  const sorted = [...(divisions || [])].sort((a, b) => (a.order ?? 999) - (b.order ?? 999))

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', textAlign: 'left' }}>
      <p style={{ marginBottom: 20, color: 'rgba(255,255,255,0.9)', fontSize: 15 }}>
        Add age groups or divisions (e.g. Miss Teen, Miss, Mrs).
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (divisionForm?.trim()) addDivision(e)
        }}
        style={{ display: 'flex', gap: 8, marginBottom: 20 }}
      >
        <input
          type="text"
          value={divisionForm || ''}
          onChange={(e) => setDivisionForm(e.target.value)}
          placeholder="Division name"
          style={{
            flex: 1,
            padding: '12px 18px',
            fontSize: 16,
            border: 'none',
            borderRadius: 999,
            background: '#fff',
            color: '#333',
          }}
        />
        <button type="submit" disabled={saving || !divisionForm?.trim()} className="ch-btn" style={{ whiteSpace: 'nowrap' }}>
          Add
        </button>
      </form>
      {sorted.length > 0 && (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {sorted.map((d) => (
            <li
              key={d.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                marginBottom: 8,
                background: 'rgba(255,255,255,0.1)',
                borderRadius: 10,
              }}
            >
              <span>{d.name}</span>
              <button
                type="button"
                onClick={() => removeDivision(d.id)}
                style={{ background: 'transparent', border: 'none', color: '#e57373', cursor: 'pointer', fontSize: 13 }}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <p style={{ marginTop: 24, fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>
        You can add more divisions later in Management.
      </p>
      <button onClick={onNext} className="ch-btn-dark" style={{ marginTop: 16 }}>
        Next →
      </button>
    </div>
  )
}

function StepAreas({ ctx, onNext }) {
  const { areas, areaForm, setAreaForm, addArea, removeArea, saving } = ctx
  const sorted = [...(areas || [])].sort((a, b) => (a.order ?? 999) - (b.order ?? 999))

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', textAlign: 'left' }}>
      <p style={{ marginBottom: 20, color: 'rgba(255,255,255,0.9)', fontSize: 15 }}>
        Add areas of competition (e.g. Interview, Talent, Evening Gown).
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (areaForm?.trim()) addArea(e)
        }}
        style={{ display: 'flex', gap: 8, marginBottom: 20 }}
      >
        <input
          type="text"
          value={areaForm || ''}
          onChange={(e) => setAreaForm(e.target.value)}
          placeholder="Area name"
          style={{
            flex: 1,
            padding: '12px 18px',
            fontSize: 16,
            border: 'none',
            borderRadius: 999,
            background: '#fff',
            color: '#333',
          }}
        />
        <button type="submit" disabled={saving || !areaForm?.trim()} className="ch-btn" style={{ whiteSpace: 'nowrap' }}>
          Add
        </button>
      </form>
      {sorted.length > 0 && (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {sorted.map((a) => (
            <li
              key={a.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                marginBottom: 8,
                background: 'rgba(255,255,255,0.1)',
                borderRadius: 10,
              }}
            >
              <span>{a.name}</span>
              <button
                type="button"
                onClick={() => removeArea(a.id)}
                style={{ background: 'transparent', border: 'none', color: '#e57373', cursor: 'pointer', fontSize: 13 }}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <p style={{ marginTop: 24, fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>
        Add criteria and weights in Management → Areas.
      </p>
      <button onClick={onNext} className="ch-btn-dark" style={{ marginTop: 16 }}>
        Next →
      </button>
    </div>
  )
}

function StepJudges({ ctx, onNext }) {
  const { judges, judgeForm, setJudgeForm, addJudge, removeJudge, saving } = ctx
  const sorted = [...(judges || [])].sort((a, b) => (a.number ?? 999) - (b.number ?? 999))

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', textAlign: 'left' }}>
      <p style={{ marginBottom: 20, color: 'rgba(255,255,255,0.9)', fontSize: 15 }}>
        Add judges for this event.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (judgeForm?.name?.trim()) addJudge(e)
        }}
        style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}
      >
        <input
          type="text"
          value={judgeForm?.name || ''}
          onChange={(e) => setJudgeForm((f) => ({ ...f, name: e.target.value }))}
          placeholder="Judge name"
          style={{
            flex: '1 1 180px',
            minWidth: 140,
            padding: '12px 18px',
            fontSize: 16,
            border: 'none',
            borderRadius: 999,
            background: '#fff',
            color: '#333',
          }}
        />
        <button type="submit" disabled={saving || !judgeForm?.name?.trim()} className="ch-btn" style={{ whiteSpace: 'nowrap' }}>
          Add
        </button>
      </form>
      {sorted.length > 0 && (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {sorted.map((j) => (
            <li
              key={j.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                marginBottom: 8,
                background: 'rgba(255,255,255,0.1)',
                borderRadius: 10,
              }}
            >
              <span>{j.name}</span>
              <button
                type="button"
                onClick={() => removeJudge(j.id)}
                style={{ background: 'transparent', border: 'none', color: '#e57373', cursor: 'pointer', fontSize: 13 }}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <p style={{ marginTop: 24, fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>
        Assign judge links in Judging after setup.
      </p>
      <button onClick={onNext} className="ch-btn-dark" style={{ marginTop: 16 }}>
        Next →
      </button>
    </div>
  )
}

function StepStore({ eventId, navigate, onNext }) {
  return (
    <div style={{ maxWidth: 480, margin: '0 auto', textAlign: 'center' }}>
      <p style={{ marginBottom: 24, color: 'rgba(255,255,255,0.9)', fontSize: 15 }}>
        Sell products, tickets, or contestant fees from your event store. You can configure this later.
      </p>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
        <button onClick={() => navigate(`/director/event/${eventId}/store`)} className="ch-btn">
          Configure store now
        </button>
        <button onClick={onNext} className="ch-btn-dark">
          Skip for now →
        </button>
      </div>
    </div>
  )
}

function StepReview({ eventId, event, divisions, areas, judges, navigate }) {
  const sortedDiv = [...(divisions || [])].sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
  const sortedArea = [...(areas || [])].sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
  const sortedJudge = [...(judges || [])].sort((a, b) => (a.number ?? 999) - (b.number ?? 999))

  return (
    <div style={{ maxWidth: 520, margin: '0 auto', textAlign: 'left' }}>
      <p style={{ marginBottom: 24, color: 'rgba(255,255,255,0.9)', fontSize: 15 }}>
        Here&apos;s your event setup. You can add contestants and refine settings in Management.
      </p>
      <div style={{ padding: 20, background: 'rgba(0,0,0,0.2)', borderRadius: 12, marginBottom: 24 }}>
        <h3 style={{ margin: '0 0 12px 0', fontSize: 16, fontWeight: 600, color: gold }}>{event?.name || 'Event'}</h3>
        <p style={{ margin: '0 0 8px 0', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>{event?.date} • {event?.location}</p>
        <p style={{ margin: '16px 0 8px 0', fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>
          <strong>{sortedDiv.length}</strong> divisions, <strong>{sortedArea.length}</strong> areas, <strong>{sortedJudge.length}</strong> judges
        </p>
      </div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <button onClick={() => navigate(`/director/event/${eventId}`)} className="ch-btn-dark">
          Go to event →
        </button>
        <button onClick={() => navigate(`/director/event/${eventId}/management`)} className="ch-btn">
          Continue in Management
        </button>
      </div>
    </div>
  )
}

export default function EventSetupWizard() {
  const { eventId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const ctx = useContext(EventDetailContext)
  const stepParam = searchParams.get('step')
  const currentStep = eventId && eventId !== 'new' ? (parseInt(stepParam, 10) || 2) : 1

  const isCreateMode = !eventId || eventId === 'new'

  function goToStep(s) {
    setSearchParams({ step: String(s) })
  }

  function handleCreateSuccess(newEventId) {
    navigate(`/director/event/${newEventId}/wizard?step=2`, { replace: true })
  }

  if (isCreateMode) {
    return (
      <div style={{ padding: 'clamp(24px, 5vw, 48px)', maxWidth: 680, margin: '0 auto', fontFamily: fontSans }}>
        <div style={{ ...cardGlass, padding: 32, marginBottom: 24 }}>
          <h1 style={{ fontFamily: fontSerif, fontWeight: 700, color: gold, margin: '0 0 8px 0', fontSize: 28 }}>Create your event</h1>
          <p style={{ margin: '0 0 32px 0', color: 'rgba(255,255,255,0.9)', fontSize: 15 }}>Step 1 of {STEPS.length}</p>
          <StepBasicsCreate onSuccess={handleCreateSuccess} />
        </div>
        <button
          onClick={() => navigate('/director')}
          style={{ ...btnSecondary, border: '1px solid rgba(255,255,255,0.4)', background: 'transparent', color: goldLight }}
        >
          ← Back to dashboard
        </button>
      </div>
    )
  }

  if (!ctx) {
    return (
      <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>
        Loading event…
      </div>
    )
  }

  const { event, divisions, areas, judges, navigate: ctxNavigate } = ctx
  const nav = navigate || ctxNavigate

  const progress = ((currentStep - 1) / (STEPS.length - 1)) * 100

  return (
    <div style={{ padding: 'clamp(24px, 5vw, 48px)', maxWidth: 720, margin: '0 auto', fontFamily: fontSans }}>
      <div style={{ ...cardGlass, padding: 32, marginBottom: 24 }}>
        <h1 style={{ fontFamily: fontSerif, fontWeight: 700, color: gold, margin: '0 0 8px 0', fontSize: 24 }}>Setup: {event?.name}</h1>
        <p style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>
          Step {currentStep} of {STEPS.length} — {STEPS[currentStep - 1]?.label}
        </p>
        <div
          style={{
            height: 6,
            background: 'rgba(255,255,255,0.2)',
            borderRadius: 3,
            overflow: 'hidden',
            marginBottom: 32,
          }}
        >
          <div
            style={{
              width: `${progress}%`,
              height: '100%',
              background: 'rgba(201,162,39,0.7)',
              borderRadius: 3,
              transition: 'width 0.3s ease',
            }}
          />
        </div>

        {currentStep === 2 && <StepDivisions ctx={ctx} onNext={() => goToStep(3)} />}
        {currentStep === 3 && <StepAreas ctx={ctx} onNext={() => goToStep(4)} />}
        {currentStep === 4 && <StepJudges ctx={ctx} onNext={() => goToStep(5)} />}
        {currentStep === 5 && <StepStore eventId={eventId} navigate={nav} onNext={() => goToStep(6)} />}
        {currentStep === 6 && (
          <StepReview
            eventId={eventId}
            event={event}
            divisions={divisions}
            areas={areas}
            judges={judges}
            navigate={nav}
          />
        )}
      </div>

      {currentStep > 2 && currentStep < 6 && (
        <div style={{ display: 'flex', gap: 12, justifyContent: 'space-between' }}>
          <button
            onClick={() => goToStep(currentStep - 1)}
            style={{ ...btnSecondary, border: '1px solid rgba(255,255,255,0.4)', background: 'transparent', color: goldLight }}
          >
            ← Back
          </button>
          <button
            onClick={() => navigate(`/director/event/${eventId}`)}
            style={{ ...btnSecondary, background: 'transparent', color: 'rgba(255,255,255,0.8)' }}
          >
            Exit wizard
          </button>
        </div>
      )}
    </div>
  )
}
