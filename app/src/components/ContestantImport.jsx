/**
 * Bulk import contestants from CSV.
 * Expected columns: name, number, email (optional), division (matches division name)
 * Header row optional; if present, first row is used to detect column order.
 */
import { useState, useMemo } from 'react'
import { collection, addDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { logDirectorAction } from '../lib/auditLog'
import { cardGlass } from '../theme'

function parseCSV(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  if (lines.length === 0) return []
  const rows = []
  for (const line of lines) {
    const cells = []
    let cell = ''
    let inQuotes = false
    for (let i = 0; i < line.length; i++) {
      const c = line[i]
      if (c === '"') {
        inQuotes = !inQuotes
      } else if ((c === ',' && !inQuotes) || c === '\t') {
        cells.push(cell.trim())
        cell = ''
      } else {
        cell += c
      }
    }
    cells.push(cell.trim())
    rows.push(cells)
  }
  return rows
}

function detectColumns(headerRow) {
  const h = headerRow.map((c) => (c || '').toLowerCase().trim())
  const nameIdx = h.findIndex((c) => c === 'name' || c === 'contestant' || c === 'contestant name')
  const numberIdx = h.findIndex((c) => c === 'number' || c === 'num' || c === '#')
  const emailIdx = h.findIndex((c) => c === 'email' || c === 'e-mail')
  const divisionIdx = h.findIndex((c) => c === 'division' || c === 'division name' || c === 'age group')
  return { nameIdx: nameIdx >= 0 ? nameIdx : 0, numberIdx: numberIdx >= 0 ? numberIdx : 1, emailIdx: emailIdx >= 0 ? emailIdx : -1, divisionIdx: divisionIdx >= 0 ? divisionIdx : -1, hasHeader: nameIdx >= 0 || numberIdx >= 0 || emailIdx >= 0 || divisionIdx >= 0 }
}

export default function ContestantImport({
  eventId,
  areas,
  divisions,
  contestants,
  onImported,
  onClose,
}) {
  const [_file, setFile] = useState(null)
  const [preview, setPreview] = useState([])
  const [importing, setImporting] = useState(false)
  const [error, setError] = useState('')
  const [importResult, setImportResult] = useState(null)

  const mandatoryAreaIds = useMemo(() => areas.filter((a) => a.mandatory !== false).map((a) => a.id), [areas])
  const divisionByName = useMemo(() => Object.fromEntries(divisions.map((d) => [(d.name || '').trim().toLowerCase(), d.id])), [divisions])
  const existingEmails = useMemo(() => new Set(contestants.filter((c) => c.email || c.signUpEmail).map((c) => (c.email || c.signUpEmail || '').trim().toLowerCase())), [contestants])

  function handleFileChange(e) {
    const f = e.target.files?.[0]
    setFile(f)
    setPreview([])
    setError('')
    setImportResult(null)
    if (!f) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const text = reader.result || ''
        const rows = parseCSV(text)
        if (rows.length === 0) {
          setError('CSV is empty or could not be parsed.')
          return
        }
        const { nameIdx, numberIdx, emailIdx, divisionIdx, hasHeader } = detectColumns(rows[0])
        const dataRows = hasHeader ? rows.slice(1) : rows
        const parsed = dataRows.map((row) => {
          const name = (row[nameIdx] || '').trim()
          const number = (row[numberIdx] || '').trim() || null
          const email = emailIdx >= 0 && row[emailIdx] ? (row[emailIdx] || '').trim() || null : null
          const divisionName = divisionIdx >= 0 && row[divisionIdx] ? (row[divisionIdx] || '').trim() : null
          const divisionId = divisionName ? divisionByName[divisionName.toLowerCase()] || null : null
          return { name, number, email, divisionId, _skip: !name }
        })
        setPreview(parsed)
      } catch (err) {
        setError(err.message || 'Could not parse CSV.')
      }
    }
    reader.readAsText(f, 'UTF-8')
  }

  async function handleImport() {
    const toImport = preview.filter((p) => !p._skip && p.name)
    if (toImport.length === 0) {
      setError('No valid rows to import. Each row needs at least a name.')
      return
    }
    setImporting(true)
    setError('')
    let added = 0
    let skipped = 0
    try {
      const maxOrder = Math.max(-1, ...contestants.map((c) => c.order ?? 999))
      for (let i = 0; i < toImport.length; i++) {
        const row = toImport[i]
        const emailLower = (row.email || '').toLowerCase()
        if (emailLower && existingEmails.has(emailLower)) {
          skipped++
          continue
        }
        await addDoc(collection(db, 'events', eventId, 'contestants'), {
          name: row.name,
          number: row.number,
          email: emailLower || null,
          signUpEmail: emailLower || null,
          areaIds: mandatoryAreaIds.length > 0 ? mandatoryAreaIds : (areas[0] ? [areas[0].id] : []),
          divisionId: row.divisionId || null,
          order: maxOrder + 1 + i,
        })
        added++
        if (row.email) existingEmails.add(emailLower)
      }
      if (added > 0) {
        await logDirectorAction(eventId, 'contestant_import', { count: added, source: 'csv' })
      }
      setImportResult({ added, skipped })
      onImported?.()
    } catch (err) {
      setError(err.message || 'Import failed.')
    }
    setImporting(false)
  }

  const validCount = preview.filter((p) => !p._skip && p.name).length

  return (
    <div style={{ padding: 24, ...cardGlass, borderRadius: 16, marginTop: 16 }}>
      <h3 style={{ margin: '0 0 16px 0', fontSize: 18, color: '#fff' }}>Import contestants from CSV</h3>
      <p style={{ margin: '0 0 16px 0', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>
        CSV columns: name, number (optional), email (optional), division (optional). First row can be headers.
      </p>
      <input
        type="file"
        accept=".csv"
        onChange={handleFileChange}
        style={{ marginBottom: 16, fontSize: 14 }}
      />
      {error && <p style={{ margin: '0 0 16px 0', color: '#e57373', fontSize: 14 }}>{error}</p>}
      {importResult && (
        <p style={{ margin: '0 0 16px 0', color: '#81c784', fontSize: 14 }}>
          Imported {importResult.added} contestant{importResult.added !== 1 ? 's' : ''}
          {importResult.skipped > 0 ? `, skipped ${importResult.skipped} duplicate(s) by email` : ''}.
        </p>
      )}
      {preview.length > 0 && (
        <>
          <div style={{ maxHeight: 200, overflow: 'auto', marginBottom: 16, background: 'rgba(0,0,0,0.2)', borderRadius: 8, padding: 12 }}>
            <table style={{ width: '100%', fontSize: 13, color: '#fff', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.3)' }}>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>Name</th>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>Number</th>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>Email</th>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>Division</th>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {preview.slice(0, 15).map((row, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                    <td style={{ padding: '6px 8px' }}>{row.name || '—'}</td>
                    <td style={{ padding: '6px 8px' }}>{row.number || '—'}</td>
                    <td style={{ padding: '6px 8px' }}>{row.email || '—'}</td>
                    <td style={{ padding: '6px 8px' }}>{row.divisionId ? divisions.find((d) => d.id === row.divisionId)?.name : '—'}</td>
                    <td style={{ padding: '6px 8px', color: row._skip ? '#e57373' : '#81c784' }}>{row._skip ? 'Skip (no name)' : 'Import'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {preview.length > 15 && <p style={{ margin: '8px 0 0 0', fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>… and {preview.length - 15} more</p>}
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button onClick={handleImport} disabled={importing || validCount === 0} style={{ padding: '10px 20px', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 8, cursor: importing || validCount === 0 ? 'not-allowed' : 'pointer', opacity: importing || validCount === 0 ? 0.6 : 1 }}>
              {importing ? 'Importing…' : `Import ${validCount} contestant${validCount !== 1 ? 's' : ''}`}
            </button>
            <button onClick={onClose} style={{ padding: '10px 20px', background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.4)', borderRadius: 8, cursor: 'pointer' }}>
              Close
            </button>
          </div>
        </>
      )}
    </div>
  )
}
