import api from './axios'
import type { Notification, PaginatedResponse } from '@/types'

export const notificationsApi = {
  list: (params: { skip?: number; limit?: number; is_read?: boolean } = {}) =>
    api.get<PaginatedResponse<Notification>>('/notifications/', { params }),

  getUnreadCount: () =>
    api.get<{ count: number }>('/notifications/unread-count'),

  markRead: (id: string) =>
    api.put<Notification>(`/notifications/${id}/read`),

  markAllRead: () =>
    api.put('/notifications/read-all'),

  delete: (id: string) =>
    api.delete(`/notifications/${id}`),
}
