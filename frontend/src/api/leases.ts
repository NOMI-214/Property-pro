import api from './axios'
import type { Lease, PaginatedResponse } from '@/types'

export interface LeaseFilters {
  skip?: number
  limit?: number
  status?: string
  property_id?: string
  tenant_id?: string
}

export interface CreateLeaseData {
  property_id: string
  tenant_id: string
  start_date: string
  end_date: string
  monthly_rent: number
  security_deposit: number
  notes?: string
}

export const leasesApi = {
  list: (filters: LeaseFilters = {}) =>
    api.get<PaginatedResponse<Lease>>('/leases/', { params: filters }),

  get: (id: string) =>
    api.get<Lease>(`/leases/${id}`),

  create: (data: CreateLeaseData) =>
    api.post<Lease>('/leases/', data),

  update: (id: string, data: Partial<CreateLeaseData>) =>
    api.put<Lease>(`/leases/${id}`, data),

  terminate: (id: string) =>
    api.post(`/leases/${id}/terminate`),

  renew: (id: string, data: { end_date: string; monthly_rent?: number }) =>
    api.post<Lease>(`/leases/${id}/renew`, data),

  delete: (id: string) =>
    api.delete(`/leases/${id}`),
}
