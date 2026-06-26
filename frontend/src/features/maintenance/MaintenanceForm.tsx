import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { maintenanceApi } from '@/api/maintenance'
import { propertiesApi } from '@/api/properties'
import { tenantsApi } from '@/api/tenants'
import { toast } from '@/hooks/useToast'
import { getErrorMessage } from '@/utils/helpers'
import type { MaintenanceRequest } from '@/types'

const maintenanceSchema = z.object({
  property_id: z.string().min(1, 'Property is required'),
  tenant_id: z.string().optional(),
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  priority: z.enum(['low', 'medium', 'high', 'emergency']),
  notes: z.string().optional(),
})

type MaintenanceFormData = z.infer<typeof maintenanceSchema>

interface MaintenanceFormProps {
  open: boolean
  onClose: () => void
  request?: MaintenanceRequest | null
}

export default function MaintenanceForm({ open, onClose, request }: MaintenanceFormProps) {
  const queryClient = useQueryClient()
  const isEdit = !!request

  const { data: propertiesData } = useQuery({
    queryKey: ['properties', { limit: 100 }],
    queryFn: () => propertiesApi.list({ limit: 100 }),
    enabled: open,
  })

  const { data: tenantsData } = useQuery({
    queryKey: ['tenants', { limit: 100 }],
    queryFn: () => tenantsApi.list({ limit: 100 }),
    enabled: open,
  })

  const properties = propertiesData?.data?.items ?? []
  const tenants = tenantsData?.data?.items ?? []

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<MaintenanceFormData>({
    resolver: zodResolver(maintenanceSchema),
    defaultValues: { priority: 'medium' },
  })

  useEffect(() => {
    if (request) {
      reset({
        property_id: request.property_id,
        tenant_id: request.tenant_id || '',
        title: request.title,
        description: request.description,
        priority: request.priority,
        notes: request.notes || '',
      })
    } else {
      reset({ property_id: '', tenant_id: '', title: '', description: '', priority: 'medium', notes: '' })
    }
  }, [request, reset])

  const mutation = useMutation({
    mutationFn: (data: MaintenanceFormData) =>
      isEdit ? maintenanceApi.update(request!.id, data) : maintenanceApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance'] })
      toast({ title: isEdit ? 'Request updated' : 'Request created', description: isEdit ? 'Maintenance request updated.' : 'Maintenance request submitted.' })
      onClose()
    },
    onError: (error) => {
      toast({ title: 'Error', description: getErrorMessage(error), variant: 'destructive' })
    },
  })

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Maintenance Request' : 'New Maintenance Request'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input id="title" placeholder="Brief description of the issue" {...register('title')} className={errors.title ? 'border-red-500' : ''} />
            {errors.title && <p className="text-sm text-red-600">{errors.title.message}</p>}
          </div>

          {/* Property */}
          <div className="space-y-2">
            <Label>Property *</Label>
            <Select value={watch('property_id')} onValueChange={(v) => setValue('property_id', v)}>
              <SelectTrigger className={errors.property_id ? 'border-red-500' : ''}>
                <SelectValue placeholder="Select a property" />
              </SelectTrigger>
              <SelectContent>
                {properties.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.property_id && <p className="text-sm text-red-600">{errors.property_id.message}</p>}
          </div>

          {/* Tenant */}
          <div className="space-y-2">
            <Label>Reported By (Tenant)</Label>
            <Select value={watch('tenant_id') || ''} onValueChange={(v) => setValue('tenant_id', v === 'none' ? '' : v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select tenant (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No specific tenant</SelectItem>
                {tenants.map((t) => (
                  <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Priority */}
          <div className="space-y-2">
            <Label>Priority *</Label>
            <Select value={watch('priority')} onValueChange={(v) => setValue('priority', v as MaintenanceFormData['priority'])}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low — Can wait</SelectItem>
                <SelectItem value="medium">Medium — Within a week</SelectItem>
                <SelectItem value="high">High — Within 24h</SelectItem>
                <SelectItem value="emergency">Emergency — Immediate attention</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              placeholder="Detailed description of the maintenance issue..."
              rows={4}
              {...register('description')}
              className={errors.description ? 'border-red-500' : ''}
            />
            {errors.description && <p className="text-sm text-red-600">{errors.description.message}</p>}
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Internal Notes</Label>
            <Textarea id="notes" placeholder="Internal notes..." rows={2} {...register('notes')} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? 'Update Request' : 'Submit Request'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
