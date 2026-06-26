import api from './axios'
import type { Property, PaginatedResponse } from '@/types'

export interface PropertyFilters {
  skip?: number
  limit?: number
  status?: string
  city?: string
  property_type?: string
  search?: string
}

export interface CreatePropertyData {
  title: string
  description?: string
  address: string
  city: string
  country: string
  property_type: string
  bedrooms?: number
  bathrooms?: number
  area_sqft?: number
  rent_amount: number
  status?: string
}

export const propertiesApi = {
  list: (filters: PropertyFilters = {}) =>
    api.get<PaginatedResponse<Property>>('/properties/', { params: filters }),

  get: (id: string) =>
    api.get<Property>(`/properties/${id}`),

  create: (data: CreatePropertyData) =>
    api.post<Property>('/properties/', data),

  update: (id: string, data: Partial<CreatePropertyData>) =>
    api.put<Property>(`/properties/${id}`, data),

  delete: (id: string) =>
    api.delete(`/properties/${id}`),

  uploadImages: (id: string, files: File[]) => {
    const formData = new FormData()
    files.forEach((file) => formData.append('files', file))
    return api.post<Property>(`/properties/${id}/images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  deleteImage: (propertyId: string, imageId: string) =>
    api.delete(`/properties/${propertyId}/images/${imageId}`),
}
