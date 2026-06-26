import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft, Building2, User, Calendar, Pencil, CheckCircle2,
  PlayCircle, UserCheck, XCircle, Clock,
} from 'lucide-react'
import { maintenanceApi } from '@/api/maintenance'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate, formatDateTime, getStatusColor, capitalizeFirst, getPriorityColor } from '@/utils/helpers'
import { toast } from '@/hooks/useToast'
import { getErrorMessage } from '@/utils/helpers'
import MaintenanceForm from './MaintenanceForm'

export default function MaintenanceDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [showEdit, setShowEdit] = useState(false)

  const { data: requestData, isLoading } = useQuery({
    queryKey: ['maintenance', id],
    queryFn: () => maintenanceApi.get(id!),
    enabled: !!id,
  })

  const updateStatusMutation = useMutation({
    mutationFn: ({ status, notes }: { status: string; notes?: string }) =>
      maintenanceApi.updateStatus(id!, status, notes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance'] })
      toast({ title: 'Status updated', description: 'Maintenance request status has been updated.' })
    },
    onError: (error) => {
      toast({ title: 'Error', description: getErrorMessage(error), variant: 'destructive' })
    },
  })

  const request = requestData?.data

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-8 w-8" />
          <Skeleton className="h-8 w-48" />
        </div>
        <Skeleton className="h-48 w-full" />
      </div>
    )
  }

  if (!request) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground">Request not found</p>
        <Button variant="outline" onClick={() => navigate('/dashboard/maintenance')} className="mt-4">Back</Button>
      </div>
    )
  }

  const statusActions = [
    { status: 'open', label: 'Reopen', icon: Clock, show: ['cancelled', 'completed'].includes(request.status) },
    { status: 'assigned', label: 'Mark Assigned', icon: UserCheck, show: request.status === 'open' },
    { status: 'in_progress', label: 'Start Work', icon: PlayCircle, show: ['open', 'assigned'].includes(request.status) },
    { status: 'completed', label: 'Complete', icon: CheckCircle2, show: ['in_progress', 'assigned', 'open'].includes(request.status) },
    { status: 'cancelled', label: 'Cancel', icon: XCircle, show: !['completed', 'cancelled'].includes(request.status) },
  ].filter((a) => a.show)

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard/maintenance')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h2 className="text-xl font-semibold text-slate-900">{request.title}</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${getPriorityColor(request.priority)}`}>
                {request.priority} priority
              </span>
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusColor(request.status)}`}>
                {capitalizeFirst(request.status)}
              </span>
            </div>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowEdit(true)}>
          <Pencil className="mr-2 h-4 w-4" />
          Edit
        </Button>
      </div>

      {/* Status Actions */}
      {statusActions.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <p className="text-sm font-medium text-slate-700 mb-3">Update Status</p>
            <div className="flex flex-wrap gap-2">
              {statusActions.map((action) => {
                const Icon = action.icon
                const isDestructive = action.status === 'cancelled'
                return (
                  <Button
                    key={action.status}
                    variant={isDestructive ? 'outline' : 'outline'}
                    size="sm"
                    className={isDestructive ? 'text-red-600 border-red-200 hover:bg-red-50' : ''}
                    onClick={() => updateStatusMutation.mutate({ status: action.status })}
                    disabled={updateStatusMutation.isPending}
                  >
                    <Icon className="mr-1.5 h-3.5 w-3.5" />
                    {action.label}
                  </Button>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Main Details */}
        <Card>
          <CardHeader><CardTitle className="text-base">Request Details</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Description</p>
              <p className="text-sm leading-relaxed">{request.description}</p>
            </div>
            {request.notes && (
              <div>
                <p className="text-xs text-muted-foreground mb-1">Internal Notes</p>
                <p className="text-sm leading-relaxed text-slate-600">{request.notes}</p>
              </div>
            )}
            <div className="flex items-center gap-2 pt-2 border-t">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Created</p>
                <p className="text-sm">{formatDateTime(request.created_at)}</p>
              </div>
            </div>
            {request.resolved_at && (
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <div>
                  <p className="text-xs text-muted-foreground">Resolved</p>
                  <p className="text-sm">{formatDateTime(request.resolved_at)}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Property + Tenant */}
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Building2 className="h-4 w-4" />Property</CardTitle></CardHeader>
            <CardContent>
              {request.property ? (
                <div className="space-y-1">
                  <p className="font-medium">{request.property.title}</p>
                  <p className="text-sm text-muted-foreground">{request.property.address}</p>
                  <p className="text-sm text-muted-foreground">{request.property.city}, {request.property.country}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => navigate(`/dashboard/properties/${request.property_id}`)}
                  >
                    View Property
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Property not found</p>
              )}
            </CardContent>
          </Card>

          {request.tenant && (
            <Card>
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><User className="h-4 w-4" />Reported By</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-1">
                  <p className="font-medium">{request.tenant.name}</p>
                  <p className="text-sm text-muted-foreground">{request.tenant.email}</p>
                  {request.tenant.phone && (
                    <p className="text-sm text-muted-foreground">{request.tenant.phone}</p>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => navigate(`/dashboard/tenants/${request.tenant_id}`)}
                  >
                    View Tenant
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <MaintenanceForm open={showEdit} onClose={() => setShowEdit(false)} request={request} />
    </div>
  )
}
