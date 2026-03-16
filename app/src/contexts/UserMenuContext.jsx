import { createContext, useContext } from 'react'

export const UserMenuContext = createContext(null)

export function useUserMenu() {
  return useContext(UserMenuContext)
}
