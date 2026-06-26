import api from './axios'
import type { Tenant, PaginatedResponse } from '@/types'

export interface TenantFilters {
  skip?: number
  limit?: number
  search?: string
}

export interface CreateTenantData {
  name: string
  email: string
  phone?: string
  national_id?: string
  occupation?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
}

export const tenantsApi = {
  list: (filters: TenantFilters = {}) =>
    api.get<PaginatedResponse<Tenant>>('/tenants/', { params: filters }),

  get: (id: string) =>
    api.get<Tenant>(`/tenants/${id}`),

  create: (data: CreateTenantData) =>
    api.post<Tenant>('/tenants/', data),

  update: (id: string, data: Partial<CreateTenantData>) =>
    api.put<Tenant>(`/tenants/${id}`, data),

  delete: (id: string) =>
    api.delete(`/tenants/${id}`),
}
