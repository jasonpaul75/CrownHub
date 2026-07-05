import { useState, useEffect, lazy, Suspense } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { onAuthStateChanged } from 'firebase/auth'
import { doc, onSnapshot } from 'firebase/firestore'
import { auth, db, initAnalyticsIfConsented } from './firebase'
import Login from './pages/Login'
import DirectorLayout from './DirectorLayout'

const Admin = lazy(() => import('./pages/Admin'))
const AdminUserView = lazy(() => import('./pages/AdminUserView'))
const AdminEventJudgeScores = lazy(() => import('./pages/AdminEventJudgeScores'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'))
const TermsOfService = lazy(() => import('./pages/TermsOfService'))
const CommunityGuidelines = lazy(() => import('./pages/CommunityGuidelines'))
const RefundPolicy = lazy(() => import('./pages/RefundPolicy'))
const EULA = lazy(() => import('./pages/EULA'))
const Legal = lazy(() => import('./pages/Legal'))
const CookiePolicy = lazy(() => import('./pages/CookiePolicy'))
const AccessibilityStatement = lazy(() => import('./pages/AccessibilityStatement'))
const OpenSourceNotices = lazy(() => import('./pages/OpenSourceNotices'))
const ChildrensPrivacyCOPPA = lazy(() => import('./pages/ChildrensPrivacyCOPPA'))
const AgeRatingContentDisclosure = lazy(() => import('./pages/AgeRatingContentDisclosure'))
const ParentalConsentMinorControls = lazy(() => import('./pages/ParentalConsentMinorControls'))
const BetaTestingDisclaimer = lazy(() => import('./pages/BetaTestingDisclaimer'))
const PrivacySettings = lazy(() => import('./pages/PrivacySettings'))
import Director from './pages/Director'
import ExistingJudges from './pages/ExistingJudges'
import EventDetailLayout from './pages/EventDetailLayout'
import EventLanding from './pages/EventLanding'
import EventManagement from './pages/EventManagement'
import EventJudging from './pages/EventJudging'
import EventStoreConfig from './pages/EventStoreConfig'
import EventContestants from './pages/EventContestants'
import StationJudgeScore from './pages/StationJudgeScore'
import EventSocial from './pages/EventSocial'
import EventStore from './pages/EventStore'
import EventScores from './pages/EventScores'
import EventScoresDivision from './pages/EventScoresDivision'
import EventContestantScoreSheets from './pages/EventContestantScoreSheets'
import EventAuditTrail from './pages/EventAuditTrail'
import EventScoresMatrix from './pages/EventScoresMatrix'
import EventScoresRaw from './pages/EventScoresRaw'
import EventOrders from './pages/EventOrders'
import TicketScanner from './pages/TicketScanner'
import EventSchedule from './pages/EventSchedule'
import EventMessages from './pages/EventMessages'
import EventGroupMessage from './pages/EventGroupMessage'
import EventSetupWizard from './components/EventSetupWizard'
import ContestantLayout from './pages/ContestantLayout'
import AdminLayout from './AdminLayout'
import ContestantPortal from './pages/ContestantPortal'
import ContestantEventDetail from './pages/ContestantEventDetail'
import UserMessages from './pages/UserMessages'
import DirectorQuickStart from './pages/DirectorQuickStart'
import DirectorGuide from './pages/DirectorGuide'
import JudgeLayout from './JudgeLayout'
import Judge from './pages/Judge'
import JudgeEventScore from './pages/JudgeEventScore'
import User from './pages/User'
import EventBrowse from './pages/EventBrowse'
import UserLayout from './pages/UserLayout'
import UserEvent from './pages/UserEvent'
import UserEventScore from './pages/UserEventScore'
import ContestantProfile from './pages/ContestantProfile'
import VoteCreditsStore from './pages/VoteCreditsStore'
import EventVoteCreditsStore from './pages/EventVoteCreditsStore'
import UserLeaderboard from './pages/UserLeaderboard'
import PageantDatabase from './pages/PageantDatabase'
import UserDeleteAccount from './pages/UserDeleteAccount'
import UserProfile from './pages/UserProfile'
import UserStore from './pages/UserStore'
import UserStoreManagement from './pages/UserStoreManagement'
import UserMyBookings from './pages/UserMyBookings'
import UserNotifications from './pages/UserNotifications'
import UserOrders from './pages/UserOrders'
import PhotoGallery from './pages/PhotoGallery'
import Marketplace from './pages/Marketplace'
import MarketplaceEventStores from './pages/MarketplaceEventStores'
import MarketplaceVendorStores from './pages/MarketplaceVendorStores'
import MarketplaceUserStores from './pages/MarketplaceUserStores'
import MarketplaceItem from './pages/MarketplaceItem'
import MarketplaceCart from './pages/MarketplaceCart'
import MarketplaceCheckout from './pages/MarketplaceCheckout'
import FeedRedirect from './pages/FeedRedirect'
import RoleMissing from './pages/RoleMissing'
import ProfileComplete from './pages/ProfileComplete'
import Landing from './pages/Landing'
import DirectorPaywall from './pages/DirectorPaywall'
import DirectorAccount from './pages/DirectorAccount'
import DirectorProfile from './pages/DirectorProfile'
import DirectorHelp from './pages/DirectorHelp'
import DirectorContactSupport from './pages/DirectorContactSupport'
import DirectorMessages from './pages/DirectorMessages'
import SuspendedAccount from './pages/SuspendedAccount'
import CookieConsentBanner from './components/CookieConsentBanner'
import OfflineBanner from './components/OfflineBanner'
import PWAInstallBanner from './components/PWAInstallBanner'
import SkipLink from './components/SkipLink'
import { MessagingProvider } from './context/MessagingContext'

function App() {
  const [user, setUser] = useState(null)
  const [role, setRole] = useState(null)
  const [userDoc, setUserDoc] = useState(null)
  const [loading, setLoading] = useState(true)
  const location = useLocation()

  // All hooks MUST run before any conditional returns (React rules of hooks)
  useEffect(() => {
    initAnalyticsIfConsented().catch(() => {})
  }, [])

  useEffect(() => {
    let snapshotUnsub = null
    let mounted = true

    const setupAuth = async () => {
      // Wait for auth to restore from persistence (IndexedDB) before treating null as logged out.
      // Fixes: returning from Stripe redirect used to briefly show null and redirect to landing.
      await auth.authStateReady()

      if (!mounted) return

      // Sync initial state - if null, give persistence one more tick (helps after Stripe redirect)
      let initialUser = auth.currentUser
      if (!initialUser) {
        await new Promise((r) => setTimeout(r, 300))
        if (!mounted) return
        initialUser = auth.currentUser
      }

      if (initialUser) {
        setUser(initialUser)
        try {
          snapshotUnsub = onSnapshot(doc(db, 'users', initialUser.uid), (docSnap) => {
            if (!mounted) return
            const data = docSnap.exists ? docSnap.data() : null
            setUserDoc(data)
            setRole(data?.role ?? null)
          }, () => {
            setUserDoc(null)
            setRole(null)
          })
        } catch {
          setUserDoc(null)
          setRole(null)
        }
      } else {
        // Brief delay: after Stripe redirect, persistence can lag. Re-check before showing logged-out.
        await new Promise((r) => setTimeout(r, 400))
        if (!mounted) return
        const retryUser = auth.currentUser
        if (retryUser) {
          setUser(retryUser)
          try {
            snapshotUnsub = onSnapshot(doc(db, 'users', retryUser.uid), (docSnap) => {
              if (!mounted) return
              const data = docSnap.exists ? docSnap.data() : null
              setUserDoc(data)
              setRole(data?.role ?? null)
            }, () => {
              setUserDoc(null)
              setRole(null)
            })
          } catch {
            setUserDoc(null)
            setRole(null)
          }
        } else {
          setUser(null)
          setRole(null)
          setUserDoc(null)
        }
      }
      setLoading(false)

      const authUnsub = onAuthStateChanged(auth, (firebaseUser) => {
        if (!mounted) return
        if (snapshotUnsub) {
          snapshotUnsub()
          snapshotUnsub = null
        }
        if (!firebaseUser) {
          setUser(null)
          setRole(null)
          setUserDoc(null)
          setLoading(false)
          return
        }
        setUser(firebaseUser)
        try {
          snapshotUnsub = onSnapshot(doc(db, 'users', firebaseUser.uid), (docSnap) => {
            if (!mounted) return
            const data = docSnap.exists() ? docSnap.data() : null
            setUserDoc(data)
            setRole(data?.role ?? null)
          }, () => {
            setUserDoc(null)
            setRole(null)
          })
        } catch {
          setUserDoc(null)
          setRole(null)
        }
        setLoading(false)
      })
      return authUnsub
    }

    let authUnsub = null
    setupAuth().then((unsub) => {
      authUnsub = unsub
    })

    return () => {
      mounted = false
      if (snapshotUnsub) snapshotUnsub()
      if (authUnsub) authUnsub()
    }
  }, [])

  const isJudgeRoute = location.pathname.startsWith('/judge')
  const isDirectorRoute = location.pathname.startsWith('/director')
  const pageWrapperStyle = {
    minHeight: '100vh',
    ...(isJudgeRoute ? {} : {
      backgroundImage: isDirectorRoute ? 'none' : 'url(/app-bg.png)',
      ...(isDirectorRoute ? { backgroundColor: '#0f0a1a' } : {}),
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundAttachment: 'fixed',
    }),
  }

  if (loading) {
    return (
      <>
        <SkipLink />
        <div className="page-bg" id="main" tabIndex={-1} style={pageWrapperStyle}>
          <div style={{ padding: 40, textAlign: 'center', position: 'relative', zIndex: 1 }}>Loading Crown Hub…</div>
        </div>
        <CookieConsentBanner />
        <PWAInstallBanner />
      </>
    )
  }

  if (!user) {
    return (
      <>
        <SkipLink />
        <OfflineBanner />
        <div className="page-bg" id="main" tabIndex={-1} style={pageWrapperStyle}>
        <Suspense fallback={<div style={{ padding: 40, textAlign: 'center' }}>Loading…</div>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/coppa" element={<ChildrensPrivacyCOPPA />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/community" element={<CommunityGuidelines />} />
          <Route path="/refund" element={<RefundPolicy />} />
          <Route path="/eula" element={<EULA />} />
          <Route path="/legal" element={<Legal />} />
          <Route path="/cookies" element={<CookiePolicy />} />
          <Route path="/accessibility" element={<AccessibilityStatement />} />
          <Route path="/privacy-settings" element={<PrivacySettings />} />
          <Route path="/e/:eventId" element={<EventStore />} />
          <Route path="/station/event/:eventId/judge/:judgeId" element={<StationJudgeScore />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
        </div>
        <CookieConsentBanner />
        <PWAInstallBanner />
      </>
    )
  }

  // Station route: always allow access (anon or any logged-in user). Station page validates token.
  const isStationRoute = location.pathname.startsWith('/station/')
  if (isStationRoute) {
    return (
      <>
        <SkipLink />
        <div id="main" className="page-bg" style={{ ...pageWrapperStyle, backgroundImage: 'url(/app-bg.png)' }} tabIndex={-1}>
          <Routes>
            <Route path="/station/event/:eventId/judge/:judgeId" element={<StationJudgeScore />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
        <CookieConsentBanner />
      </>
    )
  }

  // Logged in but no role (Firestore write/read failed) — show help page.
  if (user && role === null) {
    return (
      <>
        <SkipLink />
        <div id="main" className="page-bg" style={pageWrapperStyle} tabIndex={-1}>
        <Routes>
          <Route path="/setup-error" element={<RoleMissing />} />
          <Route path="*" element={<Navigate to="/setup-error" replace />} />
        </Routes>
        </div>
        <CookieConsentBanner />
      </>
    )
  }

  // Suspended users see suspension page (admins are never suspended)
  if (user && userDoc?.suspended && role !== 'admin') {
    return (
      <>
        <SkipLink />
        <div id="main" className="page-bg" style={pageWrapperStyle} tabIndex={-1}>
          <SuspendedAccount userDoc={userDoc} />
        </div>
        <CookieConsentBanner />
      </>
    )
  }

  // Profile incomplete: need username + either profileComplete flag (new) or legacy firstName/lastName in users doc. Vendors also need business info.
  const hasBasicProfile = userDoc?.username && (userDoc?.profileComplete || (userDoc?.firstName && userDoc?.lastName))
  const hasVendorBusinessInfo = role !== 'vendor' || (userDoc?.businessLegalName && userDoc?.businessAddress && userDoc?.businessType)
  const profileComplete = hasBasicProfile && hasVendorBusinessInfo
  if (user && role && !profileComplete) {
    return (
      <>
        <SkipLink />
        <div id="main" className="page-bg" style={pageWrapperStyle} tabIndex={-1}>
        <Routes>
          <Route path="/complete-profile" element={<ProfileComplete />} />
          <Route path="*" element={<Navigate to="/complete-profile" replace />} />
        </Routes>
        </div>
        <CookieConsentBanner />
      </>
    )
  }

  // Logged in: send to role-specific dashboard (EventStore is public, available to all)
  return (
    <>
    <SkipLink />
    <OfflineBanner />
    <div id="main" className="page-bg" style={pageWrapperStyle} tabIndex={-1}>
    <Suspense fallback={<div style={{ padding: 40, textAlign: 'center' }}>Loading…</div>}>
    <Routes>
      <Route path="/e/:eventId" element={<EventStore />} />
      <Route path="/contestant" element={<ContestantLayout />}>
        <Route index element={<ContestantPortal />} />
        <Route path="event/:eventId" element={<ContestantEventDetail />} />
      </Route>
      <Route path="/privacy" element={<PrivacyPolicy />} />
      <Route path="/coppa" element={<ChildrensPrivacyCOPPA />} />
      <Route path="/age-rating" element={<AgeRatingContentDisclosure />} />
      <Route path="/parental-consent" element={<ParentalConsentMinorControls />} />
      <Route path="/beta-disclaimer" element={<BetaTestingDisclaimer />} />
      <Route path="/terms" element={<TermsOfService />} />
      <Route path="/community" element={<CommunityGuidelines />} />
      <Route path="/refund" element={<RefundPolicy />} />
      <Route path="/eula" element={<EULA />} />
      <Route path="/legal" element={<Legal />} />
      <Route path="/cookies" element={<CookiePolicy />} />
      <Route path="/accessibility" element={<AccessibilityStatement />} />
      <Route path="/open-source" element={<OpenSourceNotices />} />
      <Route path="/privacy-settings" element={<PrivacySettings />} />
      <Route path="/admin" element={role === 'admin' ? <AdminLayout /> : <Navigate to="/" replace />}>
        <Route index element={<Admin />} />
        <Route path="user/:userId" element={<AdminUserView />} />
        <Route path="event/:eventId/judge-scores" element={<AdminEventJudgeScores />} />
      </Route>
      <Route path="/director" element={role === 'director' ? (['free', 'paid', 'paid_one_time'].includes(userDoc?.directorAccess) ? <MessagingProvider><DirectorLayout userDoc={userDoc} /></MessagingProvider> : <DirectorPaywall />) : <Navigate to="/" replace />}>
        <Route index element={<Director />} />
        <Route path="account" element={<DirectorAccount />} />
        <Route path="profile/:directorId" element={<DirectorProfile />} />
        <Route path="messages" element={<DirectorMessages />} />
        <Route path="help" element={<DirectorHelp />} />
        <Route path="contact" element={<DirectorContactSupport />} />
        <Route path="quick-start" element={<DirectorQuickStart />} />
        <Route path="guide" element={<DirectorGuide />} />
        <Route path="judges" element={<ExistingJudges />} />
        <Route path="event/new/wizard" element={<EventSetupWizard />} />
        <Route path="event/:eventId" element={<EventDetailLayout />}>
          <Route index element={<EventLanding />} />
          <Route path="wizard" element={<EventSetupWizard />} />
          <Route path="management" element={<EventManagement />} />
          <Route path="judging" element={<EventJudging />} />
          <Route path="store" element={<EventStoreConfig />} />
          <Route path="scores" element={<EventScores />} />
          <Route path="scores/division/:divisionId" element={<EventScoresDivision />} />
          <Route path="scores/contestant-sheets" element={<EventContestantScoreSheets />} />
          <Route path="scores/audit" element={<EventAuditTrail />} />
          <Route path="contestants" element={<EventContestants />} />
          <Route path="social" element={<EventSocial />} />
          <Route path="scores/matrix" element={<EventScoresMatrix />} />
          <Route path="scores/raw" element={<EventScoresRaw />} />
          <Route path="orders" element={<EventOrders />} />
          <Route path="scanner" element={<TicketScanner />} />
          <Route path="schedule" element={<EventSchedule />} />
          <Route path="messages" element={<EventMessages />} />
          <Route path="messages/group/:groupId" element={<EventGroupMessage />} />
        </Route>
      </Route>
      <Route path="/judge" element={role === 'judge' ? <JudgeLayout /> : <Navigate to="/" replace />}>
        <Route index element={<Judge />} />
        <Route path="event/:eventId" element={<JudgeEventScore />} />
      </Route>
      <Route path="/user" element={(role === 'user' || role === 'vendor') ? <MessagingProvider><UserLayout /></MessagingProvider> : <Navigate to="/" replace />}>
        <Route index element={<User />} />
        <Route path="browse" element={<EventBrowse />} />
        <Route path="feed" element={<FeedRedirect />} />
        <Route path="leaderboard" element={<UserLeaderboard />} />
        <Route path="database" element={<PageantDatabase />} />
        <Route path="marketplace" element={<Marketplace />} />
        <Route path="marketplace/events" element={<MarketplaceEventStores />} />
        <Route path="marketplace/vendors" element={<MarketplaceVendorStores />} />
        <Route path="marketplace/user-stores" element={<MarketplaceUserStores />} />
        <Route path="marketplace/item/:userId/:itemId" element={<MarketplaceItem />} />
        <Route path="marketplace/cart" element={<MarketplaceCart />} />
        <Route path="marketplace/checkout" element={<MarketplaceCheckout />} />
        <Route path="bookings" element={<UserMyBookings />} />
        <Route path="orders" element={<UserOrders />} />
        <Route path="notifications" element={<UserNotifications />} />
        <Route path="vote-credits" element={<VoteCreditsStore />} />
        <Route path="store/:userId" element={<UserStore />} />
        <Route path="profile/:userId/store" element={<UserStoreManagement />} />
        <Route path="profile/:userId/gallery" element={<PhotoGallery />} />
        <Route path="profile/:userId" element={<UserProfile />} />
        <Route path="delete-account" element={<UserDeleteAccount />} />
        <Route path="event/:eventId" element={<UserEvent />} />
        <Route path="event/:eventId/contestant/:contestantId" element={<ContestantProfile />} />
        <Route path="event/:eventId/score" element={<UserEventScore />} />
        <Route path="event/:eventId/buy-credits" element={<EventVoteCreditsStore />} />
        <Route path="event/:eventId/messages/group/:groupId" element={<EventGroupMessage />} />
        <Route path="messages" element={<UserMessages />} />
      </Route>
      <Route
        path="/"
        element={
          role === 'admin' ? <Navigate to="/admin" replace /> :
          role === 'director' ? <Navigate to="/director" replace /> :
          role === 'judge' ? <Navigate to="/judge" replace /> :
          (role === 'user' || role === 'vendor') ? <Navigate to="/user" replace /> :
          <Navigate to="/setup-error" replace />
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
    </div>
    <CookieConsentBanner />
    <PWAInstallBanner />
    </>
  )
}

export default App
