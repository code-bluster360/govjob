import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useMemo } from 'react'
import * as authApi from '../api/auth.js'
import { queryKeys } from '../lib/queryKeys.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const queryClient = useQueryClient()
  const { data: user = null, isPending } = useQuery({
    queryKey: queryKeys.me,
    queryFn: authApi.fetchMe,
    staleTime: 5 * 60 * 1000,
  })

  const login = useCallback(
    async (credentials) => {
      const loggedIn = await authApi.login(credentials)
      queryClient.setQueryData(queryKeys.me, loggedIn)
      return loggedIn
    },
    [queryClient],
  )

  const logout = useCallback(async () => {
    await authApi.logout()
    queryClient.setQueryData(queryKeys.me, null)
    queryClient.removeQueries({ queryKey: ['admin'] })
    queryClient.removeQueries({ queryKey: ['student-materials'] })
  }, [queryClient])

  const value = useMemo(
    () => ({
      user,
      isLoading: isPending,
      isAdmin: user?.role === 'admin',
      isStaffOrAdmin: user?.role === 'admin' || user?.role === 'staff',
      login,
      logout,
    }),
    [user, isPending, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
