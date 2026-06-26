import api from './axios'
import type { Payment, PaginatedResponse } from '@/types'

export interface PaymentFilters {
  skip?: number
  limit?: number
  status?: string
  payment_method?: string
  lease_id?: string
  start_date?: string
  end_date?: string
}

export interface CreatePaymentData {
  lease_id: string
  amount: number
  payment_method: string
  status?: string
  payment_date: string
  notes?: string
}

export const paymentsApi = {
  list: (filters: PaymentFilters = {}) =>
    api.get<PaginatedResponse<Payment>>('/payments/', { params: filters }),

  get: (id: string) =>
    api.get<Payment>(`/payments/${id}`),

  create: (data: CreatePaymentData) =>
    api.post<Payment>('/payments/', data),

  update: (id: string, data: Partial<CreatePaymentData>) =>
    api.put<Payment>(`/payments/${id}`, data),

  delete: (id: string) =>
    api.delete(`/payments/${id}`),
}
