import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { Wrench, AlertTriangle, CheckCircle2, Clock, Download } from 'lucide-react'
import { reportsApi } from '@/api/reports'
import { capitalizeFirst } from '@/utils/helpers'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import SummaryCard from '../components/SummaryCard'
import ChartSkeleton from '../components/ChartSkeleton'
import { downloadCSV } from '../utils'

const PRIORITY_COLORS: Record<string, string> = {
  low: '#9ca3af',
  medium: '#f59e0b',
  high: '#f97316',
  emergency: '#ef4444',
}

const STATUS_COLORS: Record<string, string> = {
  Open: '#3b82f6',
  Assigned: '#6366f1',
  'In Progress': '#f59e0b',
  Completed: '#10b981',
  Cancelled: '#9ca3af',
}

export default function MaintenanceTab() {
  const { data, isLoading } = useQuery({
    queryKey: ['reports', 'maintenance'],
    queryFn: () => reportsApi.getMaintenance(),
  })

  const report = data?.data

  const statusData = report
    ? [
        { name: 'Open', value: report.open },
        { name: 'Assigned', value: report.assigned },
        { name: 'In Progress', value: report.in_progress },
        { name: 'Completed', value: report.completed },
        { name: 'Cancelled', value: report.cancelled },
      ].filter((d) => d.value > 0)
    : []

  const priorityData = (report?.by_priority ?? []).map((p) => ({
    name: capitalizeFirst(p.priority),
    count: p.count,
    fill: PRIORITY_COLORS[p.priority] ?? '#3b82f6',
  }))

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() =>
          downloadCSV(
            report?.by_property.map((p) => ({
              property: p.property_title, requests: p.count,
            })) ?? [],
            'maintenance-report.csv'
          )
        }>
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard title="Total Requests" value={report?.total ?? 0}
          icon={<Wrench className="h-5 w-5" />} color="blue" />
        <SummaryCard
          title="Open / Assigned"
          value={(report?.open ?? 0) + (report?.assigned ?? 0)}
          sub="Need attention"
          icon={<AlertTriangle className="h-5 w-5" />}
          color="yellow"
        />
        <SummaryCard title="Completed" value={report?.completed ?? 0}
          icon={<CheckCircle2 className="h-5 w-5" />} color="green" />
        <SummaryCard
          title="Avg Resolution"
          value={report?.avg_resolution_days != null ? `${report.avg_resolution_days}d` : '—'}
          sub="For completed requests"
          icon={<Clock className="h-5 w-5" />}
          color="purple"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {isLoading ? (
          <><ChartSkeleton /><ChartSkeleton /></>
        ) : (
          <>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">By Status</CardTitle>
              </CardHeader>
              <CardContent>
                {statusData.length === 0 ? (
                  <div className="flex items-center justify-center h-52 text-muted-foreground text-sm">
                    No maintenance requests
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={statusData} dataKey="value" nameKey="name"
                        cx="50%" cy="50%" outerRadius={85}
                        label={({ name, value }) => `${name}: ${value}`}
                        labelLine={false}>
                        {statusData.map((entry, i) => (
                          <Cell key={i} fill={STATUS_COLORS[entry.name] ?? '#9ca3af'} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">By Priority</CardTitle>
              </CardHeader>
              <CardContent>
                {priorityData.length === 0 ? (
                  <div className="flex items-center justify-center h-52 text-muted-foreground text-sm">No data</div>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={priorityData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {priorityData.map((entry, i) => (
                          <Cell key={i} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {!isLoading && (report?.by_property ?? []).length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Properties with Most Requests</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-slate-50">
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Property</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Requests</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Share</th>
                </tr>
              </thead>
              <tbody>
                {report?.by_property.map((p) => (
                  <tr key={p.property_id} className="border-b last:border-0 hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium">{p.property_title}</td>
                    <td className="px-4 py-3 text-right">{p.count}</td>
                    <td className="px-4 py-3 text-right text-muted-foreground">
                      {report.total > 0 ? `${Math.round((p.count / report.total) * 100)}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
