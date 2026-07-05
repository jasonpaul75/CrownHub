import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { doc, getDoc } from 'firebase/firestore'
import { db, auth, functions, httpsCallable } from '../firebase'
import jsQR from 'jsqr'
import SkeletonLoader from '../components/SkeletonLoader'

const pageStyle = {
  minHeight: '100vh',
  background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
  color: '#fff',
  padding: 'clamp(12px, 4vw, 24px)',
  boxSizing: 'border-box',
}

const videoStyle = {
  width: '100%',
  maxWidth: 400,
  minWidth: 0,
  borderRadius: 12,
  background: '#000',
  overflow: 'hidden',
}

export default function TicketScanner() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const animationRef = useRef(null)
  const lastScannedRef = useRef({ id: '', at: 0 })
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [scanResult, setScanResult] = useState(null) // { valid: boolean, message: string, portionName?: string }
  const [registrationResult, setRegistrationResult] = useState(null) // { registration, contestant, valid }
  const [paymentMethod, setPaymentMethod] = useState('prepaid')
  const [closingRegistration, setClosingRegistration] = useState(false)
  const [receiptData, setReceiptData] = useState(null) // { registration, contestant, eventName } after close
  const [cameraError, setCameraError] = useState('')
  const [closeRegError, setCloseRegError] = useState('')
  const receiptRef = useRef(null)

  useEffect(() => {
    if (!eventId) {
      setLoading(false)
      setError('Invalid event.')
      return
    }
    getDoc(doc(db, 'events', eventId)).then((snap) => {
      if (!snap.exists()) {
        setError('Event not found.')
        setLoading(false)
        return
      }
      const data = snap.data()
      if (data.directorId !== auth.currentUser?.uid) {
        setError('Only the event director can use the scanner.')
        setLoading(false)
        return
      }
      setEvent({ id: snap.id, ...data })
      setLoading(false)
    }).catch((err) => {
      setError(err?.message || 'Could not load event. Check your connection and try again.')
      setLoading(false)
    })
  }, [eventId])

  const validateTicket = useCallback(async (ticketId) => {
    try {
      const fn = httpsCallable(functions, 'validateTicket')
      const { data } = await fn({ eventId, ticketId })
      return data
    } catch (err) {
      return { valid: false, message: err.message || 'Validation failed' }
    }
  }, [eventId])

  const validateRegistration = useCallback(async (registrationId) => {
    try {
      const fn = httpsCallable(functions, 'validateRegistration')
      const { data } = await fn({ eventId, registrationId })
      return data
    } catch (err) {
      return { valid: false, message: err.message || 'Validation failed' }
    }
  }, [eventId])

  const tick = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || !videoRef.current.readyState || videoRef.current.readyState < 2) {
      animationRef.current = requestAnimationFrame(tick)
      return
    }
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const video = videoRef.current
    if (video.videoWidth === 0 || video.videoHeight === 0) {
      animationRef.current = requestAnimationFrame(tick)
      return
    }
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    ctx.drawImage(video, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const code = jsQR(imageData.data, imageData.width, imageData.height)
    if (code && code.data) {
      const ticketId = code.data.trim()
      if (ticketId && ticketId.length > 5) {
        const now = Date.now()
        const cooldownMs = 5000
        if (lastScannedRef.current.id === ticketId && now - lastScannedRef.current.at < cooldownMs) {
          animationRef.current = requestAnimationFrame(tick)
          return
        }
        lastScannedRef.current = { id: ticketId, at: now }
        validateTicket(ticketId).then((res) => {
          const isAlreadyUsed = !res.valid && (res.message || '').toLowerCase().includes('already used')
          if (res.valid) {
            setScanResult({ valid: true, message: 'Ticket valid', portionName: res.portionName })
            setTimeout(() => setScanResult(null), 2000)
          } else if (isAlreadyUsed) {
            setScanResult({ valid: false, message: 'Already used', portionName: res.portionName })
            setTimeout(() => setScanResult(null), 2000)
          } else {
            validateRegistration(ticketId).then((regRes) => {
              if (regRes.valid && regRes.registration && regRes.contestant) {
                setRegistrationResult({
                  registration: regRes.registration,
                  contestant: regRes.contestant,
                  eventName: regRes.eventName || event?.name,
                })
              } else {
                const msg = (regRes.message || res.message || 'Unrecognized QR code').trim() || 'Unrecognized QR code'
                setScanResult({ valid: false, message: msg })
                setTimeout(() => setScanResult(null), 3500)
              }
            }).catch(() => {
              const msg = (res.message || 'Could not validate code').trim() || 'Could not validate code'
              setScanResult({ valid: false, message: msg })
              setTimeout(() => setScanResult(null), 3500)
            })
          }
        })
        animationRef.current = requestAnimationFrame(tick)
        return
      }
    }
    animationRef.current = requestAnimationFrame(tick)
  }, [validateTicket, validateRegistration, event?.name])

  const handleCloseRegistration = useCallback(async () => {
    if (!registrationResult?.registration?.id || closingRegistration) return
    setClosingRegistration(true)
    setCloseRegError('')
    try {
      const closeReg = httpsCallable(functions, 'closeRegistration')
      const { data } = await closeReg({
        eventId,
        registrationId: registrationResult.registration.id,
        paymentMethod,
      })
      setReceiptData({
        registration: { ...registrationResult.registration, paymentStatus: data?.registration?.paymentStatus || paymentMethod },
        contestant: registrationResult.contestant,
        eventName: data?.eventName || event?.name || '',
      })
      setRegistrationResult(null)
    } catch (err) {
      console.error('Close registration failed:', err)
      setCloseRegError(err?.message || err?.code || 'Could not close registration. Try again.')
    } finally {
      setClosingRegistration(false)
    }
  }, [eventId, registrationResult, paymentMethod, closingRegistration, event?.name])

  const handlePrintReceipt = useCallback(() => {
    if (!receiptRef.current) return
    const printWindow = window.open('', '_blank')
    printWindow.document.write(`
      <!DOCTYPE html><html><head><title>Receipt</title></head><body style="font-family:sans-serif;padding:24px;max-width:400px;margin:0 auto">
        <h2>Registration Receipt</h2>
        <p><strong>Event:</strong> ${(receiptData?.eventName || '').replace(/</g, '&lt;')}</p>
        <p><strong>Contestant:</strong> ${(receiptData?.contestant?.name || '').replace(/</g, '&lt;')}</p>
        <p><strong>Payment:</strong> ${(receiptData?.registration?.paymentStatus || '').replace(/</g, '&lt;')}</p>
        <p><strong>Total:</strong> $${(((receiptData?.registration?.invoiceCents || 0) / 100).toFixed(2))}</p>
        <p style="margin-top:24px;font-size:12px;color:#666">${new Date().toLocaleString()}</p>
      </body></html>
    `)
    printWindow.document.close()
    printWindow.print()
    printWindow.close()
  }, [receiptData])

  useEffect(() => {
    if (!event || cameraError) return
    let mounted = true
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      .then((stream) => {
        if (!mounted || !videoRef.current) return
        streamRef.current = stream
        videoRef.current.srcObject = stream
        videoRef.current.play()
        animationRef.current = requestAnimationFrame(tick)
      })
      .catch((err) => {
        setCameraError(err.message || 'Could not access camera. Ensure camera permissions are granted.')
      })
    return () => {
      mounted = false
      if (animationRef.current) cancelAnimationFrame(animationRef.current)
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
      }
    }
  }, [event, cameraError, tick])

  if (loading) {
    return (
      <div style={pageStyle}>
        <div style={{ maxWidth: 400, margin: '0 auto' }}>
          <SkeletonLoader variant="list" lines={4} />
          <div style={{ marginTop: 24, ...videoStyle, minHeight: 220 }} />
        </div>
      </div>
    )
  }
  if (error) {
    return (
      <div style={pageStyle}>
        <button onClick={() => navigate(`/director/event/${eventId}`)} style={{ padding: '8px 16px', background: '#334155', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', marginBottom: 24 }}>
          ← Back
        </button>
        <p>{error}</p>
      </div>
    )
  }

  return (
    <div style={pageStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <button onClick={() => navigate(`/director/event/${eventId}`)} style={{ padding: '8px 16px', background: '#334155', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
          ← Back
        </button>
        <h1 style={{ margin: 0, fontSize: 20 }}>Ticket scanner — {event?.name}</h1>
      </div>
      <p style={{ opacity: 0.9, marginBottom: 24, fontSize: 14 }}>Point the camera at a ticket QR code to validate.</p>

      {cameraError && (
        <div style={{ padding: 16, background: 'rgba(239,68,68,0.2)', borderRadius: 12, marginBottom: 24 }}>
          <p style={{ margin: 0, color: '#fca5a5' }}>{cameraError}</p>
        </div>
      )}

      {receiptData && (
        <div style={{ padding: 20, background: 'rgba(34,197,94,0.2)', borderRadius: 12, marginBottom: 24, border: '1px solid rgba(34,197,94,0.5)' }}>
          <p style={{ margin: '0 0 12px 0', fontWeight: 600 }}>Registration closed.</p>
          <p style={{ margin: 0, fontSize: 14 }}>{receiptData.contestant?.name} — {receiptData.registration?.paymentStatus} — ${((receiptData.registration?.invoiceCents || 0) / 100).toFixed(2)}</p>
          <button type="button" onClick={handlePrintReceipt} style={{ marginTop: 12, padding: '10px 20px', background: '#1e40af', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
            Print receipt
          </button>
          <button type="button" onClick={() => setReceiptData(null)} style={{ marginTop: 12, marginLeft: 8, padding: '10px 20px', background: '#555', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
            Done
          </button>
        </div>
      )}

      {registrationResult && !receiptData && (
        <div style={{ padding: 20, background: 'rgba(80,60,120,0.5)', borderRadius: 12, marginBottom: 24, border: '2px solid rgba(201,162,39,0.5)' }}>
          <h3 style={{ margin: '0 0 12px 0' }}>Registration check-in</h3>
          <p style={{ margin: '0 0 8px 0', fontWeight: 600 }}>{registrationResult.contestant?.name}</p>
          <div style={{ marginBottom: 12 }}>
            {(registrationResult.registration?.lineItems || []).map((li, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                <span>{li.name}</span>
                <span>${((li.priceCents || 0) / 100).toFixed(2)}</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, marginTop: 8, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.3)' }}>
              <span>Total</span>
              <span>${((registrationResult.registration?.invoiceCents || 0) / 100).toFixed(2)}</span>
            </div>
          </div>
          <div style={{ marginBottom: 12 }}>
            <label style={{ marginRight: 8 }}>Payment:</label>
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} style={{ padding: '8px 12px', borderRadius: 8, background: '#fff', color: '#333' }}>
              <option value="prepaid">Prepaid</option>
              <option value="cash">Cash</option>
              <option value="other">Other</option>
            </select>
          </div>
          {closeRegError && (
            <p style={{ margin: '0 0 12px 0', padding: 12, background: 'rgba(239,68,68,0.25)', borderRadius: 8, color: '#fecaca', fontSize: 14 }}>{closeRegError}</p>
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={handleCloseRegistration} disabled={closingRegistration || registrationResult.registration?.checkInStatus === 'closed'} style={{ padding: '10px 20px', background: '#15803d', color: '#fff', border: 'none', borderRadius: 8, cursor: closingRegistration ? 'not-allowed' : 'pointer' }}>
              {closingRegistration ? 'Closing…' : 'Close registration'}
            </button>
            <button type="button" onClick={() => { setCloseRegError(''); setRegistrationResult(null) }} style={{ padding: '10px 20px', background: '#555', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div style={{ position: 'relative', display: 'inline-block' }}>
        <video ref={videoRef} muted playsInline style={videoStyle} />
        <canvas ref={canvasRef} style={{ display: 'none' }} />
        {scanResult && (
          <div
            role="status"
            aria-live="assertive"
            style={{
              position: 'absolute',
              top: 0, left: 0, right: 0, bottom: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: scanResult.valid ? 'rgba(34,197,94,0.9)' : 'rgba(239,68,68,0.9)',
              borderRadius: 12,
              fontSize: 24,
              fontWeight: 700,
            }}
          >
            <div style={{ textAlign: 'center', padding: 24 }}>
              <div style={{ fontSize: 48, marginBottom: 8 }}>{scanResult.valid ? '✓' : '✗'}</div>
              <div>{scanResult.valid ? 'Valid' : (scanResult.message || 'Not valid')}</div>
              {scanResult.portionName && <div style={{ fontSize: 16, marginTop: 4, opacity: 0.95 }}>{scanResult.portionName}</div>}
              {scanResult.valid && <div style={{ fontSize: 14, marginTop: 8 }}>Show this at entry</div>}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
