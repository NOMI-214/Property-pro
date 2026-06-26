import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
  Building2,
  Users,
  DollarSign,
  Wrench,
  HomeIcon,
  FileText,
  Plus,
  AlertTriangle,
  TrendingUp,
} from 'lucide-react'
import { dashboardApi } from '@/api/dashboard'
import { authStore } from '@/store/authStore'
import { formatCurrency, formatDateTime } from '@/utils/helpers'
import StatsCard from './StatsCard'
import RevenueChart from './RevenueChart'
import OccupancyChart from './OccupancyChart'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'

function StatsSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <Card key={i}>
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div className="space-y-2 flex-1">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-12 w-12 rounded-xl" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const user = authStore.getUser()

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: () => dashboardApi.getStats(),
  })

  const { data: revenueData, isLoading: revenueLoading } = useQuery({
    queryKey: ['dashboard', 'revenue'],
    queryFn: () => dashboardApi.getRevenueChart(12),
  })

  const { data: occupancyData, isLoading: occupancyLoading } = useQuery({
    queryKey: ['dashboard', 'occupancy'],
    queryFn: () => dashboardApi.getOccupancyChart(6),
  })

  const { data: activityData } = useQuery({
    queryKey: ['dashboard', 'activity'],
    queryFn: () => dashboardApi.getRecentActivity(),
  })

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

  const stats = statsData?.data
  const revenue = (revenueData?.data ?? []).map((r) => ({
    month: `${MONTHS[r.month - 1]} ${r.year}`,
    revenue: r.revenue,
  }))
  const occupancy = (occupancyData?.data ?? []).map((o) => ({
    month: `${MONTHS[o.month - 1]} ${o.year}`,
    occupied: o.occupied,
    vacant: o.total - o.occupied,
  }))

  const rawActivity = activityData?.data
  const activity = [
    ...(rawActivity?.recent_payments ?? []).map((p) => ({
      id: p.id,
      message: `Payment of $${p.amount} recorded${p.receipt_number ? ` (${p.receipt_number})` : ''} — ${p.status}`,
      created_at: p.created_at,
    })),
    ...(rawActivity?.recent_maintenance ?? []).map((m) => ({
      id: m.id,
      message: `Maintenance request: "${m.title}" — ${m.status} (${m.priority} priority)`,
      created_at: m.created_at,
    })),
  ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

  const occupancyRate = stats
    ? Math.round((stats.occupied_properties / (stats.total_properties || 1)) * 100)
    : 0

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.name?.split(' ')[0]}!
          </h2>
          <p className="text-muted-foreground">
            Here's what's happening with your properties today.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => navigate('/dashboard/properties?new=true')} size="sm">
            <Plus className="mr-2 h-4 w-4" />
            Add Property
          </Button>
          <Button variant="outline" onClick={() => navigate('/dashboard/tenants?new=true')} size="sm">
            <Users className="mr-2 h-4 w-4" />
            Add Tenant
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      {statsLoading ? (
        <StatsSkeleton />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <StatsCard
            title="Total Properties"
            value={stats?.total_properties ?? 0}
            icon={<Building2 className="h-6 w-6" />}
            description={`${stats?.occupied_properties ?? 0} occupied, ${stats?.vacant_properties ?? 0} vacant`}
            color="blue"
          />
          <StatsCard
            title="Occupancy Rate"
            value={`${occupancyRate}%`}
            icon={<HomeIcon className="h-6 w-6" />}
            description={`${stats?.occupied_properties ?? 0} out of ${stats?.total_properties ?? 0} properties`}
            trend={occupancyRate >= 80 ? { value: 5, isPositive: true } : undefined}
            color="green"
          />
          <StatsCard
            title="Active Leases"
            value={stats?.active_leases ?? 0}
            icon={<FileText className="h-6 w-6" />}
            description={`${stats?.expiring_leases_count ?? 0} expiring soon`}
            color="indigo"
          />
          <StatsCard
            title="Total Tenants"
            value={stats?.total_tenants ?? 0}
            icon={<Users className="h-6 w-6" />}
            color="purple"
          />
          <StatsCard
            title="Monthly Revenue"
            value={formatCurrency(stats?.monthly_revenue ?? 0)}
            icon={<DollarSign className="h-6 w-6" />}
            trend={{ value: 8, isPositive: true }}
            color="green"
          />
          <StatsCard
            title="Pending Maintenance"
            value={stats?.pending_maintenance ?? 0}
            icon={<Wrench className="h-6 w-6" />}
            description="Requests awaiting attention"
            color={(stats?.pending_maintenance ?? 0) > 5 ? 'red' : 'yellow'}
          />
        </div>
      )}

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {revenueLoading ? (
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-4 w-32 mb-2" />
              <Skeleton className="h-3 w-48 mb-6" />
              <Skeleton className="h-48 w-full" />
            </CardContent>
          </Card>
        ) : (
          <RevenueChart data={revenue} />
        )}

        {occupancyLoading ? (
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-4 w-32 mb-2" />
              <Skeleton className="h-3 w-48 mb-6" />
              <Skeleton className="h-48 w-full" />
            </CardContent>
          </Card>
        ) : (
          <OccupancyChart data={occupancy} />
        )}
      </div>

      {/* Bottom row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Activity */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {activity.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <TrendingUp className="h-8 w-8 text-muted-foreground mb-2 opacity-50" />
                <p className="text-sm text-muted-foreground">No recent activity</p>
              </div>
            ) : (
              <div className="space-y-3">
                {activity.slice(0, 6).map((item) => (
                  <div key={item.id} className="flex items-start gap-3 py-2 border-b last:border-0">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 flex-shrink-0">
                      <div className="h-2 w-2 rounded-full bg-blue-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-700 truncate">{item.message}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {formatDateTime(item.created_at)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Add Property', icon: Building2, href: '/dashboard/properties', color: 'blue' },
                { label: 'Add Tenant', icon: Users, href: '/dashboard/tenants', color: 'purple' },
                { label: 'Create Lease', icon: FileText, href: '/dashboard/leases', color: 'indigo' },
                { label: 'Record Payment', icon: DollarSign, href: '/dashboard/payments', color: 'green' },
                { label: 'Maintenance', icon: Wrench, href: '/dashboard/maintenance', color: 'yellow' },
              ].map((action) => {
                const Icon = action.icon
                return (
                  <button
                    key={action.label}
                    onClick={() => navigate(action.href + '?new=true')}
                    className="flex flex-col items-center gap-2 rounded-lg border p-4 hover:bg-slate-50 transition-colors text-center group"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 group-hover:bg-blue-50 transition-colors">
                      <Icon className="h-5 w-5 text-slate-600 group-hover:text-blue-600 transition-colors" />
                    </div>
                    <span className="text-xs font-medium text-slate-700">{action.label}</span>
                  </button>
                )
              })}

              {/* Alerts */}
              {(stats?.expiring_leases_count ?? 0) > 0 && (
                <div className="col-span-2 flex items-center gap-3 rounded-lg bg-amber-50 border border-amber-200 p-3">
                  <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-amber-800">
                      {stats?.expiring_leases_count} lease{stats!.expiring_leases_count > 1 ? 's' : ''} expiring soon
                    </p>
                    <button
                      onClick={() => navigate('/dashboard/leases?status=active')}
                      className="text-xs text-amber-600 hover:underline"
                    >
                      View leases →
                    </button>
                  </div>
                  <Badge variant="warning" className="ml-auto">
                    Action needed
                  </Badge>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
