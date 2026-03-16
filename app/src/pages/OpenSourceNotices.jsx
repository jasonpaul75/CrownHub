import { Link } from 'react-router-dom'
import { cardGlass, gold } from '../theme'

const pageStyle = {
  minHeight: '100vh',
  backgroundImage: 'url(/login-bg.png)',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  padding: 'clamp(20px, 4vw, 40px)',
  color: '#fff',
}

const containerStyle = {
  maxWidth: 720,
  margin: '0 auto',
  padding: 'clamp(20px, 4vw, 32px)',
  ...cardGlass,
  borderRadius: 20,
  lineHeight: 1.7,
}

const backLinkStyle = {
  display: 'inline-block',
  marginBottom: 24,
  color: gold,
  textDecoration: 'none',
  fontSize: 14,
}

const sectionStyle = { marginBottom: 24 }
const linkStyle = { color: gold, textDecoration: 'underline' }

const libItemStyle = { marginBottom: 16, paddingBottom: 16, borderBottom: '1px solid rgba(255,255,255,0.15)' }

export default function OpenSourceNotices() {
  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        <Link to="/legal" style={backLinkStyle}>← Back to Legal</Link>

        <h1 style={{ margin: '0 0 8px 0', fontSize: 28, color: gold, fontFamily: "'Cormorant Garamond', serif" }}>
          Crown Hub Open Source Notices and Third-Party Attributions
        </h1>
        <p style={{ margin: '0 0 28px 0', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>
          Last Updated: March 11, 2026
        </p>

        <p style={{ margin: '0 0 20px 0', color: 'rgba(255,255,255,0.95)' }}>
          Crown Hub mobile application (&quot;App&quot;) incorporates various open-source software components and third-party libraries/SDKs. We gratefully acknowledge these contributions and comply with their respective license terms.
        </p>
        <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
          Below is a list of the major open-source components and third-party services used in the App (as of the current version). This list is not exhaustive and may be updated with new releases. Full license texts are either included in the App (under Settings &gt; About &gt; Licenses) or available via the links provided.
        </p>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 16px 0', fontSize: 20, color: gold }}>Open-Source Libraries &amp; Frameworks</h2>

          <div style={libItemStyle}>
            <strong style={{ display: 'block', marginBottom: 4 }}>React Native</strong>
            <p style={{ margin: '0 0 4px 0', fontSize: 14 }}>License: MIT License | Copyright (c) Facebook, Inc. and its affiliates</p>
            <p style={{ margin: 0, fontSize: 14 }}>
              Source: <a href="https://github.com/facebook/react-native" target="_blank" rel="noopener noreferrer" style={linkStyle}>https://github.com/facebook/react-native</a> &middot;{' '}
              License: <a href="https://github.com/facebook/react-native/blob/main/LICENSE" target="_blank" rel="noopener noreferrer" style={linkStyle}>LICENSE</a>
            </p>
          </div>

          <div style={libItemStyle}>
            <strong style={{ display: 'block', marginBottom: 4 }}>Firebase</strong>
            <p style={{ margin: '0 0 4px 0', fontSize: 14 }}>Including Firebase Analytics, Authentication, Cloud Firestore, Cloud Messaging, Crashlytics. Provided by Google LLC. License: Apache License 2.0</p>
            <p style={{ margin: 0, fontSize: 14 }}>
              Source: <a href="https://firebase.google.com" target="_blank" rel="noopener noreferrer" style={linkStyle}>https://firebase.google.com</a> &middot;{' '}
              License: <a href="https://www.apache.org/licenses/LICENSE-2.0" target="_blank" rel="noopener noreferrer" style={linkStyle}>Apache 2.0</a>
            </p>
          </div>

          <div style={libItemStyle}>
            <strong style={{ display: 'block', marginBottom: 4 }}>Stripe React Native SDK</strong>
            <p style={{ margin: '0 0 4px 0', fontSize: 14 }}>Provided by Stripe, Inc. License: MIT License</p>
            <p style={{ margin: 0, fontSize: 14 }}>
              Source: <a href="https://github.com/stripe/stripe-react-native" target="_blank" rel="noopener noreferrer" style={linkStyle}>https://github.com/stripe/stripe-react-native</a> &middot;{' '}
              License: <a href="https://github.com/stripe/stripe-react-native/blob/main/LICENSE" target="_blank" rel="noopener noreferrer" style={linkStyle}>LICENSE</a>
            </p>
          </div>

          <div style={libItemStyle}>
            <strong style={{ display: 'block', marginBottom: 4 }}>@react-navigation</strong>
            <p style={{ margin: '0 0 4px 0', fontSize: 14 }}>Native Stack, Bottom Tabs, etc. License: MIT | Copyright (c) React Navigation Contributors</p>
            <p style={{ margin: 0, fontSize: 14 }}>
              Source: <a href="https://reactnavigation.org" target="_blank" rel="noopener noreferrer" style={linkStyle}>https://reactnavigation.org</a> &middot;{' '}
              License: <a href="https://github.com/react-navigation/react-navigation/blob/main/LICENSE" target="_blank" rel="noopener noreferrer" style={linkStyle}>LICENSE</a>
            </p>
          </div>

          <div style={libItemStyle}>
            <strong style={{ display: 'block', marginBottom: 4 }}>React Native Vector Icons</strong>
            <p style={{ margin: '0 0 4px 0', fontSize: 14 }}>License: MIT | Copyright (c) Joel Arvidsson</p>
            <p style={{ margin: 0, fontSize: 14 }}>
              Source: <a href="https://github.com/oblador/react-native-vector-icons" target="_blank" rel="noopener noreferrer" style={linkStyle}>https://github.com/oblador/react-native-vector-icons</a> &middot;{' '}
              License: <a href="https://github.com/oblador/react-native-vector-icons/blob/master/LICENSE" target="_blank" rel="noopener noreferrer" style={linkStyle}>LICENSE</a>
            </p>
          </div>

          <div style={libItemStyle}>
            <strong style={{ display: 'block', marginBottom: 4 }}>@react-native-async-storage/async-storage</strong>
            <p style={{ margin: '0 0 4px 0', fontSize: 14 }}>License: MIT | Copyright (c) React Native Community</p>
            <p style={{ margin: 0, fontSize: 14 }}>
              Source: <a href="https://github.com/react-native-async-storage/async-storage" target="_blank" rel="noopener noreferrer" style={linkStyle}>https://github.com/react-native-async-storage/async-storage</a> &middot;{' '}
              License: <a href="https://github.com/react-native-async-storage/async-storage/blob/main/LICENSE" target="_blank" rel="noopener noreferrer" style={linkStyle}>LICENSE</a>
            </p>
          </div>

          <div style={libItemStyle}>
            <strong style={{ display: 'block', marginBottom: 4 }}>react-native-safe-area-context &amp; react-native-screens</strong>
            <p style={{ margin: '0 0 4px 0', fontSize: 14 }}>License: MIT | Copyright (c) Software Mansion</p>
            <p style={{ margin: 0, fontSize: 14 }}>
              Source: <a href="https://github.com/software-mansion/react-native-safe-area-context" target="_blank" rel="noopener noreferrer" style={linkStyle}>https://github.com/software-mansion/react-native-safe-area-context</a> &middot;{' '}
              License: <a href="https://github.com/software-mansion/react-native-safe-area-context/blob/main/LICENSE" target="_blank" rel="noopener noreferrer" style={linkStyle}>LICENSE</a>
            </p>
          </div>

          <div style={libItemStyle}>
            <strong style={{ display: 'block', marginBottom: 4 }}>react-native-image-picker</strong>
            <p style={{ margin: '0 0 4px 0', fontSize: 14 }}>License: MIT | Copyright (c) React Native Community</p>
            <p style={{ margin: 0, fontSize: 14 }}>
              Source: <a href="https://github.com/react-native-image-picker/react-native-image-picker" target="_blank" rel="noopener noreferrer" style={linkStyle}>https://github.com/react-native-image-picker/react-native-image-picker</a> &middot;{' '}
              License: <a href="https://github.com/react-native-image-picker/react-native-image-picker/blob/main/LICENSE" target="_blank" rel="noopener noreferrer" style={linkStyle}>LICENSE</a>
            </p>
          </div>

          <div style={libItemStyle}>
            <strong style={{ display: 'block', marginBottom: 4 }}>@gorhom/bottom-sheet</strong>
            <p style={{ margin: '0 0 4px 0', fontSize: 14 }}>License: MIT | Copyright (c) Mo Gorhom</p>
            <p style={{ margin: 0, fontSize: 14 }}>
              Source: <a href="https://github.com/gorhom/react-native-bottom-sheet" target="_blank" rel="noopener noreferrer" style={linkStyle}>https://github.com/gorhom/react-native-bottom-sheet</a> &middot;{' '}
              License: <a href="https://github.com/gorhom/react-native-bottom-sheet/blob/master/LICENSE" target="_blank" rel="noopener noreferrer" style={linkStyle}>LICENSE</a>
            </p>
          </div>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>Third-Party Services (Non-Open-Source but Attributed)</h2>
          <ul style={{ margin: 0, paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li style={{ marginBottom: 8 }}>
              <strong>Stripe</strong> – Payment processing infrastructure<br />
              <a href="https://stripe.com/privacy" target="_blank" rel="noopener noreferrer" style={linkStyle}>Privacy</a> &middot;{' '}
              <a href="https://stripe.com/legal" target="_blank" rel="noopener noreferrer" style={linkStyle}>Terms</a>
            </li>
            <li>
              <strong>Google Firebase</strong> – Backend-as-a-Service (database, auth, analytics, push notifications)<br />
              <a href="https://firebase.google.com/support/privacy" target="_blank" rel="noopener noreferrer" style={linkStyle}>Privacy</a> &middot;{' '}
              <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer" style={linkStyle}>Terms</a>
            </li>
          </ul>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>How to View Full License Texts in the App</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            For the complete, machine-readable license texts of all bundled open-source components:
          </p>
          <ol style={{ margin: '12px 0 0 0', paddingLeft: 22, color: 'rgba(255,255,255,0.95)' }}>
            <li>Open the Crown Hub App</li>
            <li>Go to Settings (gear icon)</li>
            <li>Tap About Crown Hub</li>
            <li>Scroll to Open Source Licenses or Third-Party Notices</li>
            <li>Tap to view the full attribution list and license copies</li>
          </ol>
          <p style={{ margin: '16px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            We make reasonable efforts to include all required attributions and comply with license obligations (e.g., reproducing copyright notices, disclaimers, and license texts).
          </p>
        </div>

        <div style={sectionStyle}>
          <h2 style={{ margin: '0 0 12px 0', fontSize: 20, color: gold }}>Questions or Corrections</h2>
          <p style={{ margin: 0, color: 'rgba(255,255,255,0.95)' }}>
            If you are a copyright holder of any library listed here and believe we have not properly attributed your work, or if you have any questions about these notices, please contact us:
          </p>
          <p style={{ margin: '12px 0 0 0', color: 'rgba(255,255,255,0.95)' }}>
            <strong>Email:</strong>{' '}
            <a href="mailto:support@crownhub.app?subject=Open%20Source%20Notices%20Inquiry" style={linkStyle}>support@crownhub.app</a>
          </p>
          <p style={{ margin: '8px 0 0 0', fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>
            Subject: Open Source Notices Inquiry
          </p>
        </div>

        <p style={{ margin: '24px 0 0 0', color: 'rgba(255,255,255,0.95)', fontStyle: 'italic' }}>
          Thank you to the open-source community for the incredible tools that help power Crown Hub. We deeply appreciate your contributions to making great apps possible.
        </p>

        <Link to="/legal" style={{ ...backLinkStyle, marginTop: 32 }}>← Back to Legal</Link>
      </div>
    </div>
  )
}
