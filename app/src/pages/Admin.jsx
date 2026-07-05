import { useState, useEffect, useMemo } from 'react'
import { signOut } from 'firebase/auth'
import { Link, useLocation } from 'react-router-dom'
import { collection, getDocs, doc, getDoc, updateDoc, deleteDoc, query, orderBy } from 'firebase/firestore'
import { auth, db, functions, httpsCallable } from '../firebase'
import { cardGlass } from '../theme'
import ConfirmDialog from '../components/ConfirmDialog'
import PromptDialog from '../components/PromptDialog'

const boxStyle = { padding: 24, ...cardGlass, borderRadius: 20, marginBottom: 24 }
const btnPrimary = { padding: '10px 20px', background: '#f0f0f0', color: '#1a1a2e', border: 'none', borderRadius: 8, cursor: 'pointer' }
const btnSecondary = { padding: '8px 16px', background: '#e8e8e8', color: '#1a1a2e', border: '1px solid #ccc', borderRadius: 8, cursor: 'pointer' }
const inputStyle = { width: '100%', padding: 10, fontSize: 14, border: '1px solid #ccc', borderRadius: 8 }

const ROLES = ['user', 'director', 'judge']
const VIOLATION_TYPES = ['Inappropriate content', 'Harassment', 'Spam', 'Policy violation', 'Other']

export default function Admin() {
  const location = useLocation()
  const [users, setUsers] = useState([])
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(null)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [suspendedFilter, setSuspendedFilter] = useState('all')
  const [violationsFilter, setViolationsFilter] = useState('all')
  const [violationModal, setViolationModal] = useState(null)
  const [postsModal, setPostsModal] = useState(null)
  const [privateDetailsUser, setPrivateDetailsUser] = useState(null)
  const [reports, setReports] = useState([])
  const [reportsLoading, setReportsLoading] = useState(true)
  const [reportsFilter, setReportsFilter] = useState('pending')
  const [disputes, setDisputes] = useState([])
  const [disputesLoading, setDisputesLoading] = useState(true)
  const [confirmDialog, setConfirmDialog] = useState({ open: false })
  const [promptDialog, setPromptDialog] = useState({ open: false })

  useEffect(() => {
    async function load() {
      try {
        const [usersSnap, eventsSnap] = await Promise.all([
          getDocs(collection(db, 'users')),
          getDocs(collection(db, 'events')),
        ])
        const userList = usersSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        const privateProfiles = await Promise.all(
          userList.map((u) => getDoc(doc(db, 'users', u.id, 'private', 'profile')))
        )
        const merged = userList.map((u, i) => {
          const priv = privateProfiles[i]?.exists() ? privateProfiles[i].data() : {}
          return { ...u, firstName: u.firstName || priv.firstName, lastName: u.lastName || priv.lastName, address: priv.address, phoneNumber: priv.phoneNumber, dateOfBirth: priv.dateOfBirth }
        })
        setUsers(merged)
        const eventList = eventsSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        eventList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
        setEvents(eventList)
      } catch (e) {
        console.error(e)
      }
      setLoading(false)
    }
    load()
  }, [])

  useEffect(() => {
    const hash = location.hash?.replace(/^#/, '')
    if (hash && document.getElementById(hash)) {
      setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' }), 100)
    }
  }, [location.hash])

  useEffect(() => {
    async function loadReports() {
      setReportsLoading(true)
      try {
        const q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'))
        const snap = await getDocs(q)
        setReports(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      } catch (e) {
        console.error(e)
      }
      setReportsLoading(false)
    }
    loadReports()
  }, [])

  useEffect(() => {
    async function loadDisputes() {
      setDisputesLoading(true)
      try {
        const q = query(collection(db, 'chargebackDisputes'), orderBy('receivedAt', 'desc'))
        const snap = await getDocs(q)
        setDisputes(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      } catch (e) {
        console.error(e)
      }
      setDisputesLoading(false)
    }
    loadDisputes()
  }, [])

  const filteredUsers = useMemo(() => {
    let list = users
    if (roleFilter !== 'all') {
      list = list.filter((u) => u.role === roleFilter)
    }
    if (suspendedFilter === 'suspended') {
      list = list.filter((u) => u.suspended === true)
    } else if (suspendedFilter === 'active') {
      list = list.filter((u) => !u.suspended)
    }
    if (violationsFilter === 'has_violations') {
      list = list.filter((u) => (u.violationCount || 0) > 0)
    } else if (violationsFilter === 'no_violations') {
      list = list.filter((u) => !(u.violationCount || 0))
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter(
        (u) =>
          (u.email || '').toLowerCase().includes(q) ||
          (u.username || '').toLowerCase().includes(q) ||
          (u.firstName || '').toLowerCase().includes(q) ||
          (u.lastName || '').toLowerCase().includes(q)
      )
    }
    return list
  }, [users, roleFilter, suspendedFilter, violationsFilter, search])

  async function setDirectorAccess(userId, value) {
    setUpdating(userId)
    try {
      await updateDoc(doc(db, 'users', userId), { directorAccess: value })
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, directorAccess: value } : u)))
    } catch (e) {
      console.error(e)
    }
    setUpdating(null)
  }

  async function changeRole(userId, newRole) {
    setUpdating(userId)
    try {
      const updates = { role: newRole }
      if (newRole === 'director') {
        updates.directorAccess = null
      } else {
        updates.directorAccess = null
      }
      await updateDoc(doc(db, 'users', userId), updates)
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, ...updates } : u)))
    } catch (e) {
      console.error(e)
    }
    setUpdating(null)
  }

  async function updateReportStatus(reportId, status) {
    try {
      await updateDoc(doc(db, 'reports', reportId), { status, updatedAt: new Date().toISOString() })
      setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status } : r)))
    } catch (e) {
      console.error(e)
    }
  }

  async function suspendUser(userId, reason = '') {
    setUpdating(userId)
    try {
      const updates = {
        suspended: true,
        suspendedAt: new Date().toISOString(),
        suspendedReason: (reason || '').trim() || null,
        suspendedBy: auth.currentUser?.uid,
      }
      await updateDoc(doc(db, 'users', userId), updates)
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, ...updates } : u)))
      setPromptDialog({ open: false })
    } catch (e) {
      console.error(e)
    }
    setUpdating(null)
  }

  async function unsuspendUser(userId) {
    setUpdating(userId)
    try {
      const updates = { suspended: false, suspendedAt: null, suspendedReason: null, suspendedBy: null }
      await updateDoc(doc(db, 'users', userId), updates)
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, ...updates } : u)))
    } catch (e) {
      console.error(e)
    }
    setUpdating(null)
  }

  async function deleteUser(userId, username) {
    setConfirmDialog({
      open: true,
      title: 'Delete account',
      message: `Permanently delete account for ${username || userId}? This cannot be undone.`,
      confirmLabel: 'Delete',
      onConfirm: async () => {
        setConfirmDialog({ open: false })
        setUpdating(userId)
        try {
          const adminDelete = httpsCallable(functions, 'adminDeleteUser')
          await adminDelete({ userId })
          setUsers((prev) => prev.filter((u) => u.id !== userId))
        } catch (e) {
          console.error(e)
          alert(e.message || 'Could not delete account.')
        }
        setUpdating(null)
      },
      onCancel: () => setConfirmDialog({ open: false }),
    })
  }

  async function addViolation(userId, type, note) {
    setUpdating(userId)
    try {
      const user = users.find((u) => u.id === userId)
      const violations = Array.isArray(user?.violations) ? [...user.violations] : []
      violations.push({
        type,
        note: note || '',
        date: new Date().toISOString(),
        addedBy: auth.currentUser?.uid,
      })
      const violationCount = (user?.violationCount || 0) + 1
      const updates = { violations, violationCount, lastViolationAt: new Date().toISOString() }
      await updateDoc(doc(db, 'users', userId), updates)
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, ...updates } : u)))
      setViolationModal(null)
    } catch (e) {
      console.error(e)
    }
    setUpdating(null)
  }

  async function disableEvent(eventId) {
    setUpdating(eventId)
    try {
      await updateDoc(doc(db, 'events', eventId), { disabled: true, disabledAt: new Date().toISOString() })
      setEvents((prev) => prev.map((e) => (e.id === eventId ? { ...e, disabled: true } : e)))
    } catch (e) {
      console.error(e)
    }
    setUpdating(null)
  }

  async function enableEvent(eventId) {
    setUpdating(eventId)
    try {
      await updateDoc(doc(db, 'events', eventId), { disabled: false, disabledAt: null })
      setEvents((prev) => prev.map((e) => (e.id === eventId ? { ...e, disabled: false } : e)))
    } catch (e) {
      console.error(e)
    }
    setUpdating(null)
  }

  async function deleteEvent(eventId) {
    setConfirmDialog({
      open: true,
      title: 'Delete event',
      message: 'Permanently delete this event? This cannot be undone.',
      confirmLabel: 'Delete',
      onConfirm: async () => {
        setConfirmDialog({ open: false })
        setUpdating(eventId)
        try {
          await deleteDoc(doc(db, 'events', eventId))
          setEvents((prev) => prev.filter((e) => e.id !== eventId))
        } catch (e) {
          console.error(e)
        }
        setUpdating(null)
      },
      onCancel: () => setConfirmDialog({ open: false }),
    })
  }

  async function openPostsModal(event) {
    try {
      const postsSnap = await getDocs(collection(db, 'events', event.id, 'posts'))
      const postsList = postsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      setPostsModal({ eventId: event.id, eventName: event.name, posts: postsList })
    } catch (e) {
      console.error(e)
    }
  }

  async function deletePost(eventId, postId) {
    setUpdating(postId)
    try {
      await deleteDoc(doc(db, 'events', eventId, 'posts', postId))
      setPostsModal((prev) => prev && prev.eventId === eventId ? { ...prev, posts: prev.posts.filter((p) => p.id !== postId) } : prev)
    } catch (e) {
      console.error(e)
    }
    setUpdating(null)
  }

  const roleCounts = useMemo(() => {
    const counts = { user: 0, director: 0, judge: 0, admin: 0 }
    users.forEach((u) => {
      if (u.role && counts[u.role] !== undefined) counts[u.role]++
    })
    return counts
  }, [users])

  const suspendedCount = useMemo(() => users.filter((u) => u.suspended).length, [users])
  const violationsCount = useMemo(() => users.filter((u) => (u.violationCount || 0) > 0).length, [users])

  const recentSignups = useMemo(() => users.slice(0, 8), [users])

  function printReport(type) {
    const date = new Date().toLocaleString()
    const label = type.charAt(0).toUpperCase() + type.slice(1)
    let html = `<html><head><title>Crown Hub ${label} Report</title><style>body{font-family:sans-serif;padding:24px;color:#333}table{border-collapse:collapse;width:100%;margin:16px 0}th,td{border:1px solid #ddd;padding:10px;text-align:left}th{background:#f5f5f5}</style></head><body>`
    html += `<h1>Crown Hub — ${label} Report</h1><p>Generated: ${date}</p>`
    if (type === 'financial' || type === 'full') {
      html += `<h2>Chargeback disputes</h2>`
      if (disputes.length === 0) html += '<p>No disputes.</p>'
      else {
        html += '<table><tr><th>Dispute ID</th><th>Charge</th><th>Amount</th><th>Reason</th><th>Status</th><th>Received</th></tr>'
        disputes.forEach((d) => {
          html += `<tr><td>${d.disputeId || '—'}</td><td>${d.chargeId || '—'}</td><td>$${((d.amount || 0) / 100).toFixed(2)}</td><td>${(d.reason || '—').replace(/_/g, ' ')}</td><td>${d.status || '—'}</td><td>${d.receivedAt?.toDate ? d.receivedAt.toDate().toLocaleString() : d.receivedAt ? new Date(d.receivedAt).toLocaleString() : '—'}</td></tr>`
        })
        html += '</table>'
      }
      html += `<h2>Content reports summary</h2><p>Total: ${reports.length} (Pending: ${reports.filter((r) => r.status === 'pending').length})</p>`
    }
    if (type === 'users' || type === 'full') {
      html += `<h2>Users (${users.length})</h2><table><tr><th>Username</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th></tr>`
      users.forEach((u) => {
        html += `<tr><td>${u.username || '—'}</td><td>${u.email || '—'}</td><td>${u.role || '—'}</td><td>${u.suspended ? 'Suspended' : 'Active'}</td><td>${u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</td></tr>`
      })
      html += '</table>'
    }
    if (type === 'events' || type === 'full') {
      html += `<h2>Events (${events.length})</h2><table><tr><th>Event</th><th>Director ID</th><th>Date</th><th>Status</th></tr>`
      events.forEach((ev) => {
        const dir = users.find((u) => u.id === ev.directorId)
        html += `<tr><td>${ev.name || '—'}</td><td>${dir?.username || dir?.email || ev.directorId || '—'}</td><td>${ev.date || '—'}</td><td>${ev.disabled ? 'Disabled' : 'Active'}</td></tr>`
      })
      html += '</table>'
    }
    html += '</body></html>'
    const w = window.open('', '_blank')
    w.document.write(html)
    w.document.close()
    w.focus()
    setTimeout(() => { w.print(); w.close() }, 500)
  }

  return (
    <>
    <div style={{ padding: 24, maxWidth: 960 }}>
      <h1 style={{ color: '#fff', marginBottom: 8 }}>Crown Hub — Admin</h1>
      <p style={{ color: 'rgba(255,255,255,0.9)', marginBottom: 24 }}>Manage users, roles, and director access.</p>

      <div id="dashboard" style={boxStyle}>
        <h2 style={{ margin: '0 0 16px 0', fontSize: 18 }}>Platform stats</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 16, marginBottom: 24 }}>
          <div style={{ padding: 16, background: '#f8f8f8', borderRadius: 8, textAlign: 'center' }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#1a1a2e' }}>{users.length}</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.9)' }}>Total users</div>
          </div>
          <div style={{ padding: 16, background: '#f8f8f8', borderRadius: 8, textAlign: 'center' }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#1a1a2e' }}>{roleCounts.director}</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.9)' }}>Directors</div>
          </div>
          <div style={{ padding: 16, background: '#f8f8f8', borderRadius: 8, textAlign: 'center' }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#1a1a2e' }}>{roleCounts.judge}</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.9)' }}>Judges</div>
          </div>
          <div style={{ padding: 16, background: '#f8f8f8', borderRadius: 8, textAlign: 'center' }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#1a1a2e' }}>{events.length}</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.9)' }}>Events</div>
          </div>
        </div>
        <h3 style={{ margin: '0 0 12px 0', fontSize: 15 }}>Recent signups</h3>
        {recentSignups.length === 0 ? (
          <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0, fontSize: 14 }}>No users yet.</p>
        ) : (
          <ul style={{ margin: 0, paddingLeft: 20, fontSize: 14, color: 'rgba(255,255,255,0.95)' }}>
            {recentSignups.map((u) => (
              <li key={u.id} style={{ marginBottom: 6 }}>
                <strong>{u.username || u.email}</strong>
                {u.firstName && u.lastName && ` — ${u.firstName} ${u.lastName}`}
                <span style={{ color: 'rgba(255,255,255,0.8)', marginLeft: 8, fontSize: 12 }}>
                  {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : ''}
                </span>
                <span style={{ textTransform: 'capitalize', marginLeft: 8, fontSize: 12, color: 'rgba(255,255,255,0.9)' }}>({u.role || 'user'})</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div id="events" style={boxStyle}>
        <h2 style={{ margin: '0 0 16px 0', fontSize: 18 }}>Events</h2>
        <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>
          Disable events to hide them from users, judges, and directors. Delete to remove permanently. Manage posts to remove inappropriate content.
        </p>
        {loading ? (
          <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0 }}>Loading events…</p>
        ) : events.length === 0 ? (
          <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0 }}>No events yet.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #eee', textAlign: 'left' }}>
                  <th style={{ padding: '10px 12px' }}>Event</th>
                  <th style={{ padding: '10px 12px' }}>Director</th>
                  <th style={{ padding: '10px 12px' }}>Date</th>
                  <th style={{ padding: '10px 12px' }}>Status</th>
                  <th style={{ padding: '10px 12px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => {
                  const director = users.find((u) => u.id === ev.directorId)
                  return (
                    <tr key={ev.id} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ padding: '12px' }}>
                        <strong>{ev.name || '—'}</strong>
                        {ev.location && <span style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.9)' }}>{ev.location}</span>}
                      </td>
                      <td style={{ padding: '12px', color: 'rgba(255,255,255,0.9)' }}>{director?.username || director?.email || ev.directorId || '—'}</td>
                      <td style={{ padding: '12px', color: 'rgba(255,255,255,0.9)', fontSize: 12 }}>{ev.date || '—'}</td>
                      <td style={{ padding: '12px' }}>
                        <span style={{ color: ev.disabled ? '#c00' : '#0a0', fontWeight: 500 }}>
                          {ev.disabled ? 'Disabled' : 'Active'}
                        </span>
                      </td>
                      <td style={{ padding: '12px' }}>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                          {ev.disabled ? (
                            <button
                              onClick={() => enableEvent(ev.id)}
                              disabled={updating === ev.id}
                              style={{ ...btnSecondary, padding: '6px 12px', fontSize: 12, color: '#0a0', borderColor: '#0a0' }}
                            >
                              {updating === ev.id ? '…' : 'Enable'}
                            </button>
                          ) : (
                            <button
                              onClick={() => disableEvent(ev.id)}
                              disabled={updating === ev.id}
                              style={{ padding: '6px 12px', fontSize: 12, background: '#c00', color: '#111', border: 'none', borderRadius: 6, cursor: 'pointer' }}
                            >
                              {updating === ev.id ? '…' : 'Disable'}
                            </button>
                          )}
                          <button
                            onClick={() => deleteEvent(ev.id)}
                            disabled={updating === ev.id}
                            style={{ ...btnSecondary, padding: '6px 12px', fontSize: 12, color: '#c00', borderColor: '#c00' }}
                          >
                            {updating === ev.id ? '…' : 'Delete'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openPostsModal(ev)}
                            style={{ ...btnSecondary, padding: '6px 12px', fontSize: 12 }}
                          >
                            Manage posts
                          </button>
                          <Link
                            to={`/admin/event/${ev.id}/judge-scores`}
                            style={{ ...btnSecondary, padding: '6px 12px', fontSize: 12, textDecoration: 'none', display: 'inline-block', textAlign: 'center' }}
                          >
                            Judge scores fix
                          </Link>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div id="reports" style={boxStyle}>
        <h2 style={{ margin: '0 0 16px 0', fontSize: 18 }}>Content reports</h2>
        <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>
          Reports submitted by users for posts, profiles, and marketplace listings. Review and take action as needed.
        </p>
        <div style={{ marginBottom: 16 }}>
          <select
            value={reportsFilter}
            onChange={(e) => setReportsFilter(e.target.value)}
            style={{ ...inputStyle, maxWidth: 160 }}
          >
            <option value="all">All reports</option>
            <option value="pending">Pending ({reports.filter((r) => r.status === 'pending').length})</option>
            <option value="reviewed">Reviewed</option>
            <option value="dismissed">Dismissed</option>
          </select>
        </div>
        {reportsLoading ? (
          <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0 }}>Loading reports…</p>
        ) : reports.filter((r) => reportsFilter === 'all' || r.status === reportsFilter).length === 0 ? (
          <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0 }}>No reports{reportsFilter !== 'all' ? ` with status "${reportsFilter}"` : ''}.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #eee', textAlign: 'left' }}>
                  <th style={{ padding: '10px 12px' }}>Type</th>
                  <th style={{ padding: '10px 12px' }}>Reported item</th>
                  <th style={{ padding: '10px 12px' }}>Reason</th>
                  <th style={{ padding: '10px 12px' }}>Reporter</th>
                  <th style={{ padding: '10px 12px' }}>Date</th>
                  <th style={{ padding: '10px 12px' }}>Status</th>
                  <th style={{ padding: '10px 12px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.filter((r) => reportsFilter === 'all' || r.status === reportsFilter).map((r) => (
                  <tr key={r.id} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '12px', textTransform: 'capitalize' }}>{r.itemType}</td>
                    <td style={{ padding: '12px', color: 'rgba(255,255,255,0.95)' }}>
                      {r.itemLabel || r.itemId}
                      {r.eventId && <span style={{ display: 'block', fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>Event: {r.eventId}</span>}
                    </td>
                    <td style={{ padding: '12px', color: 'rgba(255,255,255,0.95)' }}>{r.reason}</td>
                    <td style={{ padding: '12px', fontSize: 13, color: 'rgba(255,255,255,0.9)' }}>{r.reporterEmail || r.reporterId || '—'}</td>
                    <td style={{ padding: '12px', fontSize: 12, color: 'rgba(255,255,255,0.8)' }}>{r.createdAt ? new Date(r.createdAt).toLocaleString() : '—'}</td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ color: r.status === 'pending' ? '#b45309' : r.status === 'reviewed' ? '#0a0' : 'rgba(255,255,255,0.6)', fontWeight: 500, textTransform: 'capitalize' }}>
                        {r.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px' }}>
                      {r.status === 'pending' && (
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button
                            onClick={() => updateReportStatus(r.id, 'reviewed')}
                            style={{ ...btnSecondary, padding: '6px 12px', fontSize: 12, color: '#0a0', borderColor: '#0a0' }}
                          >
                            Mark reviewed
                          </button>
                          <button
                            onClick={() => updateReportStatus(r.id, 'dismissed')}
                            style={{ ...btnSecondary, padding: '6px 12px', fontSize: 12, color: '#666', borderColor: '#999' }}
                          >
                            Dismiss
                          </button>
                        </div>
                      )}
                      {r.description && (
                        <div style={{ marginTop: 4, fontSize: 12, color: 'rgba(255,255,255,0.8)', maxWidth: 200 }}>
                          Note: {r.description.slice(0, 80)}{r.description.length > 80 ? '…' : ''}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div id="disputes" style={boxStyle}>
        <h2 style={{ margin: '0 0 16px 0', fontSize: 18 }}>Chargeback disputes</h2>
        <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>
          Payment disputes from Stripe. Respond in the <a href="https://dashboard.stripe.com/disputes" target="_blank" rel="noopener noreferrer" style={{ color: '#60a5fa', textDecoration: 'underline' }}>Stripe Dashboard</a> before the deadline.
        </p>
        {disputesLoading ? (
          <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0 }}>Loading disputes…</p>
        ) : disputes.length === 0 ? (
          <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0 }}>No chargeback disputes yet.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #eee', textAlign: 'left' }}>
                  <th style={{ padding: '10px 12px' }}>Dispute ID</th>
                  <th style={{ padding: '10px 12px' }}>Charge</th>
                  <th style={{ padding: '10px 12px' }}>Amount</th>
                  <th style={{ padding: '10px 12px' }}>Reason</th>
                  <th style={{ padding: '10px 12px' }}>Status</th>
                  <th style={{ padding: '10px 12px' }}>Type</th>
                  <th style={{ padding: '10px 12px' }}>Received</th>
                </tr>
              </thead>
              <tbody>
                {disputes.map((d) => (
                  <tr key={d.id} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '12px', fontFamily: 'monospace', fontSize: 12 }}>
                      <a href={`https://dashboard.stripe.com/disputes/${d.disputeId}`} target="_blank" rel="noopener noreferrer" style={{ color: '#60a5fa', textDecoration: 'underline' }}>
                        {d.disputeId}
                      </a>
                    </td>
                    <td style={{ padding: '12px', fontFamily: 'monospace', fontSize: 12, color: 'rgba(255,255,255,0.95)' }}>{d.chargeId || '—'}</td>
                    <td style={{ padding: '12px', color: 'rgba(255,255,255,0.95)' }}>${((d.amount || 0) / 100).toFixed(2)}</td>
                    <td style={{ padding: '12px', color: 'rgba(255,255,255,0.95)', textTransform: 'capitalize' }}>{d.reason ? String(d.reason).replace(/_/g, ' ') : '—'}</td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ color: d.status === 'warning_needs_response' || d.status === 'needs_response' ? '#b45309' : d.status === 'won' ? '#0a0' : 'rgba(255,255,255,0.8)', fontWeight: 500, textTransform: 'capitalize', fontSize: 12 }}>
                        {d.status || '—'}
                      </span>
                    </td>
                    <td style={{ padding: '12px', fontSize: 12, color: 'rgba(255,255,255,0.9)' }}>{d.eventType === 'charge.dispute.created' ? 'Created' : 'Updated'}</td>
                    <td style={{ padding: '12px', fontSize: 12, color: 'rgba(255,255,255,0.8)' }}>
                      {d.receivedAt?.toDate ? d.receivedAt.toDate().toLocaleString() : d.receivedAt ? new Date(d.receivedAt).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div id="billing" style={boxStyle}>
        <h2 style={{ margin: '0 0 16px 0', fontSize: 18 }}>Billing & subscriptions</h2>
        <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>
          Directors subscribe via Stripe. Paid subscribers get automatic access. You can still grant free access manually.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 16, marginBottom: 20 }}>
          <div style={{ padding: 16, background: '#f0fdf4', borderRadius: 8, textAlign: 'center' }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#15803d' }}>{users.filter((u) => u.role === 'director' && u.directorAccess === 'paid').length}</div>
            <div style={{ fontSize: 12, color: '#166534' }}>Paid (monthly)</div>
          </div>
          <div style={{ padding: 16, background: '#eff6ff', borderRadius: 8, textAlign: 'center' }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#1d4ed8' }}>{users.filter((u) => u.role === 'director' && u.directorAccess === 'paid_one_time').length}</div>
            <div style={{ fontSize: 12, color: '#1e40af' }}>Paid one-time</div>
          </div>
          <div style={{ padding: 16, background: '#fefce8', borderRadius: 8, textAlign: 'center' }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#a16207' }}>{users.filter((u) => u.role === 'director' && u.directorAccess === 'free').length}</div>
            <div style={{ fontSize: 12, color: '#854d0e' }}>Free (admin granted)</div>
          </div>
          <div style={{ padding: 16, background: '#fef2f2', borderRadius: 8, textAlign: 'center' }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#b91c1c' }}>{users.filter((u) => u.role === 'director' && !u.directorAccess).length}</div>
            <div style={{ fontSize: 12, color: '#991b1b' }}>No access</div>
          </div>
        </div>
        <p style={{ margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.9)' }}>
          Setup: Configure Stripe keys and webhook. See <code style={{ background: '#f0f0f0', color: '#333', padding: '2px 6px', borderRadius: 4 }}>STRIPE_BILLING_SETUP.md</code>
        </p>
      </div>

      <div id="users" style={boxStyle}>
        <h2 style={{ margin: '0 0 16px 0', fontSize: 18 }}>Users & roles</h2>
        <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>
          Search by email or username. Change roles or grant director access.
        </p>

        <div style={{ display: 'flex', gap: 16, marginBottom: 20, flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Search email, username, name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ ...inputStyle, maxWidth: 280 }}
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            style={{ ...inputStyle, maxWidth: 140 }}
          >
            <option value="all">All roles</option>
            <option value="user">Users ({roleCounts.user})</option>
            <option value="director">Directors ({roleCounts.director})</option>
            <option value="judge">Judges ({roleCounts.judge})</option>
            <option value="admin">Admins ({roleCounts.admin})</option>
          </select>
          <select
            value={suspendedFilter}
            onChange={(e) => setSuspendedFilter(e.target.value)}
            style={{ ...inputStyle, maxWidth: 140 }}
          >
            <option value="all">All status</option>
            <option value="suspended">Suspended ({suspendedCount})</option>
            <option value="active">Active</option>
          </select>
          <select
            value={violationsFilter}
            onChange={(e) => setViolationsFilter(e.target.value)}
            style={{ ...inputStyle, maxWidth: 160 }}
          >
            <option value="all">All violations</option>
            <option value="has_violations">Has violations ({violationsCount})</option>
            <option value="no_violations">No violations</option>
          </select>
        </div>

        {loading ? (
          <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0 }}>Loading users…</p>
        ) : filteredUsers.length === 0 ? (
          <p style={{ color: 'rgba(255,255,255,0.9)', margin: 0 }}>No users match.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #eee', textAlign: 'left' }}>
                  <th style={{ padding: '10px 12px' }}>User</th>
                  <th style={{ padding: '10px 12px' }}>Email</th>
                  <th style={{ padding: '10px 12px' }}>Role</th>
                  <th style={{ padding: '10px 12px' }}>Status</th>
                  <th style={{ padding: '10px 12px' }}>Violations</th>
                  <th style={{ padding: '10px 12px' }}>Joined</th>
                  <th style={{ padding: '10px 12px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u.id} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '12px' }}>
                      <strong>{u.username || '—'}</strong>
                      {u.firstName && u.lastName && (
                        <span style={{ color: 'rgba(255,255,255,0.9)', display: 'block', fontSize: 12 }}>{u.firstName} {u.lastName}</span>
                      )}
                    </td>
                    <td style={{ padding: '12px', color: 'rgba(255,255,255,0.9)' }}>{u.email || '—'}</td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ textTransform: 'capitalize' }}>{u.role || '—'}</span>
                      {u.role === 'director' && (
                        <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.8)', marginLeft: 4 }}>
                          {u.directorAccess === 'free' ? '(free)' : u.directorAccess === 'paid' ? '(paid)' : u.directorAccess === 'paid_one_time' ? '(pay-per-event)' : '(no access)'}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ color: u.suspended ? '#c00' : '#0a0', fontWeight: 500 }}>
                        {u.suspended ? 'Suspended' : 'Active'}
                      </span>
                    </td>
                    <td style={{ padding: '12px', color: 'rgba(255,255,255,0.9)' }}>
                      {(u.violationCount || 0) > 0 ? (
                        <span style={{ color: '#c00', fontWeight: 500 }}>{u.violationCount}</span>
                      ) : (
                        '0'
                      )}
                    </td>
                    <td style={{ padding: '12px', color: 'rgba(255,255,255,0.9)', fontSize: 12 }}>
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                        {u.role !== 'admin' && (
                          <select
                            value={u.role || 'user'}
                            onChange={(e) => changeRole(u.id, e.target.value)}
                            disabled={updating === u.id}
                            style={{ padding: '6px 10px', fontSize: 13, border: '1px solid #ccc', borderRadius: 6, cursor: 'pointer' }}
                          >
                            {ROLES.map((r) => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>
                        )}
                        {u.role === 'director' && (
                          u.directorAccess !== 'free' ? (
                            <button
                              onClick={() => setDirectorAccess(u.id, 'free')}
                              disabled={updating === u.id}
                              style={{ ...btnPrimary, padding: '6px 12px', fontSize: 12 }}
                            >
                              {updating === u.id ? '…' : 'Grant free'}
                            </button>
                          ) : (
                            <button
                              onClick={() => setDirectorAccess(u.id, null)}
                              disabled={updating === u.id}
                              style={{ ...btnSecondary, padding: '6px 12px', fontSize: 12 }}
                            >
                              {updating === u.id ? '…' : 'Revoke free'}
                            </button>
                          )
                        )}
                        {u.role !== 'admin' && (
                          u.suspended ? (
                            <button
                              onClick={() => unsuspendUser(u.id)}
                              disabled={updating === u.id}
                              style={{ ...btnSecondary, padding: '6px 12px', fontSize: 12, color: '#0a0', borderColor: '#0a0' }}
                            >
                              {updating === u.id ? '…' : 'Unsuspend'}
                            </button>
                          ) : (
                            <button
                              onClick={() => setPromptDialog({ open: true, title: 'Suspend user', message: 'Enter a reason for suspension (optional):', placeholder: 'Reason for suspension (optional)', userId: u.id })}
                              disabled={updating === u.id}
                              style={{ padding: '6px 12px', fontSize: 12, background: '#c00', color: '#111', border: 'none', borderRadius: 6, cursor: 'pointer' }}
                            >
                              {updating === u.id ? '…' : 'Suspend'}
                            </button>
                          )
                        )}
                        {(u.address || u.phoneNumber || u.dateOfBirth || u.firstName || u.lastName) && (
                          <button
                            onClick={() => setPrivateDetailsUser(u)}
                            style={{ ...btnSecondary, padding: '6px 12px', fontSize: 12 }}
                          >
                            View private
                          </button>
                        )}
                        {u.role !== 'admin' && (
                          <button
                            onClick={() => setViolationModal({ userId: u.id, username: u.username || u.email })}
                            disabled={updating === u.id}
                            style={{ ...btnSecondary, padding: '6px 12px', fontSize: 12 }}
                          >
                            Add violation
                          </button>
                        )}
                        <Link
                          to={`/admin/user/${u.id}`}
                          style={{ ...btnSecondary, padding: '6px 12px', fontSize: 12, textDecoration: 'none' }}
                        >
                          View
                        </Link>
                        {u.role !== 'admin' && (
                          <button
                            onClick={() => deleteUser(u.id, u.username || u.email)}
                            disabled={updating === u.id}
                            style={{ padding: '6px 12px', fontSize: 12, background: '#8b0000', color: '#111', border: 'none', borderRadius: 6, cursor: 'pointer' }}
                          >
                            {updating === u.id ? '…' : 'Delete'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div style={boxStyle}>
        <h2 style={{ margin: '0 0 16px 0', fontSize: 18 }}>Print reports</h2>
        <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.9)', fontSize: 14 }}>
          Generate and print reports for records, financial data, and platform metrics.
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button
            onClick={() => printReport('financial')}
            style={{ ...btnSecondary, padding: '10px 20px' }}
          >
            Print financial report
          </button>
          <button
            onClick={() => printReport('users')}
            style={{ ...btnSecondary, padding: '10px 20px' }}
          >
            Print users report
          </button>
          <button
            onClick={() => printReport('events')}
            style={{ ...btnSecondary, padding: '10px 20px' }}
          >
            Print events report
          </button>
          <button
            onClick={() => printReport('full')}
            style={{ ...btnSecondary, padding: '10px 20px' }}
          >
            Print full report
          </button>
        </div>
      </div>

      <div>
        <button onClick={() => signOut(auth)} style={btnSecondary}>
          Sign out
        </button>
      </div>

      {violationModal && (
        <ViolationModal
          user={violationModal}
          violationTypes={VIOLATION_TYPES}
          onClose={() => setViolationModal(null)}
          onSubmit={(type, note) => {
            addViolation(violationModal.userId, type, note)
          }}
          loading={updating === violationModal.userId}
        />
      )}

      {privateDetailsUser && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
          onClick={() => setPrivateDetailsUser(null)}
        >
          <div
            style={{ ...cardGlass, borderRadius: 20, padding: 24, maxWidth: 400, width: '90%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 16px 0', color: 'var(--ch-gold)' }}>Private info — {privateDetailsUser.username || privateDetailsUser.email}</h3>
            <p style={{ margin: '0 0 12px 0', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}><strong>Name:</strong> {[privateDetailsUser.firstName, privateDetailsUser.lastName].filter(Boolean).join(' ') || '—'}</p>
            <p style={{ margin: '0 0 12px 0', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}><strong>Address:</strong> {privateDetailsUser.address || '—'}</p>
            <p style={{ margin: '0 0 12px 0', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}><strong>Phone:</strong> {privateDetailsUser.phoneNumber || '—'}</p>
            <p style={{ margin: '0 0 16px 0', fontSize: 14, color: 'rgba(255,255,255,0.9)' }}><strong>Date of birth:</strong> {privateDetailsUser.dateOfBirth || '—'}</p>
            <button onClick={() => setPrivateDetailsUser(null)} style={btnSecondary}>Close</button>
          </div>
        </div>
      )}

      {postsModal && (
        <PostsModal
          eventName={postsModal.eventName}
          posts={postsModal.posts}
          onClose={() => setPostsModal(null)}
          onDeletePost={(postId) => deletePost(postsModal.eventId, postId)}
          deletingPostId={updating}
        />
      )}

      <ConfirmDialog
        open={confirmDialog.open}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmLabel={confirmDialog.confirmLabel}
        onConfirm={confirmDialog.onConfirm}
        onCancel={confirmDialog.onCancel}
        variant="danger"
      />

      <PromptDialog
        open={promptDialog.open}
        title={promptDialog.title}
        message={promptDialog.message}
        placeholder={promptDialog.placeholder}
        onConfirm={(value) => promptDialog.userId && suspendUser(promptDialog.userId, value)}
        onCancel={() => setPromptDialog({ open: false })}
        confirmLabel="Suspend"
      />
    </div>
    </>
  )
}

function PostsModal({ eventName, posts, onClose, onDeletePost, deletingPostId }) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
      onClick={onClose}
    >
      <div
        style={{
          ...cardGlass,
          borderRadius: 20,
          padding: 24,
          maxWidth: 560,
          width: '90%',
          maxHeight: '80vh',
          overflow: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 style={{ margin: '0 0 16px 0', color: 'var(--ch-gold)' }}>Social posts — {eventName}</h3>
        <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>Remove inappropriate posts from the event feed.</p>
        {posts.length === 0 ? (
          <p style={{ color: 'rgba(255,255,255,0.85)', margin: 0 }}>No posts yet.</p>
        ) : (
          <ul style={{ margin: 0, paddingLeft: 20, listStyle: 'none' }}>
            {posts.map((post) => (
              <li key={post.id} style={{ marginBottom: 16, padding: 12, background: 'rgba(255,255,255,0.08)', borderRadius: 12, border: '1px solid rgba(201,162,39,0.2)' }}>
                <p style={{ margin: '0 0 8px 0', whiteSpace: 'pre-wrap', fontSize: 14 }}>{post.text || '(no text)'}</p>
                <span style={{ fontSize: 12, opacity: 0.8 }}>
                  @{post.authorUsername || 'Director'} · {post.createdAt ? new Date(post.createdAt).toLocaleString() : ''}
                </span>
                <div style={{ marginTop: 8 }}>
                  <button
                    onClick={() => onDeletePost(post.id)}
                    disabled={deletingPostId === post.id}
                    style={{ padding: '6px 12px', fontSize: 12, background: '#c00', color: '#111', border: 'none', borderRadius: 6, cursor: 'pointer' }}
                  >
                    {deletingPostId === post.id ? '…' : 'Remove post'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <button onClick={onClose} className="ch-btn-secondary" style={{ marginTop: 16, background: '#e8e8e8', color: '#1a1a2e', border: '1px solid #ccc' }}>Close</button>
      </div>
    </div>
  )
}

function ViolationModal({ user, violationTypes, onClose, onSubmit, loading }) {
  const [type, setType] = useState(violationTypes[0])
  const [note, setNote] = useState('')
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
      onClick={onClose}
    >
      <div
        style={{
          ...cardGlass,
          borderRadius: 20,
          padding: 24,
          maxWidth: 400,
          width: '90%',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 style={{ margin: '0 0 16px 0', color: 'var(--ch-gold)' }}>Add policy violation</h3>
        <p style={{ margin: '0 0 16px 0', color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>Recording a violation for {user.username || user.email}.</p>
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="ch-input"
            style={{ fontSize: 14 }}
          >
            {violationTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>Note (optional)</label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Details about the violation…"
            rows={3}
            className="ch-input"
            style={{ fontSize: 14, resize: 'vertical', borderRadius: 12 }}
          />
        </div>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button onClick={onClose} className="ch-btn-secondary" style={{ background: '#e8e8e8', color: '#1a1a2e', border: '1px solid #ccc' }}>
            Cancel
          </button>
          <button
            onClick={() => onSubmit(type, note)}
            disabled={loading}
            style={{ ...btnPrimary, opacity: loading ? 0.7 : 1 }}
          >
            {loading ? 'Adding…' : 'Add violation'}
          </button>
        </div>
      </div>
    </div>
  )
}
