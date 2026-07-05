import { useContext, useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { EventDetailContext } from '../EventDetailContext'
import { getCriteriaList } from '../criteriaUtils'

export default function EventManagement() {
  const ctx = useContext(EventDetailContext)
  const [supremeForm, setSupremeForm] = useState({ name: '', divisionIds: [] })
  const [supremeRenameId, setSupremeRenameId] = useState(null)
  const [supremeRenameValue, setSupremeRenameValue] = useState('')
  const [divisionRenameId, setDivisionRenameId] = useState(null)
  const [divisionRenameValue, setDivisionRenameValue] = useState('')
  const [expandedSection, setExpandedSection] = useState(null)
  const [searchDivisions, setSearchDivisions] = useState('')
  const [searchSupreme, setSearchSupreme] = useState('')
  const [searchAreas, setSearchAreas] = useState('')

  useEffect(() => {
    if (!ctx) return
    const hasLocalDirty =
      supremeForm.name || (supremeForm.divisionIds && supremeForm.divisionIds.length > 0) ||
      divisionRenameValue || supremeRenameValue
    ctx.setDirty(!!hasLocalDirty)
  }, [ctx, supremeForm.name, supremeForm.divisionIds, divisionRenameValue, supremeRenameValue])

  if (!ctx) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>EventManagement must be used within EventDetailLayout.</div>

  const {
    eventId,
    event,
    navigate,
    box,
    inputStyle,
    btnPrimary,
    btnDanger,
    divisions,
    divisionForm,
    setDivisionForm,
    supremeDivisions,
    addSupremeDivision,
    updateSupremeDivision,
    removeSupremeDivision,
    moveSupremeDivisionOrder,
    judges,
    saveJudgeDivisions,
    addDivision,
    updateDivision,
    moveDivisionOrder,
    removeDivision,
    contestants,
    contestantForm,
    setContestantForm,
    addContestant,
    areas,
    setAreas,
    areaForm,
    setAreaForm,
    criteriaForms,
    setCriteriaForms,
    addArea,
    addCriterion,
    removeCriterion,
    saveCriterionWeight,
    saveAreaWeight,
    saveAreaMandatory,
    saveAreaUseCriterionWeights,
    moveAreaOrder,
    removeArea,
    saving,
    MAX_CRITERIA_PER_AREA,
  } = ctx

  const filterList = (list, q, getText) =>
    !q?.trim() ? list : list.filter((x) => (getText(x) || '').toLowerCase().includes(q.trim().toLowerCase()))
  const sortedDivisions = [...(divisions || [])].sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
  const sortedSupreme = [...(supremeDivisions || [])].sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
  const filteredDivisions = filterList(sortedDivisions, searchDivisions, (d) => d.name)
  const filteredSupreme = filterList(sortedSupreme, searchSupreme, (sd) => sd.name)
  const filteredAreas = filterList([...(areas || [])].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)), searchAreas, (a) => a.name)

  const iconSize = 28
  const sectionCards = [
    {
      key: 'divisions',
      label: 'Divisions / Age groups',
      count: divisions?.length,
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="9" cy="7" r="4" />
          <path d="M3 21v-2a4 4 0 0 1 4-4h4" />
          <circle cx="16" cy="7" r="3" />
          <path d="M21 21v-2a3 3 0 0 0-3-3" />
        </svg>
      ),
    },
    {
      key: 'supreme',
      label: 'Supreme Divisions',
      count: supremeDivisions?.length,
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2L2 7l2 4 2-2 4 3 4-3 2 2 2-4L12 2z" />
          <path d="M2 19h20" />
        </svg>
      ),
    },
    {
      key: 'contestants',
      label: 'Add Contestants',
      count: contestants?.length,
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      ),
    },
    {
      key: 'areas',
      label: 'Areas of competition',
      count: areas?.length,
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
          <path d="M4 22h16" />
          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22" />
          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22" />
          <path d="M18 2H6v7a6 6 0 0 0 12 0V2z" />
        </svg>
      ),
    },
  ]

  return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 800, margin: '0 auto', textAlign: 'center', color: '#fff', width: '100%' }}>
      <button
        onClick={() => navigate(`/director/event/${eventId}`)}
        style={{ padding: '8px 16px', marginBottom: 24, background: 'rgba(255,255,255,0.9)', color: '#1a1a2e', border: '1px solid rgba(201,162,39,0.4)', borderRadius: 8, cursor: 'pointer', fontWeight: 500 }}
      >
        ← Back to event
      </button>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 24, maxWidth: 520, marginLeft: 'auto', marginRight: 'auto' }}>
        {sectionCards.map((c) => {
          const isExpanded = expandedSection === c.key
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => setExpandedSection(isExpanded ? null : c.key)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                padding: 'clamp(18px, 4vw, 24px) clamp(16px, 4vw, 24px)',
                fontSize: 'clamp(14px, 2.5vw, 16px)',
                fontWeight: 600,
                color: isExpanded ? '#fff' : '#1a1428',
                background: isExpanded ? 'var(--ch-gold-dark)' : 'var(--ch-gold-light)',
                border: '2px solid var(--ch-gold-dark)',
                borderRadius: 14,
                cursor: 'pointer',
                boxShadow: isExpanded ? '0 0 24px rgba(236,72,153,0.5)' : '0 2px 12px rgba(0,0,0,0.15)',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center' }}>{c.icon}</span>
              {c.label}{c.count != null && c.count > 0 ? ` (${c.count})` : ''}
            </button>
          )
        })}
      </div>

      {expandedSection === 'divisions' && (
      <div style={{ ...box, color: 'rgba(255,255,255,0.95)' }}>
        <h2 style={{ marginTop: 0 }}>Divisions / Age groups</h2>
        <p style={{ color: 'rgba(255,255,255,0.95)', marginBottom: 16 }}>Define divisions (e.g. Teen, Miss, Ms). Assign contestants and judges to divisions.</p>
        <form onSubmit={addDivision} style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
          <input
            placeholder="e.g. Teen, Miss, Ms"
            value={divisionForm}
            onChange={(e) => setDivisionForm(e.target.value)}
            style={{ flex: 1, ...inputStyle }}
          />
          <button type="submit" disabled={saving} style={btnPrimary}>Add division</button>
        </form>
        {divisions.length > 5 && (
          <input
            type="search"
            placeholder="Filter divisions…"
            value={searchDivisions}
            onChange={(e) => setSearchDivisions(e.target.value)}
            style={{ width: '100%', marginBottom: 12, ...inputStyle }}
          />
        )}
        {divisions.length === 0 ? (
          <p style={{ color: 'rgba(255,255,255,0.95)' }}>No divisions yet. Add divisions to assign contestants and judges.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {filteredDivisions.map((d) => {
              const sorted = sortedDivisions
              const i = sorted.findIndex((x) => x.id === d.id)
              const arr = sorted
              const isDivisionRenaming = divisionRenameId === d.id
              return (
              <li key={d.id} style={{ padding: '12px 0', borderBottom: '1px solid #eee', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  {isDivisionRenaming ? (
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <input
                        value={divisionRenameValue}
                        onChange={(e) => setDivisionRenameValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const trimmed = divisionRenameValue.trim()
                            if (trimmed) {
                              updateDivision(d.id, { name: trimmed })
                              setDivisionRenameId(null)
                              setDivisionRenameValue('')
                            }
                          }
                          if (e.key === 'Escape') {
                            setDivisionRenameId(null)
                            setDivisionRenameValue('')
                          }
                        }}
                        autoFocus
                        style={{ flex: 1, minWidth: 180, ...inputStyle }}
                        placeholder="Division name"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const trimmed = divisionRenameValue.trim()
                          if (trimmed) {
                            updateDivision(d.id, { name: trimmed })
                            setDivisionRenameId(null)
                            setDivisionRenameValue('')
                          }
                        }}
                        disabled={saving || !divisionRenameValue.trim()}
                        style={btnPrimary}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => { setDivisionRenameId(null); setDivisionRenameValue(''); }}
                        style={{ padding: '8px 16px', background: '#e0e0e0', color: '#333', border: 'none', borderRadius: 8, cursor: 'pointer' }}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <span style={{ fontWeight: 600 }}>{d.name}</span>
                  )}
                  {!isDivisionRenaming && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.95)' }}>Order:</span>
                    <button type="button" onClick={() => moveDivisionOrder(d.id, 'up')} disabled={i === 0} style={{ padding: '4px 8px', fontSize: 12, background: '#e0e0e0', color: '#333', border: 'none', borderRadius: 4, cursor: i === 0 ? 'not-allowed' : 'pointer' }}>↑</button>
                    <button type="button" onClick={() => moveDivisionOrder(d.id, 'down')} disabled={i === arr.length - 1} style={{ padding: '4px 8px', fontSize: 12, background: '#e0e0e0', color: '#333', border: 'none', borderRadius: 4, cursor: i === arr.length - 1 ? 'not-allowed' : 'pointer' }}>↓</button>
                    <button type="button" onClick={() => { setDivisionRenameId(d.id); setDivisionRenameValue(d.name || ''); }} style={{ padding: '8px 16px', background: '#555', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>Rename</button>
                    <button type="button" onClick={() => removeDivision(d.id)} style={btnDanger}>Remove</button>
                  </div>
                  )}
                </div>
                {judges.length > 0 && (
                  <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.95)' }}>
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
            )
            })}
          </ul>
        )}
      </div>
      )}

      {expandedSection === 'supreme' && (
      <div style={{ ...box, color: 'rgba(255,255,255,0.95)' }}>
        <h2 style={{ marginTop: 0 }}>Supreme Divisions</h2>
        <p style={{ color: 'rgba(255,255,255,0.95)', marginBottom: 16 }}>
          Combine multiple divisions into a higher-level supreme division (e.g. Baby, Mini, and Young Miss → &quot;Little Miss Supreme&quot;). Contestants must have the &quot;Supreme&quot; checkbox checked to be scored in supreme results.
        </p>
        {divisions.length < 2 ? (
          <p style={{ color: 'rgba(255,255,255,0.95)' }}>Add at least 2 divisions above before creating a supreme division.</p>
        ) : (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (supremeForm.name.trim() && supremeForm.divisionIds.length > 0) {
                  addSupremeDivision(supremeForm.name.trim(), supremeForm.divisionIds)
                  setSupremeForm({ name: '', divisionIds: [] })
                }
              }}
              style={{ marginBottom: 16 }}
            >
              <input
                placeholder="Supreme division name (e.g. Little Miss Supreme)"
                value={supremeForm.name}
                onChange={(e) => setSupremeForm((f) => ({ ...f, name: e.target.value }))}
                style={{ width: '100%', marginBottom: 12, ...inputStyle }}
              />
              <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.95)', margin: '0 0 8px 0' }}>Link divisions:</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                {[...divisions].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).map((d) => (
                  <label key={d.id} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={(supremeForm.divisionIds || []).includes(d.id)}
                      onChange={(e) => {
                        const ids = supremeForm.divisionIds || []
                        const next = e.target.checked ? [...ids, d.id] : ids.filter((id) => id !== d.id)
                        setSupremeForm((f) => ({ ...f, divisionIds: next }))
                      }}
                    />
                    {d.name}
                  </label>
                ))}
              </div>
              <button type="submit" disabled={saving} style={btnPrimary}>
                Add Supreme Division
              </button>
            </form>
            {supremeDivisions.length === 0 ? (
              <p style={{ color: 'rgba(255,255,255,0.95)' }}>No supreme divisions yet.</p>
            ) : (
              <>
                {supremeDivisions.length > 5 && (
                  <input
                    type="search"
                    placeholder="Filter supreme divisions…"
                    value={searchSupreme}
                    onChange={(e) => setSearchSupreme(e.target.value)}
                    style={{ width: '100%', marginBottom: 12, ...inputStyle }}
                  />
                )}
                <ul style={{ listStyle: 'none', padding: 0 }}>
                {filteredSupreme.map((sd, i, arr) => {
                  const linkedNames = (sd.divisionIds || [])
                    .map((id) => divisions.find((d) => d.id === id)?.name)
                    .filter(Boolean)
                  const isRenaming = supremeRenameId === sd.id
                  return (
                    <li key={sd.id} style={{ padding: '12px 0', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ flex: 1, minWidth: 200 }}>
                        {isRenaming ? (
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                            <input
                              value={supremeRenameValue}
                              onChange={(e) => setSupremeRenameValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  const trimmed = supremeRenameValue.trim()
                                  if (trimmed) {
                                    updateSupremeDivision(sd.id, { name: trimmed })
                                    setSupremeRenameId(null)
                                    setSupremeRenameValue('')
                                  }
                                }
                                if (e.key === 'Escape') {
                                  setSupremeRenameId(null)
                                  setSupremeRenameValue('')
                                }
                              }}
                              autoFocus
                              style={{ flex: 1, minWidth: 180, ...inputStyle }}
                              placeholder="Division name"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const trimmed = supremeRenameValue.trim()
                                if (trimmed) {
                                  updateSupremeDivision(sd.id, { name: trimmed })
                                  setSupremeRenameId(null)
                                  setSupremeRenameValue('')
                                }
                              }}
                              disabled={saving || !supremeRenameValue.trim()}
                              style={btnPrimary}
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => { setSupremeRenameId(null); setSupremeRenameValue(''); }}
                              style={{ padding: '8px 16px', background: '#e0e0e0', color: '#333', border: 'none', borderRadius: 8, cursor: 'pointer' }}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <strong>{sd.name}</strong>
                            <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.95)', marginLeft: 8 }}>
                              ({linkedNames.join(', ')})
                            </span>
                          </>
                        )}
                      </div>
                      {!isRenaming && (
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.95)' }}>Order:</span>
                          <button type="button" onClick={() => moveSupremeDivisionOrder(sd.id, 'up')} disabled={i === 0} style={{ padding: '4px 8px', fontSize: 12, background: '#e0e0e0', color: '#333', border: 'none', borderRadius: 4, cursor: i === 0 ? 'not-allowed' : 'pointer' }}>↑</button>
                          <button type="button" onClick={() => moveSupremeDivisionOrder(sd.id, 'down')} disabled={i === arr.length - 1} style={{ padding: '4px 8px', fontSize: 12, background: '#e0e0e0', color: '#333', border: 'none', borderRadius: 4, cursor: i === arr.length - 1 ? 'not-allowed' : 'pointer' }}>↓</button>
                          <button
                            type="button"
                            onClick={() => { setSupremeRenameId(sd.id); setSupremeRenameValue(sd.name || ''); }}
                            style={{ padding: '8px 16px', background: '#555', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}
                          >
                            Rename
                          </button>
                          <button type="button" onClick={() => removeSupremeDivision(sd.id)} style={btnDanger}>
                            Remove
                          </button>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
              </>
            )}
          </>
        )}
      </div>
      )}

      {expandedSection === 'contestants' && (
      <div style={{ ...box, color: 'rgba(255,255,255,0.95)' }}>
        <h2 style={{ marginTop: 0 }}>Contestants</h2>
        <p style={{ color: 'rgba(255,255,255,0.95)', fontSize: 14, marginBottom: 16 }}>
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
          {event?.registrationEnabled && (
            <>
              <input
                type="email"
                placeholder="Email (required for QR)"
                value={contestantForm.email || ''}
                onChange={(e) => setContestantForm((f) => ({ ...f, email: e.target.value }))}
                required
                style={{ flex: 1, minWidth: 180, ...inputStyle }}
              />
              <input
                type="tel"
                placeholder="Phone (optional)"
                value={contestantForm.phone || ''}
                onChange={(e) => setContestantForm((f) => ({ ...f, phone: e.target.value }))}
                style={{ width: 140, ...inputStyle }}
              />
            </>
          )}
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
          <p style={{ color: 'rgba(255,255,255,0.95)', marginTop: 16 }}>No contestants yet.</p>
        ) : (
          <p style={{ marginTop: 16 }}>
            <Link to={`/director/event/${eventId}/contestants`} style={{ color: '#fff', fontWeight: 600, textDecoration: 'underline' }}>
              View contestants ({contestants.length}) →
            </Link>
          </p>
        )}
      </div>
      )}

      {expandedSection === 'areas' && (
      <div style={{ ...box, color: 'rgba(255,255,255,0.95)' }}>
        <h2 style={{ marginTop: 0 }}>Areas of competition</h2>
        <p style={{ color: 'rgba(255,255,255,0.95)', marginBottom: 16 }}>Add areas (e.g. Evening Gown, Interview). For each area, add up to 5 scoring criteria (e.g. Poise, Stage presence).</p>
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
          <p style={{ color: 'rgba(255,255,255,0.95)' }}>No areas yet.</p>
        ) : (
          <div>
            {areas.length > 5 && (
              <input
                type="search"
                placeholder="Filter areas…"
                value={searchAreas}
                onChange={(e) => setSearchAreas(e.target.value)}
                style={{ width: '100%', marginBottom: 12, ...inputStyle }}
              />
            )}
            {(() => {
              return filteredAreas.map((area, i) => (
              <div key={area.id} style={{ marginBottom: 24, padding: 16, background: 'rgba(255,255,255,0.08)', borderRadius: 12, border: '1px solid rgba(201,162,39,0.2)', overflow: 'hidden', minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                  <h3 style={{ margin: 0 }}>{area.name}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 0 }}>
                    <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.95)' }}>Order:</span>
                    <button type="button" onClick={() => moveAreaOrder(area.id, 'up')} disabled={i === 0} style={{ padding: '4px 8px', fontSize: 12, background: '#e0e0e0', color: '#333', border: 'none', borderRadius: 4, cursor: i === 0 ? 'not-allowed' : 'pointer' }}>↑</button>
                    <button type="button" onClick={() => moveAreaOrder(area.id, 'down')} disabled={i === filteredAreas.length - 1} style={{ padding: '4px 8px', fontSize: 12, background: '#e0e0e0', color: '#333', border: 'none', borderRadius: 4, cursor: i === filteredAreas.length - 1 ? 'not-allowed' : 'pointer' }}>↓</button>
                    <label style={{ fontSize: 14, color: 'rgba(255,255,255,0.95)' }}>Weight (0–1):</label>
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
                <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.95)', marginBottom: 8 }}>
                  Criteria (max {MAX_CRITERIA_PER_AREA}){area.useCriterionWeights ? '. Weights sum to 1 — higher = more important.' : '.'}
                </p>
                <ul style={{ listStyle: 'none', padding: 0, marginBottom: 12 }}>
                  {getCriteriaList(area).map((cr, i) => (
                    <li key={i} style={{ padding: '8px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <span style={{ flex: 1, minWidth: 120 }}>{cr.name}</span>
                      {area.useCriterionWeights && (
                        <>
                          <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.95)' }}>Weight:</label>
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
      )}
    </div>
  )
}
