import api from './axios'
import type { MaintenanceRequest, PaginatedResponse } from '@/types'

export interface MaintenanceFilters {
  skip?: number
  limit?: number
  status?: string
  priority?: string
  property_id?: string
}

export interface CreateMaintenanceData {
  property_id: string
  tenant_id?: string
  title: string
  description: string
  priority: string
  notes?: string
}

export const maintenanceApi = {
  list: (filters: MaintenanceFilters = {}) =>
    api.get<PaginatedResponse<MaintenanceRequest>>('/maintenance/', { params: filters }),

  get: (id: string) =>
    api.get<MaintenanceRequest>(`/maintenance/${id}`),

  create: (data: CreateMaintenanceData) =>
    api.post<MaintenanceRequest>('/maintenance/', data),

  update: (id: string, data: Partial<CreateMaintenanceData & { status: string; assigned_to: string }>) =>
    api.put<MaintenanceRequest>(`/maintenance/${id}`, data),

  updateStatus: (id: string, status: string, notes?: string) =>
    api.put<MaintenanceRequest>(`/maintenance/${id}`, { status, notes }),

  assign: (id: string, userId: string, notes?: string) =>
    api.post<MaintenanceRequest>(`/maintenance/${id}/assign`, { assigned_to: userId, notes }),

  delete: (id: string) =>
    api.delete(`/maintenance/${id}`),
}
