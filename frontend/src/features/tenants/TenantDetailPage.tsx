import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Mail, Phone, User, Pencil, FileText, CreditCard, AlertCircle } from 'lucide-react'
import { tenantsApi } from '@/api/tenants'
import { leasesApi } from '@/api/leases'
import { paymentsApi } from '@/api/payments'
import { maintenanceApi } from '@/api/maintenance'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency, formatDate, getStatusColor, capitalizeFirst, getInitials } from '@/utils/helpers'
import TenantForm from './TenantForm'

export default function TenantDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [showEdit, setShowEdit] = useState(false)

  const { data: tenantData, isLoading } = useQuery({
    queryKey: ['tenants', id],
    queryFn: () => tenantsApi.get(id!),
    enabled: !!id,
  })

  const { data: leasesData } = useQuery({
    queryKey: ['leases', { tenant_id: id }],
    queryFn: () => leasesApi.list({ tenant_id: id, limit: 10 }),
    enabled: !!id,
  })

  const { data: maintenanceData } = useQuery({
    queryKey: ['maintenance', { tenant_id: id }],
    queryFn: () => maintenanceApi.list({ limit: 10 }),
    enabled: !!id,
  })

  const tenant = tenantData?.data
  const leases = leasesData?.data?.items ?? []
  const maintenance = maintenanceData?.data?.items?.filter((m) => m.tenant_id === id) ?? []
  const activeLease = leases.find((l) => l.status === 'active')

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-8 w-8" />
          <Skeleton className="h-16 w-16 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>
      </div>
    )
  }

  if (!tenant) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground">Tenant not found</p>
        <Button variant="outline" onClick={() => navigate('/dashboard/tenants')} className="mt-4">Back</Button>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard/tenants')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Avatar className="h-14 w-14">
            <AvatarFallback className="bg-blue-100 text-blue-700 text-xl font-bold">
              {getInitials(tenant.name)}
            </AvatarFallback>
          </Avatar>
          <div>
            <h2 className="text-xl font-semibold text-slate-900">{tenant.name}</h2>
            <div className="flex items-center gap-3 mt-1">
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Mail className="h-3.5 w-3.5" />
                <span>{tenant.email}</span>
              </div>
              {tenant.phone && (
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Phone className="h-3.5 w-3.5" />
                  <span>{tenant.phone}</span>
                </div>
              )}
            </div>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowEdit(true)}>
          <Pencil className="mr-2 h-4 w-4" />
          Edit
        </Button>
      </div>

      {/* Active Lease Banner */}
      {activeLease && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm font-medium text-blue-900">Active Lease</p>
                <p className="text-xs text-blue-700">
                  {activeLease.property?.title} · {formatDate(activeLease.start_date)} – {formatDate(activeLease.end_date)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold text-blue-900">{formatCurrency(activeLease.monthly_rent)}/mo</span>
              <Button size="sm" variant="outline" onClick={() => navigate(`/dashboard/leases/${activeLease.id}`)}>
                View Lease
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="info">
        <TabsList>
          <TabsTrigger value="info">Info</TabsTrigger>
          <TabsTrigger value="leases">Leases ({leases.length})</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance ({maintenance.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="info" className="mt-4">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle className="text-base">Personal Information</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {[
                  { label: 'Full Name', value: tenant.name, icon: <User className="h-4 w-4" /> },
                  { label: 'Email', value: tenant.email, icon: <Mail className="h-4 w-4" /> },
                  { label: 'Phone', value: tenant.phone || '—' },
                  { label: 'National ID', value: tenant.national_id || '—' },
                  { label: 'Occupation', value: tenant.occupation || '—' },
                  { label: 'Member Since', value: formatDate(tenant.created_at) },
                ].map((item) => (
                  <div key={item.label} className="flex justify-between text-sm py-1 border-b last:border-0">
                    <span className="text-muted-foreground">{item.label}</span>
                    <span className="font-medium">{item.value}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Emergency Contact</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {tenant.emergency_contact_name || tenant.emergency_contact_phone ? (
                  <>
                    <div className="flex justify-between text-sm py-1 border-b">
                      <span className="text-muted-foreground">Name</span>
                      <span className="font-medium">{tenant.emergency_contact_name || '—'}</span>
                    </div>
                    <div className="flex justify-between text-sm py-1">
                      <span className="text-muted-foreground">Phone</span>
                      <span className="font-medium">{tenant.emergency_contact_phone || '—'}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-2 text-muted-foreground py-4">
                    <AlertCircle className="h-4 w-4" />
                    <span className="text-sm">No emergency contact on file</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="leases" className="mt-4">
          {leases.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">No leases for this tenant</div>
          ) : (
            <div className="space-y-3">
              {leases.map((lease) => (
                <Card key={lease.id} className="cursor-pointer hover:shadow-sm" onClick={() => navigate(`/dashboard/leases/${lease.id}`)}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium">{lease.property?.title}</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {formatDate(lease.start_date)} – {formatDate(lease.end_date)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{formatCurrency(lease.monthly_rent)}/mo</p>
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${getStatusColor(lease.status)}`}>
                        {capitalizeFirst(lease.status)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="maintenance" className="mt-4">
          {maintenance.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">No maintenance requests from this tenant</div>
          ) : (
            <div className="space-y-3">
              {maintenance.map((req) => (
                <Card key={req.id} className="cursor-pointer hover:shadow-sm" onClick={() => navigate(`/dashboard/maintenance/${req.id}`)}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium">{req.title}</p>
                      <p className="text-sm text-muted-foreground">{req.property?.title}</p>
                    </div>
                    <div className="space-y-1 text-right">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${getStatusColor(req.status)}`}>
                        {capitalizeFirst(req.status)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <TenantForm open={showEdit} onClose={() => setShowEdit(false)} tenant={tenant} />
    </div>
  )
}
