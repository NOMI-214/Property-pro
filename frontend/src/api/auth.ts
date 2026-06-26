import api from './axios'
import type { AuthTokens, User, RegisterData } from '@/types'

export const authApi = {
  register: (data: RegisterData) =>
    api.post<{ message: string }>('/auth/register', data),

  login: (email: string, password: string) =>
    api.post<AuthTokens>('/auth/login', { email, password }),

  logout: () =>
    api.post('/auth/logout'),

  refresh: (token: string) =>
    api.post<AuthTokens>('/auth/refresh', { refresh_token: token }),

  me: () =>
    api.get<User>('/auth/me'),

  forgotPassword: (email: string) =>
    api.post<{ message: string }>('/auth/forgot-password', { email }),

  resetPassword: (token: string, password: string) =>
    api.post<{ message: string }>('/auth/reset-password', {
      token,
      new_password: password,
    }),
}
