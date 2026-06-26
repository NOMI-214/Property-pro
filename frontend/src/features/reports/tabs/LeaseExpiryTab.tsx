import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { FileText, AlertTriangle, CheckCircle2, DollarSign, Download } from 'lucide-react'
import { reportsApi } from '@/api/reports'
import { formatCurrency, formatDate } from '@/utils/helpers'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import SummaryCard from '../components/SummaryCard'
import { downloadCSV } from '../utils'

function urgencyClass(daysRemaining: number): string {
  if (daysRemaining <= 14) return 'text-red-600 font-semibold'
  if (daysRemaining <= 30) return 'text-orange-600 font-medium'
  if (daysRemaining <= 60) return 'text-yellow-600'
  return 'text-slate-600'
}

export default function LeaseExpiryTab() {
  const [days, setDays] = useState('90')

  const { data, isLoading } = useQuery({
    queryKey: ['reports', 'lease-expiry', days],
    queryFn: () => reportsApi.getLeaseExpiry(Number(days)),
  })

  const report = data?.data
  const critical = report?.items.filter((i) => i.days_remaining <= 14).length ?? 0
  const revenueAtRisk = report?.items.reduce((sum, i) => sum + i.monthly_rent, 0) ?? 0

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-muted-foreground">Expiring within</label>
          <Select value={days} onValueChange={setDays}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30">30 days</SelectItem>
              <SelectItem value="60">60 days</SelectItem>
              <SelectItem value="90">90 days</SelectItem>
              <SelectItem value="180">180 days</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="sm:ml-auto">
          <Button variant="outline" size="sm" onClick={() =>
            downloadCSV(
              report?.items.map((i) => ({
                property: i.property_title, tenant: i.tenant_name,
                email: i.tenant_email, end_date: i.end_date,
                days_remaining: i.days_remaining, monthly_rent: i.monthly_rent,
              })) ?? [],
              `lease-expiry-${days}d.csv`
            )
          }>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          title="Expiring Leases"
          value={report?.total ?? 0}
          sub={`Within next ${days} days`}
          icon={<FileText className="h-5 w-5" />}
          color={(report?.total ?? 0) > 0 ? 'yellow' : 'green'}
        />
        <SummaryCard
          title="Critical (≤14 days)"
          value={critical}
          sub="Immediate action needed"
          icon={<AlertTriangle className="h-5 w-5" />}
          color="red"
        />
        <SummaryCard
          title="Monthly Revenue at Risk"
          value={formatCurrency(revenueAtRisk)}
          sub="From expiring leases"
          icon={<DollarSign className="h-5 w-5" />}
          color="purple"
        />
      </div>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <CardTitle className="text-base">Leases Expiring in {days} Days</CardTitle>
            {(report?.total ?? 0) > 0 && (
              <Badge variant="warning">{report?.total} leases</Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
            </div>
          ) : (report?.items ?? []).length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <CheckCircle2 className="h-10 w-10 text-green-500 mb-3 opacity-80" />
              <p className="font-medium text-slate-700">No leases expiring soon</p>
              <p className="text-sm text-muted-foreground mt-1">
                All leases are valid beyond {days} days
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-slate-50">
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Property</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Tenant</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Expires</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Days Left</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Monthly Rent</th>
                  </tr>
                </thead>
                <tbody>
                  {report?.items.map((item) => (
                    <tr key={item.lease_id} className="border-b last:border-0 hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="font-medium">{item.property_title}</div>
                        <div className="text-xs text-muted-foreground truncate max-w-40">{item.address}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div>{item.tenant_name}</div>
                        <div className="text-xs text-muted-foreground">{item.tenant_email}</div>
                      </td>
                      <td className="px-4 py-3 text-right">{formatDate(item.end_date)}</td>
                      <td className={`px-4 py-3 text-right ${urgencyClass(item.days_remaining)}`}>
                        {item.days_remaining}d
                      </td>
                      <td className="px-4 py-3 text-right font-medium">
                        {formatCurrency(item.monthly_rent)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
