import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Building2, User, Calendar, DollarSign, Pencil, XCircle, RefreshCw } from 'lucide-react'
import { leasesApi } from '@/api/leases'
import { paymentsApi } from '@/api/payments'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { formatCurrency, formatDate, getStatusColor, capitalizeFirst } from '@/utils/helpers'
import { toast } from '@/hooks/useToast'
import { getErrorMessage } from '@/utils/helpers'
import LeaseForm from './LeaseForm'

export default function LeaseDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [showEdit, setShowEdit] = useState(false)
  const [showTerminate, setShowTerminate] = useState(false)

  const { data: leaseData, isLoading } = useQuery({
    queryKey: ['leases', id],
    queryFn: () => leasesApi.get(id!),
    enabled: !!id,
  })

  const { data: paymentsData } = useQuery({
    queryKey: ['payments', { lease_id: id }],
    queryFn: () => paymentsApi.list({ lease_id: id, limit: 20 }),
    enabled: !!id,
  })

  const terminateMutation = useMutation({
    mutationFn: () => leasesApi.terminate(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leases'] })
      toast({ title: 'Lease terminated', description: 'The lease has been terminated.' })
      setShowTerminate(false)
    },
    onError: (error) => {
      toast({ title: 'Error', description: getErrorMessage(error), variant: 'destructive' })
    },
  })

  const lease = leaseData?.data
  const payments = paymentsData?.data?.items ?? []

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-8 w-8" />
          <Skeleton className="h-8 w-48" />
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      </div>
    )
  }

  if (!lease) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground">Lease not found</p>
        <Button variant="outline" onClick={() => navigate('/dashboard/leases')} className="mt-4">Back</Button>
      </div>
    )
  }

  const daysRemaining = Math.ceil((new Date(lease.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  const totalPaid = payments.filter((p) => p.status === 'completed').reduce((sum, p) => sum + p.amount, 0)

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard/leases')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Lease Details</h2>
            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusColor(lease.status)}`}>
              {capitalizeFirst(lease.status)}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowEdit(true)}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </Button>
          {lease.status === 'active' && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowTerminate(true)}
              className="text-red-600 border-red-200 hover:bg-red-50"
            >
              <XCircle className="mr-2 h-4 w-4" />
              Terminate
            </Button>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Monthly Rent</p>
            <p className="text-xl font-bold mt-1">{formatCurrency(lease.monthly_rent)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Security Deposit</p>
            <p className="text-xl font-bold mt-1">{formatCurrency(lease.security_deposit)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Paid</p>
            <p className="text-xl font-bold mt-1 text-green-600">{formatCurrency(totalPaid)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Days Remaining</p>
            <p className={`text-xl font-bold mt-1 ${daysRemaining < 30 ? 'text-amber-600' : 'text-slate-900'}`}>
              {daysRemaining > 0 ? daysRemaining : 'Expired'}
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="payments">Payments ({payments.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="mt-4">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><Building2 className="h-4 w-4" />Property</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                <p className="font-medium">{lease.property?.title}</p>
                <p className="text-sm text-muted-foreground">{lease.property?.address}, {lease.property?.city}</p>
                <Button variant="outline" size="sm" onClick={() => navigate(`/dashboard/properties/${lease.property_id}`)}>
                  View Property
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><User className="h-4 w-4" />Tenant</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                <p className="font-medium">{lease.tenant?.name}</p>
                <p className="text-sm text-muted-foreground">{lease.tenant?.email}</p>
                {lease.tenant?.phone && <p className="text-sm text-muted-foreground">{lease.tenant.phone}</p>}
                <Button variant="outline" size="sm" onClick={() => navigate(`/dashboard/tenants/${lease.tenant_id}`)}>
                  View Tenant
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><Calendar className="h-4 w-4" />Lease Period</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Start Date</span>
                  <span className="font-medium">{formatDate(lease.start_date)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">End Date</span>
                  <span className="font-medium">{formatDate(lease.end_date)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Duration</span>
                  <span className="font-medium">
                    {Math.round((new Date(lease.end_date).getTime() - new Date(lease.start_date).getTime()) / (1000 * 60 * 60 * 24 * 30))} months
                  </span>
                </div>
              </CardContent>
            </Card>

            {lease.notes && (
              <Card>
                <CardHeader><CardTitle className="text-base">Notes</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-sm text-slate-600">{lease.notes}</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="payments" className="mt-4">
          <div className="flex justify-end mb-4">
            <Button size="sm" onClick={() => navigate('/dashboard/payments?new=true')}>
              <DollarSign className="mr-2 h-4 w-4" />
              Record Payment
            </Button>
          </div>
          {payments.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">No payments recorded for this lease</div>
          ) : (
            <Card>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-4 font-medium text-muted-foreground">Date</th>
                      <th className="text-left p-4 font-medium text-muted-foreground">Amount</th>
                      <th className="text-left p-4 font-medium text-muted-foreground">Method</th>
                      <th className="text-left p-4 font-medium text-muted-foreground">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((payment) => (
                      <tr
                        key={payment.id}
                        className="border-b last:border-0 hover:bg-muted/50 cursor-pointer"
                        onClick={() => navigate(`/dashboard/payments/${payment.id}`)}
                      >
                        <td className="p-4">{formatDate(payment.payment_date)}</td>
                        <td className="p-4 font-medium">{formatCurrency(payment.amount)}</td>
                        <td className="p-4 capitalize">{payment.payment_method.replace('_', ' ')}</td>
                        <td className="p-4">
                          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusColor(payment.status)}`}>
                            {capitalizeFirst(payment.status)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      <LeaseForm open={showEdit} onClose={() => setShowEdit(false)} lease={lease} />

      <AlertDialog open={showTerminate} onOpenChange={setShowTerminate}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Terminate Lease</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to terminate this lease? This will mark the lease as terminated and the property will be set to available.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => terminateMutation.mutate()}
            >
              Terminate Lease
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
