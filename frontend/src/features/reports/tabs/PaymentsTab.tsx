import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { DollarSign, CheckCircle2, Clock, AlertTriangle, Download } from 'lucide-react'
import { reportsApi } from '@/api/reports'
import { formatCurrency, capitalizeFirst } from '@/utils/helpers'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import SummaryCard from '../components/SummaryCard'
import ChartSkeleton from '../components/ChartSkeleton'
import { CHART_COLORS, fmtAxis, downloadCSV } from '../utils'

const today = new Date().toISOString().slice(0, 10)
const yearStart = `${new Date().getFullYear()}-01-01`

const STATUS_COLORS: Record<string, string> = {
  Completed: '#10b981',
  Pending: '#f59e0b',
  Failed: '#ef4444',
  Refunded: '#8b5cf6',
}

export default function PaymentsTab() {
  const [fromDate, setFromDate] = useState(yearStart)
  const [toDate, setToDate] = useState(today)

  const { data, isLoading } = useQuery({
    queryKey: ['reports', 'payments', fromDate, toDate],
    queryFn: () => reportsApi.getPayments({ from_date: fromDate, to_date: toDate }),
  })

  const report = data?.data

  const statusData = (report?.by_status ?? []).map((s) => ({
    name: capitalizeFirst(s.status),
    count: s.count,
    amount: s.amount,
  }))

  const methodData = (report?.by_method ?? []).map((m) => ({
    name: capitalizeFirst(m.method.replace(/_/g, ' ')),
    amount: m.amount,
  }))

  const byStatus = (status: string) => report?.by_status.find((s) => s.status === status)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">From</label>
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">To</label>
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
        </div>
        <div className="sm:ml-auto">
          <Button variant="outline" size="sm" onClick={() =>
            downloadCSV(
              report?.by_status.map((s) => ({ status: s.status, count: s.count, amount: s.amount })) ?? [],
              `payments-${fromDate}-${toDate}.csv`
            )
          }>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          title="Total Collected"
          value={formatCurrency(byStatus('completed')?.amount ?? 0)}
          sub={`${byStatus('completed')?.count ?? 0} payments`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          color="green"
        />
        <SummaryCard
          title="Pending"
          value={formatCurrency(byStatus('pending')?.amount ?? 0)}
          sub={`${byStatus('pending')?.count ?? 0} payments`}
          icon={<Clock className="h-5 w-5" />}
          color="yellow"
        />
        <SummaryCard
          title="Failed"
          value={formatCurrency(byStatus('failed')?.amount ?? 0)}
          sub={`${byStatus('failed')?.count ?? 0} payments`}
          icon={<AlertTriangle className="h-5 w-5" />}
          color="red"
        />
        <SummaryCard
          title="Total Transactions"
          value={report?.total_payments ?? 0}
          sub="All statuses"
          icon={<DollarSign className="h-5 w-5" />}
          color="blue"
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
                    No payments in selected range
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={statusData} layout="vertical" margin={{ left: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={fmtAxis} />
                      <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={72} />
                      <Tooltip formatter={(v: number) => formatCurrency(v)} />
                      <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
                        {statusData.map((entry, i) => (
                          <Cell key={i} fill={STATUS_COLORS[entry.name] ?? CHART_COLORS[i]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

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
                      <Pie data={methodData} dataKey="amount" nameKey="name"
                        cx="50%" cy="50%" outerRadius={85}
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
          </>
        )}
      </div>
    </div>
  )
}
