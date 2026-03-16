import { useState, useEffect } from 'react'
import { collection, onSnapshot, query, orderBy, limit } from 'firebase/firestore'
import { auth, db } from '../firebase'

/**
 * Subscribes to the current user's notifications and returns the count of unread ones.
 * Unread = read is falsy (undefined or false).
 */
export function useUnreadNotificationCount() {
  const [count, setCount] = useState(0)
  const userId = auth.currentUser?.uid

  useEffect(() => {
    if (!userId) {
      setCount(0)
      return
    }
    const unsub = onSnapshot(
      query(
        collection(db, 'users', userId, 'notifications'),
        orderBy('createdAt', 'desc'),
        limit(100),
      ),
      (snap) => {
        const unread = snap.docs.filter((d) => !d.data().read).length
        setCount(unread)
      },
      (err) => {
        console.error('useUnreadNotificationCount:', err)
        setCount(0)
      },
    )
    return () => unsub()
  }, [userId])

  return count
}
