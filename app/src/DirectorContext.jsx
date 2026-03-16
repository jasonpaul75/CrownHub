import { createContext, useContext } from 'react'

export const DirectorContext = createContext({ userDoc: null, hasEventAccess: false, canCreate: false })

export function useDirectorContext() {
  const ctx = useContext(DirectorContext)
  return {
    userDoc: ctx?.userDoc ?? null,
    hasEventAccess: ctx?.hasEventAccess ?? false,
    canCreate: ctx?.canCreate ?? false,
  }
}
