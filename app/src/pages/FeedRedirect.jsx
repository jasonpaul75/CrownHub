import { Navigate } from 'react-router-dom'
import { auth } from '../firebase'

export default function FeedRedirect() {
  const uid = auth.currentUser?.uid
  return <Navigate to={uid ? `/user/profile/${uid}` : '/user'} replace />
}
