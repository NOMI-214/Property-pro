import api from './axios'

export interface RevenueReport {
  total_revenue: number
  total_payments: number
  from_date: string
  to_date: string
  monthly_breakdown: Array<{ year: number; month: number; revenue: number; payment_count: number }>
  by_property: Array<{ property_id: string; property_title: string; revenue: number; payment_count: number }>
  by_method: Array<{ method: string; amount: number; count: number }>
}

export interface PaymentReport {
  total_payments: number
  total_amount: number
  from_date: string
  to_date: string
  by_status: Array<{ status: string; count: number; amount: number }>
  by_method: Array<{ method: string; count: number; amount: number }>
}

export interface OccupancyReport {
  total_properties: number
  occupied: number
  vacant: number
  maintenance: number
  occupancy_rate: number
  by_property: Array<{
    property_id: string
    title: string
    address: string
    city: string
    status: string
    property_type: string
    rent_amount: number
    tenant_name: string | null
    lease_end_date: string | null
  }>
}

export interface MaintenanceReport {
  total: number
  open: number
  assigned: number
  in_progress: number
  completed: number
  cancelled: number
  avg_resolution_days: number | null
  by_priority: Array<{ priority: string; count: number }>
  by_property: Array<{ property_id: string; property_title: string; count: number }>
}

export interface LeaseExpiryReport {
  total: number
  days: number
  items: Array<{
    lease_id: string
    property_title: string
    address: string
    tenant_name: string
    tenant_email: string
    end_date: string
    days_remaining: number
    monthly_rent: number
    status: string
  }>
}

export const reportsApi = {
  getRevenue: (params: { year?: number; months?: number } = {}) =>
    api.get<RevenueReport>('/reports/revenue', { params }),

  getPayments: (params: { from_date?: string; to_date?: string } = {}) =>
    api.get<PaymentReport>('/reports/payments', { params }),

  getOccupancy: () =>
    api.get<OccupancyReport>('/reports/occupancy'),

  getMaintenance: () =>
    api.get<MaintenanceReport>('/reports/maintenance'),

  getLeaseExpiry: (days: number = 90) =>
    api.get<LeaseExpiryReport>('/reports/lease-expiry', { params: { days } }),
}
