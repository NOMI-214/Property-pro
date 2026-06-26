import { DollarSign, TrendingUp, Building2, Wrench, FileText } from 'lucide-react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import RevenueTab from './tabs/RevenueTab'
import PaymentsTab from './tabs/PaymentsTab'
import OccupancyTab from './tabs/OccupancyTab'
import MaintenanceTab from './tabs/MaintenanceTab'
import LeaseExpiryTab from './tabs/LeaseExpiryTab'

export default function ReportsPage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Reports</h2>
        <p className="text-muted-foreground text-sm mt-1">
          Analytics and insights across your portfolio
        </p>
      </div>

      <Tabs defaultValue="revenue" className="space-y-6">
        <TabsList className="grid grid-cols-5 w-full sm:w-auto sm:inline-grid">
          <TabsTrigger value="revenue" className="flex items-center gap-1.5">
            <DollarSign className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Revenue</span>
          </TabsTrigger>
          <TabsTrigger value="payments" className="flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Payments</span>
          </TabsTrigger>
          <TabsTrigger value="occupancy" className="flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Occupancy</span>
          </TabsTrigger>
          <TabsTrigger value="maintenance" className="flex items-center gap-1.5">
            <Wrench className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Maintenance</span>
          </TabsTrigger>
          <TabsTrigger value="leases" className="flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Lease Expiry</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="revenue"><RevenueTab /></TabsContent>
        <TabsContent value="payments"><PaymentsTab /></TabsContent>
        <TabsContent value="occupancy"><OccupancyTab /></TabsContent>
        <TabsContent value="maintenance"><MaintenanceTab /></TabsContent>
        <TabsContent value="leases"><LeaseExpiryTab /></TabsContent>
      </Tabs>
    </div>
  )
}
