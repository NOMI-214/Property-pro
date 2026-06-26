import type { AuthTokens, User } from '@/types'

export const authStore = {
  setAuth: (tokens: AuthTokens) => {
    localStorage.setItem('access_token', tokens.access_token)
    localStorage.setItem('refresh_token', tokens.refresh_token)
    localStorage.setItem('user', JSON.stringify(tokens.user))
  },

  clearAuth: () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('user')
  },

  getAccessToken: (): string | null => {
    return localStorage.getItem('access_token')
  },

  getRefreshToken: (): string | null => {
    return localStorage.getItem('refresh_token')
  },

  getUser: (): User | null => {
    const u = localStorage.getItem('user')
    return u ? JSON.parse(u) : null
  },

  setUser: (user: User) => {
    localStorage.setItem('user', JSON.stringify(user))
  },

  isAuthenticated: (): boolean => {
    return !!localStorage.getItem('access_token')
  },
}
