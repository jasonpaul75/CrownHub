import { useContext, useState, useEffect, useRef } from 'react'
import { EventDetailContext } from '../EventDetailContext'

const btnSecondary = { padding: '8px 16px', background: '#f0f0f0', color: '#333', border: 'none', borderRadius: 8, cursor: 'pointer' }
const btnDanger = { padding: '6px 12px', background: '#c00', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 }

function toFlatSchedule(sections) {
  return sections.map((s) => [s.header, ...(s.items || [])].filter(Boolean).join('\n')).join('\n\n')
}

function parseLegacySchedule(schedule) {
  const raw = (schedule || '').trim()
  if (!raw) return []
  const lines = raw.split('\n').map((s) => s.trim()).filter(Boolean)
  if (lines.length === 0) return []
  return [{ header: '', items: lines }]
}

export default function EventSchedule() {
  const ctx = useContext(EventDetailContext)
  const logoInputRef = useRef(null)
  const [sections, setSections] = useState([])
  const [editing, setEditing] = useState(null)
  const [editingValue, setEditingValue] = useState('')
  const [newItemBySection, setNewItemBySection] = useState({})

  useEffect(() => {
    if (!ctx?.event) return
    const event = ctx.event
    if (event?.scheduleSections && Array.isArray(event.scheduleSections) && event.scheduleSections.length > 0) {
      setSections(event.scheduleSections.map((s) => ({ header: s.header || '', items: [...(s.items || [])] })))
    } else {
      setSections(parseLegacySchedule(event?.schedule))
    }
  }, [ctx?.event])

  useEffect(() => {
    if (!ctx?.setDirty || !ctx?.event) return
    const event = ctx.event
    const savedSections = event?.scheduleSections && Array.isArray(event.scheduleSections) && event.scheduleSections.length > 0
      ? event.scheduleSections.map((s) => ({ header: s.header || '', items: [...(s.items || [])] }))
      : parseLegacySchedule(event?.schedule)
    const sectionsDiffer = JSON.stringify(sections) !== JSON.stringify(savedSections)
    ctx.setDirty(sectionsDiffer)
  }, [ctx, sections])

  if (!ctx) return <div style={{ padding: 24, textAlign: 'center', color: '#fff' }}>EventSchedule must be used within EventDetailLayout.</div>

  const { eventId, navigate, event, loadEvent, setMessage, showToast, box, inputStyle, btnPrimary, uploadScheduleLogo, removeScheduleLogo, saving, setSaving, updateDoc, doc, db, setDirty } = ctx

  async function saveSchedule() {
    setMessage('')
    setSaving(true)
    try {
      const flat = toFlatSchedule(sections)
      await updateDoc(doc(db, 'events', eventId), { scheduleSections: sections, schedule: flat })
      loadEvent()
      setDirty?.(false)
      showToast('Schedule saved.')
    } catch (err) {
      setMessage(err?.message || 'Could not save schedule.')
    }
    setSaving(false)
  }

  function addSection() {
    setSections((prev) => [...prev, { header: '', items: [] }])
  }

  function updateSectionHeader(sectionIndex, value) {
    setSections((prev) => prev.map((s, i) => (i === sectionIndex ? { ...s, header: value } : s)))
  }

  function removeSection(sectionIndex) {
    setSections((prev) => prev.filter((_, i) => i !== sectionIndex))
  }

  function addItem(sectionIndex, value) {
    const trimmed = (value || '').trim()
    if (!trimmed) return
    setSections((prev) => prev.map((s, i) => (i === sectionIndex ? { ...s, items: [...(s.items || []), trimmed] } : s)))
    setNewItemBySection((p) => ({ ...p, [sectionIndex]: '' }))
  }

  function updateItem(sectionIndex, itemIndex, value) {
    const trimmed = value.trim()
    setSections((prev) =>
      prev.map((s, i) =>
        i === sectionIndex
          ? { ...s, items: trimmed === '' ? s.items.filter((_, j) => j !== itemIndex) : s.items.map((it, j) => (j === itemIndex ? trimmed : it)) }
          : s
      )
    )
    setEditing(null)
    setEditingValue('')
  }

  function removeItem(sectionIndex, itemIndex) {
    setSections((prev) => prev.map((s, i) => (i === sectionIndex ? { ...s, items: s.items.filter((_, j) => j !== itemIndex) } : s)))
  }

  function handleShare() {
    const url = `${typeof window !== 'undefined' ? window.location.origin : ''}/e/${eventId}/schedule`
    navigator.clipboard.writeText(url).then(() => setMessage('Schedule link copied! Share it on social media.')).catch(() => setMessage('Could not copy link.'))
  }

  const hasContent = sections.some((s) => (s.header || '').trim() || (s.items || []).length > 0)

  return (
    <div style={{ padding: 'clamp(12px, 4vw, 24px)', maxWidth: 640, margin: '0 auto', textAlign: 'center', color: '#fff', width: '100%' }}>
      <button onClick={() => navigate(`/director/event/${eventId}`)} style={{ ...btnSecondary, marginBottom: 24 }}>
        ← Back to event
      </button>

      <div style={box}>
        <h2 style={{ marginTop: 0 }}>Event schedule</h2>
        <p style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 20, fontSize: 14 }}>
          Add headers (e.g. &quot;Thursday June 10, 2026&quot;) and subcategories (e.g. &quot;9:00 Registration&quot;, &quot;10:00 Photogenic Judging&quot;). Save when done, then share the link on social media.
        </p>

        <div style={{ marginBottom: 20, padding: 16, background: 'rgba(80,60,120,0.35)', borderRadius: 12, border: '1px solid rgba(201,162,39,0.5)' }}>
          <h3 style={{ margin: '0 0 12px 0', fontSize: 16 }}>Pageant logo (hero image)</h3>
          <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: 14, margin: '0 0 12px 0' }}>
            Upload a logo to appear as the hero image at the top of your shared schedule page.
          </p>
          {event?.scheduleLogoUrl ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 120,
                  height: 72,
                  backgroundImage: `url(${event.scheduleLogoUrl})`,
                  backgroundSize: 'contain',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'no-repeat',
                  borderRadius: 8,
                  border: '1px solid #ddd',
                }}
                title="Current pageant logo"
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) uploadScheduleLogo(f)
                    e.target.value = ''
                  }}
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  disabled={saving}
                  style={{ ...btnPrimary, padding: '8px 16px', fontSize: 14, background: '#555' }}
                >
                  {saving ? 'Uploading…' : 'Replace logo'}
                </button>
                <button type="button" onClick={removeScheduleLogo} style={btnDanger}>
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <div>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) uploadScheduleLogo(f)
                  e.target.value = ''
                }}
              />
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                disabled={saving}
                style={{ ...btnPrimary, padding: '8px 16px', fontSize: 14 }}
              >
                {saving ? 'Uploading…' : 'Upload pageant logo'}
              </button>
            </div>
          )}
        </div>

        {sections.map((section, sectionIndex) => (
          <div key={sectionIndex} style={{ marginBottom: 24, padding: 16, background: 'rgba(80,60,120,0.35)', borderRadius: 12, border: '1px solid rgba(201,162,39,0.5)', textAlign: 'left' }}>
            <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 600, color: 'rgba(255,255,255,0.9)', fontSize: 13 }}>Header:</span>
              <input
                type="text"
                value={section.header}
                onChange={(e) => updateSectionHeader(sectionIndex, e.target.value)}
                placeholder="e.g. Thursday June 10, 2026"
                style={{ flex: 1, minWidth: 180, ...inputStyle }}
              />
              <button type="button" onClick={() => removeSection(sectionIndex)} style={btnDanger}>
                Remove section
              </button>
            </div>
            <div style={{ marginBottom: 8, fontWeight: 600, color: '#555', fontSize: 13 }}>Subcategories:</div>
            <ul style={{
              listStyle: 'none',
              padding: 0,
              margin: '0 0 12px 0',
              ...((section.items || []).length > 0 && {
                maxHeight: 200,
                overflowY: 'auto',
              }),
            }}>
              {(section.items || []).map((item, itemIndex) => (
                <li key={itemIndex} style={{ padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {editing?.sectionIndex === sectionIndex && editing?.itemIndex === itemIndex ? (
                    <>
                      <input
                        value={editingValue}
                        onChange={(e) => setEditingValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') updateItem(sectionIndex, itemIndex, editingValue)
                          if (e.key === 'Escape') { setEditing(null); setEditingValue(''); }
                        }}
                        autoFocus
                        style={{ flex: 1, minWidth: 160, ...inputStyle }}
                      />
                      <button type="button" onClick={() => updateItem(sectionIndex, itemIndex, editingValue)} disabled={!editingValue.trim()} style={btnPrimary}>
                        Save
                      </button>
                      <button type="button" onClick={() => { setEditing(null); setEditingValue(''); }} style={btnSecondary}>
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <span style={{ flex: 1 }}>• {item}</span>
                      <button type="button" onClick={() => { setEditing({ sectionIndex, itemIndex }); setEditingValue(item); }} style={{ ...btnSecondary, padding: '6px 12px', fontSize: 14 }}>
                        Change
                      </button>
                      <button type="button" onClick={() => removeItem(sectionIndex, itemIndex)} style={btnDanger}>
                        Remove
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="text"
                value={newItemBySection[sectionIndex] ?? ''}
                onChange={(e) => setNewItemBySection((p) => ({ ...p, [sectionIndex]: e.target.value }))}
                onKeyDown={(e) => e.key === 'Enter' && addItem(sectionIndex, newItemBySection[sectionIndex])}
                placeholder="e.g. 9:00 Registration, 10:00 Photogenic Judging"
                style={{ flex: 1, minWidth: 200, ...inputStyle }}
              />
              <button type="button" onClick={() => addItem(sectionIndex, newItemBySection[sectionIndex])} disabled={!(newItemBySection[sectionIndex] || '').trim()} style={btnPrimary}>
                Add item
              </button>
            </div>
          </div>
        ))}

        <button type="button" onClick={addSection} style={{ ...btnPrimary, background: '#555', marginBottom: 16 }}>
          + Add section (header + items)
        </button>

        {sections.length === 0 && <p style={{ color: 'rgba(255,255,255,0.9)', margin: '0 0 16px 0' }}>Click &quot;Add section&quot; to get started.</p>}

        {hasContent && (
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center', marginTop: 16 }}>
            <button type="button" onClick={saveSchedule} disabled={saving} style={btnPrimary}>
              {saving ? 'Saving…' : 'Save schedule'}
            </button>
            <button type="button" onClick={handleShare} style={{ ...btnPrimary, background: '#16a34a' }}>
              Share schedule
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
