import { useQuery } from '@tanstack/react-query'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { TrendingUp, Building2, Home, Download } from 'lucide-react'
import { reportsApi } from '@/api/reports'
import { formatCurrency, formatDate, getStatusColor, capitalizeFirst } from '@/utils/helpers'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import SummaryCard from '../components/SummaryCard'
import ChartSkeleton from '../components/ChartSkeleton'
import { downloadCSV } from '../utils'

const PIE_COLORS = ['#10b981', '#3b82f6', '#f59e0b']

export default function OccupancyTab() {
  const { data, isLoading } = useQuery({
    queryKey: ['reports', 'occupancy'],
    queryFn: () => reportsApi.getOccupancy(),
  })

  const report = data?.data

  const pieData = report
    ? [
        { name: 'Occupied', value: report.occupied },
        { name: 'Vacant', value: report.vacant },
        { name: 'Maintenance', value: report.maintenance },
      ].filter((d) => d.value > 0)
    : []

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() =>
          downloadCSV(
            report?.by_property.map((p) => ({
              property: p.title, city: p.city, type: p.property_type,
              status: p.status, rent: p.rent_amount,
              tenant: p.tenant_name ?? '', lease_expires: p.lease_end_date ?? '',
            })) ?? [],
            'occupancy-report.csv'
          )
        }>
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard title="Occupancy Rate" value={`${report?.occupancy_rate ?? 0}%`}
          icon={<TrendingUp className="h-5 w-5" />} color="green" />
        <SummaryCard title="Total Properties" value={report?.total_properties ?? 0}
          icon={<Building2 className="h-5 w-5" />} color="blue" />
        <SummaryCard title="Occupied" value={report?.occupied ?? 0}
          icon={<Home className="h-5 w-5" />} color="green" />
        <SummaryCard title="Vacant" value={report?.vacant ?? 0}
          icon={<Home className="h-5 w-5" />} color="yellow" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div>
          {isLoading ? <ChartSkeleton /> : (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Occupancy Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                {pieData.length === 0 ? (
                  <div className="flex items-center justify-center h-52 text-muted-foreground text-sm">
                    No properties yet
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={pieData} dataKey="value" nameKey="name"
                        cx="50%" cy="50%" outerRadius={85}
                        label={({ name, value }) => `${name}: ${value}`}
                        labelLine={false}>
                        {pieData.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="lg:col-span-2">
          {isLoading ? <ChartSkeleton /> : (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Property Status</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-auto max-h-72">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-slate-50">
                      <tr className="border-b">
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Property</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Tenant</th>
                        <th className="text-right px-4 py-3 font-medium text-muted-foreground">Rent</th>
                        <th className="text-right px-4 py-3 font-medium text-muted-foreground">Expires</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(report?.by_property ?? []).length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground text-sm">
                            No properties found
                          </td>
                        </tr>
                      ) : (
                        report?.by_property.map((p) => (
                          <tr key={p.property_id} className="border-b last:border-0 hover:bg-slate-50">
                            <td className="px-4 py-3">
                              <div className="font-medium truncate max-w-36">{p.title}</div>
                              <div className="text-xs text-muted-foreground">{p.city}</div>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(p.status)}`}>
                                {capitalizeFirst(p.status)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm">{p.tenant_name ?? '—'}</td>
                            <td className="px-4 py-3 text-right font-medium">{formatCurrency(p.rent_amount)}</td>
                            <td className="px-4 py-3 text-right text-sm">
                              {p.lease_end_date ? formatDate(p.lease_end_date) : '—'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
