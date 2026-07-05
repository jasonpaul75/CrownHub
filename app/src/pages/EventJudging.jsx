import { useContext, useState } from 'react'
import { EventDetailContext } from '../EventDetailContext'
import ConfirmDialog from '../components/ConfirmDialog'
import PromptDialog from '../components/PromptDialog'

export default function EventJudging() {
  const ctx = useContext(EventDetailContext)
  const [judgeToRemove, setJudgeToRemove] = useState(null)
  const [smsPrompt, setSmsPrompt] = useState(null) // { judgeId, judgeName }
  const [expandedSection, setExpandedSection] = useState(null)

  if (!ctx) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>EventJudging must be used within EventDetailLayout.</div>

  const {
    eventId,
    navigate,
    event,
    setEvent,
    box,
    inputStyle,
    btnPrimary,
    btnDanger,
    judges,
    judgeForm,
    setJudgeForm,
    addJudge,
    removeJudge,
    saveJudgePhotoUrl,
    uploadJudgePhoto,
    copyStationLink,
    sendStationLinkSms,
    stationLinkCopied,
    stationLinkSmsSent,
    stationLinkError,
    divisions,
    saveJudgeDivisions,
    saveJudgeAreas,
    saveJudgeWeight,
    photoUrlEdit,
    setPhotoUrlEdit,
    uploadingId,
    saveScoringRange,
    contestants,
    areas,
    deductions,
    deductionForm,
    setDeductionForm,
    addDeductionForm,
    setAddDeductionForm,
    saveDeduction,
    loadDeductions,
    saving,
    updateDoc,
    doc,
    db,
    loadEvent,
    showToast,
    setMessage,
  } = ctx

  const iconSize = 28
  const sectionCards = [
    {
      key: 'scoring',
      label: 'Scoring range',
      count: null,
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
      ),
    },
    {
      key: 'judges',
      label: 'Judges',
      count: judges?.length,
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
      key: 'deductions',
      label: 'Point deductions',
      count: Object.keys(deductions || {}).length,
      icon: (
        <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
      ),
    },
  ]

  return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 800, margin: '0 auto', textAlign: 'center', color: '#fff', width: '100%' }}>
      <button
        onClick={() => navigate(`/director/event/${eventId}`)}
        style={{ padding: '8px 16px', marginBottom: 24, background: '#f0f0f0', color: '#333', border: 'none', borderRadius: 8, cursor: 'pointer' }}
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
                boxShadow: isExpanded ? '0 0 24px rgba(201,162,39,0.4)' : '0 2px 12px rgba(0,0,0,0.15)',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center' }}>{c.icon}</span>
              {c.label}{c.count != null && c.count > 0 ? ` (${c.count})` : ''}
            </button>
          )
        })}
      </div>

      {expandedSection === 'scoring' && (
      <div style={{ ...box, color: 'rgba(255,255,255,0.95)' }}>
        <h2 style={{ marginTop: 0 }}>Scoring range</h2>
        <p style={{ color: 'rgba(255,255,255,0.95)', marginBottom: 16 }}>Set the min and max scores judges can give (e.g. 0.1 to 10.0).</p>
        <form onSubmit={saveScoringRange} style={{ display: 'flex', gap: 16, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Min score</label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="10"
              value={event?.scoringMin ?? 0.1}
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
              value={event?.scoringMax ?? 10}
              onChange={(e) => setEvent({ ...event, scoringMax: e.target.value })}
              style={{ width: 100, ...inputStyle }}
            />
          </div>
          <button type="submit" disabled={saving} style={btnPrimary}>{saving ? 'Saving…' : 'Save range'}</button>
        </form>
        <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.2)' }}>
          <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Score normalization (bias reduction)</label>
          <select
            value={event?.scoringNormalization || 'none'}
            onChange={async (e) => {
              setMessage('')
              try {
                await updateDoc(doc(db, 'events', eventId), { scoringNormalization: e.target.value })
                loadEvent()
                showToast('Normalization updated.')
              } catch (err) {
                setMessage(err.message || 'Could not update.')
              }
            }}
            style={{ ...inputStyle, background: '#fff', color: '#333', maxWidth: 320 }}
          >
            <option value="none">None (raw weighted average)</option>
            <option value="zscore">Z-Score (per judge, reduces harsh/lenient bias)</option>
            <option value="drop_high_low">Drop High/Low (per contestant, removes outliers)</option>
          </select>
          <p style={{ margin: '8px 0 0 0', fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>Optional fairness adjustments. Z-Score standardizes each judge&apos;s scores. Drop High/Low removes each contestant&apos;s highest and lowest judge score per area.</p>
        </div>
      </div>
      )}

      {expandedSection === 'judges' && (
      <div style={{ ...box, color: 'rgba(255,255,255,0.95)' }}>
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
        <p style={{ color: 'rgba(255,255,255,0.95)', marginBottom: 16 }}>Add judges by name. Judge numbers (Judge #1, Judge #2, etc.) are auto-generated. Use Photo URL (free) or Upload file (paid plan).</p>
        <p style={{ color: 'rgba(255,255,255,0.95)', marginBottom: 16, fontSize: 14 }}>
          <strong>Judge stations:</strong> Use &quot;Copy station link&quot; to get a link for each judge&apos;s device. Open that link on a tablet or laptop at the judging station — no judge login required.
        </p>
        {stationLinkError && <p style={{ color: '#c00', marginBottom: 12, fontSize: 14 }}>{stationLinkError}</p>}
        <form onSubmit={addJudge} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16, alignItems: 'flex-end' }}>
          <input
            placeholder="Judge name"
            value={judgeForm?.name ?? ''}
            onChange={(e) => setJudgeForm((f) => ({ ...f, name: e.target.value }))}
            required
            style={{ flex: 1, minWidth: 180, ...inputStyle }}
          />
          <input
            placeholder="Photo URL (paste image link)"
            value={judgeForm?.photoUrl ?? ''}
            onChange={(e) => setJudgeForm((f) => ({ ...f, photoUrl: e.target.value }))}
            style={{ flex: 1, minWidth: 200, ...inputStyle }}
          />
          <label style={{ ...btnPrimary, padding: '10px 16px', display: 'inline-block', cursor: 'pointer' }}>
            {judgeForm?.photoFile ? 'File ✓' : 'Or upload file'}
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
          <p style={{ color: 'rgba(255,255,255,0.95)' }}>No judges yet.</p>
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
                    <input
                      placeholder="Paste photo URL"
                      value={photoUrlEdit?.[`j-${j.id}`] ?? ''}
                      onChange={(e) => setPhotoUrlEdit((p) => ({ ...p, [`j-${j.id}`]: e.target.value }))}
                      style={{ width: 180, padding: '6px 10px', fontSize: 14, border: '1px solid #ccc', borderRadius: 6 }}
                    />
                    <button type="button" onClick={() => saveJudgePhotoUrl(j.id, photoUrlEdit?.[`j-${j.id}`])} style={{ ...btnPrimary, padding: '6px 12px', fontSize: 14 }}>
                      Save URL
                    </button>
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
                    <button
                      type="button"
                      onClick={() => setSmsPrompt({ judgeId: j.id, judgeName: j.name })}
                      style={{ padding: '6px 12px', fontSize: 14, background: '#15803d', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer' }}
                    >
                      {stationLinkSmsSent === j.id ? 'Sent!' : 'Send via SMS'}
                    </button>
                    <button type="button" onClick={() => setJudgeToRemove(j)} style={btnDanger}>Remove</button>
                  </div>
                </div>
                <div style={{ paddingTop: 8, borderTop: '1px solid #eee', fontSize: 14, display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span>
                    <strong>Weight:</strong>{' '}
                    <input
                      key={`weight-${j.id}-${j.weight}`}
                      type="number"
                      step="0.1"
                      min="0.1"
                      placeholder="1"
                      defaultValue={j.weight != null ? j.weight : 1}
                      onBlur={(e) => {
                        const v = e.target.value
                        if (v !== '') saveJudgeWeight(j.id, v)
                      }}
                      style={{ width: 56, padding: '4px 8px', fontSize: 14, border: '1px solid #ccc', borderRadius: 6 }}
                      title="Director sets how much this judge's scores count (1 = normal, 1.2 = 20% more)"
                    />
                    <span style={{ color: 'rgba(255,255,255,0.95)', fontSize: 12, marginLeft: 4 }}>(director-set, 1 = normal)</span>
                  </span>
                {divisions?.length > 0 && (
                  <span>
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
                  </span>
                )}
                {areas?.length > 0 && (
                  <span style={{ display: 'block', marginTop: 8 }}>
                    <strong>Areas:</strong>{' '}
                    {[...areas].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)).map((a) => {
                      const cur = j.areaIds
                      const inList = !cur || cur.length === 0 || (Array.isArray(cur) && cur.includes(a.id))
                      return (
                        <label key={a.id} style={{ marginRight: 12, cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={inList}
                            onChange={(e) => {
                              const base = Array.isArray(j.areaIds) && j.areaIds.length > 0 ? j.areaIds : areas.map((x) => x.id)
                              const next = [...base]
                              if (e.target.checked) {
                                if (!next.includes(a.id)) next.push(a.id)
                              } else {
                                const i = next.indexOf(a.id)
                                if (i >= 0) next.splice(i, 1)
                              }
                              saveJudgeAreas(j.id, next)
                            }}
                          />
                          {a.name}
                        </label>
                      )
                    })}
                  </span>
                )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      )}

      {expandedSection === 'deductions' && (
      <div style={{ ...box, color: 'rgba(255,255,255,0.95)' }}>
        <h2 style={{ marginTop: 0 }}>Point deductions</h2>
        <p style={{ color: 'rgba(255,255,255,0.95)', marginBottom: 16 }}>Apply point deductions per contestant per area. Deductions are subtracted from scores and comments are attached to results.</p>
        {contestants?.length === 0 || areas?.length === 0 ? (
          <p style={{ color: 'rgba(255,255,255,0.95)' }}>Add contestants and areas first.</p>
        ) : (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const { contestantId, areaId, deduction, comment } = addDeductionForm || {}
                if (!contestantId || !areaId) return
                saveDeduction(contestantId, areaId, deduction, comment)
                setAddDeductionForm({ contestantId: '', areaId: '', deduction: '', comment: '' })
              }}
              style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 20, alignItems: 'flex-end' }}
            >
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, fontWeight: 600 }}>Contestant</label>
                <select
                  value={addDeductionForm?.contestantId || ''}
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
                  value={addDeductionForm?.areaId || ''}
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
                  value={addDeductionForm?.deduction ?? ''}
                  onChange={(e) => setAddDeductionForm((f) => ({ ...f, deduction: e.target.value }))}
                  style={{ width: 80, ...inputStyle }}
                />
              </div>
              <div style={{ flex: 1, minWidth: 200 }}>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, fontWeight: 600 }}>Comment</label>
                <input
                  placeholder="Reason for deduction"
                  value={addDeductionForm?.comment ?? ''}
                  onChange={(e) => setAddDeductionForm((f) => ({ ...f, comment: e.target.value }))}
                  style={{ width: '100%', ...inputStyle }}
                />
              </div>
              <button type="submit" disabled={saving} style={btnPrimary}>Save deduction</button>
            </form>
            {Object.keys(deductions || {}).length > 0 && (
              <div style={{ marginTop: 16 }}>
                <strong style={{ display: 'block', marginBottom: 8 }}>Existing deductions</strong>
                <ul style={{ listStyle: 'none', padding: 0 }}>
                  {Object.entries(deductions || {}).map(([key, { deduction, comment }]) => {
                    const [cid, aid] = key.split('_')
                    const c = contestants.find((x) => x.id === cid)
                    const a = areas.find((x) => x.id === aid)
                    const editing = deductionForm?.[key]
                    const btnSecondary = { padding: '6px 12px', background: '#f0f0f0', color: '#333', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 }
                    return (
                      <li key={key} style={{ padding: '10px 0', borderBottom: '1px solid #eee', display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                        <span style={{ flex: '1 1 200px', fontSize: 14 }}>
                          <strong>{c?.name ?? '?'}{c?.number ? ` (#${c.number})` : ''}</strong> — {a?.name ?? '?'}: <strong>-{Number(deduction).toFixed(1)}</strong> pts
                          {comment && <span style={{ color: 'rgba(255,255,255,0.95)', marginLeft: 8 }}>— {comment}</span>}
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
      )}
      <ConfirmDialog
        open={!!judgeToRemove}
        title="Remove judge?"
        message={judgeToRemove ? `Remove ${judgeToRemove.name || 'this judge'}? This cannot be undone.` : ''}
        confirmLabel="Remove"
        onConfirm={() => judgeToRemove && removeJudge(judgeToRemove.id)}
        onCancel={() => setJudgeToRemove(null)}
      />
      <PromptDialog
        open={!!smsPrompt}
        title="Send station link via SMS"
        message={smsPrompt ? `Enter the phone number for ${smsPrompt.judgeName || 'this judge'} (include country code, e.g. +15551234567 or 5551234567):` : ''}
        placeholder="Phone number"
        confirmLabel="Send SMS"
        onConfirm={(phone) => {
          if (smsPrompt && sendStationLinkSms) sendStationLinkSms(smsPrompt.judgeId, phone)
          setSmsPrompt(null)
        }}
        onCancel={() => setSmsPrompt(null)}
      />
    </div>
  )
}
