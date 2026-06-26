import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { DollarSign, TrendingUp, Download } from 'lucide-react'
import { reportsApi } from '@/api/reports'
import { formatCurrency, capitalizeFirst } from '@/utils/helpers'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import SummaryCard from '../components/SummaryCard'
import ChartSkeleton from '../components/ChartSkeleton'
import { CHART_COLORS, fmtAxis, downloadCSV } from '../utils'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const currentYear = new Date().getFullYear()

export default function RevenueTab() {
  const [year, setYear] = useState(String(currentYear))

  const { data, isLoading } = useQuery({
    queryKey: ['reports', 'revenue', year],
    queryFn: () => reportsApi.getRevenue({ year: Number(year) }),
  })

  const report = data?.data

  const monthlyData = (report?.monthly_breakdown ?? []).map((r) => ({
    month: MONTHS[r.month - 1],
    revenue: r.revenue,
  }))

  const methodData = (report?.by_method ?? []).map((m) => ({
    name: capitalizeFirst(m.method.replace(/_/g, ' ')),
    value: m.amount,
  }))

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-muted-foreground">Year</label>
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[currentYear, currentYear - 1, currentYear - 2].map((y) => (
                <SelectItem key={y} value={String(y)}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="sm:ml-auto">
          <Button variant="outline" size="sm" onClick={() =>
            downloadCSV(
              report?.monthly_breakdown.map((r) => ({
                year: r.year,
                month: MONTHS[r.month - 1],
                revenue: r.revenue,
                payments: r.payment_count,
              })) ?? [],
              `revenue-${year}.csv`
            )
          }>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Card key={i}><CardContent className="p-5"><Skeleton className="h-4 w-24 mb-2" /><Skeleton className="h-8 w-32" /></CardContent></Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <SummaryCard
            title="Total Revenue"
            value={formatCurrency(report?.total_revenue ?? 0)}
            sub={`${year} year-to-date`}
            icon={<DollarSign className="h-5 w-5" />}
            color="green"
          />
          <SummaryCard
            title="Total Payments"
            value={report?.total_payments ?? 0}
            sub="Completed transactions"
            icon={<TrendingUp className="h-5 w-5" />}
            color="blue"
          />
          <SummaryCard
            title="Avg per Payment"
            value={(report?.total_payments ?? 0) > 0
              ? formatCurrency((report!.total_revenue) / (report!.total_payments))
              : '—'}
            icon={<DollarSign className="h-5 w-5" />}
            color="indigo"
          />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {isLoading ? <ChartSkeleton /> : (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Monthly Revenue — {year}</CardTitle>
              </CardHeader>
              <CardContent>
                {monthlyData.length === 0 ? (
                  <div className="flex items-center justify-center h-52 text-muted-foreground text-sm">
                    No revenue data for {year}
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={monthlyData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} tickFormatter={fmtAxis} />
                      <Tooltip formatter={(v: number) => formatCurrency(v)} />
                      <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <div>
          {isLoading ? <ChartSkeleton /> : (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">By Payment Method</CardTitle>
              </CardHeader>
              <CardContent>
                {methodData.length === 0 ? (
                  <div className="flex items-center justify-center h-52 text-muted-foreground text-sm">No data</div>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={methodData} dataKey="value" nameKey="name"
                        cx="50%" cy="50%" outerRadius={80}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        labelLine={false}>
                        {methodData.map((_, i) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {!isLoading && (report?.by_property ?? []).length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Revenue by Property</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-slate-50">
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Property</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Revenue</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Payments</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Avg / Payment</th>
                  </tr>
                </thead>
                <tbody>
                  {report?.by_property.map((p) => (
                    <tr key={p.property_id} className="border-b last:border-0 hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium">{p.property_title}</td>
                      <td className="px-4 py-3 text-right text-green-700 font-medium">{formatCurrency(p.revenue)}</td>
                      <td className="px-4 py-3 text-right">{p.payment_count}</td>
                      <td className="px-4 py-3 text-right">
                        {formatCurrency(p.payment_count > 0 ? p.revenue / p.payment_count : 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
