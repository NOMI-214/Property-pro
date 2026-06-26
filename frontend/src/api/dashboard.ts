import api from './axios'
import type { DashboardStats, RevenueData, OccupancyData } from '@/types'

export const dashboardApi = {
  getStats: () =>
    api.get<DashboardStats>('/dashboard/stats'),

  getRevenueChart: (months?: number) =>
    api.get<RevenueData[]>('/dashboard/revenue-trend', { params: { months } }),

  getOccupancyChart: (months?: number) =>
    api.get<OccupancyData[]>('/dashboard/occupancy-rate', { params: { months } }),

  getRecentActivity: () =>
    api.get<{
      recent_payments: Array<{ id: string; amount: number; status: string; receipt_number: string | null; created_at: string }>
      recent_maintenance: Array<{ id: string; title: string; priority: string; status: string; created_at: string }>
    }>('/dashboard/recent-activity'),
}
