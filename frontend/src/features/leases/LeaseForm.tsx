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
import { leasesApi } from '@/api/leases'
import { propertiesApi } from '@/api/properties'
import { tenantsApi } from '@/api/tenants'
import { toast } from '@/hooks/useToast'
import { getErrorMessage } from '@/utils/helpers'
import type { Lease } from '@/types'

const leaseSchema = z.object({
  property_id: z.string().min(1, 'Property is required'),
  tenant_id: z.string().min(1, 'Tenant is required'),
  start_date: z.string().min(1, 'Start date is required'),
  end_date: z.string().min(1, 'End date is required'),
  monthly_rent: z.coerce.number().min(1, 'Monthly rent must be greater than 0'),
  security_deposit: z.coerce.number().min(0, 'Security deposit must be 0 or more'),
  notes: z.string().optional(),
})

type LeaseFormData = z.infer<typeof leaseSchema>

interface LeaseFormProps {
  open: boolean
  onClose: () => void
  lease?: Lease | null
}

export default function LeaseForm({ open, onClose, lease }: LeaseFormProps) {
  const queryClient = useQueryClient()
  const isEdit = !!lease

  const { data: propertiesData } = useQuery({
    queryKey: ['properties', { limit: 100 }],
    queryFn: () => propertiesApi.list({ limit: 100, status: 'available' }),
    enabled: open,
  })

  const { data: tenantsData } = useQuery({
    queryKey: ['tenants', { limit: 100 }],
    queryFn: () => tenantsApi.list({ limit: 100 }),
    enabled: open,
  })

  const properties = propertiesData?.data?.items ?? []
  const tenants = tenantsData?.data?.items ?? []

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<LeaseFormData>({
    resolver: zodResolver(leaseSchema),
  })

  const selectedPropertyId = watch('property_id')
  const selectedProperty = properties.find((p) => p.id === selectedPropertyId)

  useEffect(() => {
    if (selectedProperty) {
      setValue('monthly_rent', selectedProperty.rent_amount)
      setValue('security_deposit', selectedProperty.rent_amount * 2)
    }
  }, [selectedProperty, setValue])

  useEffect(() => {
    if (lease) {
      reset({
        property_id: lease.property_id,
        tenant_id: lease.tenant_id,
        start_date: lease.start_date.split('T')[0],
        end_date: lease.end_date.split('T')[0],
        monthly_rent: lease.monthly_rent,
        security_deposit: lease.security_deposit,
        notes: lease.notes || '',
      })
    } else {
      reset({ property_id: '', tenant_id: '', start_date: '', end_date: '', monthly_rent: 0, security_deposit: 0, notes: '' })
    }
  }, [lease, reset])

  const mutation = useMutation({
    mutationFn: (data: LeaseFormData) =>
      isEdit ? leasesApi.update(lease!.id, data) : leasesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leases'] })
      queryClient.invalidateQueries({ queryKey: ['properties'] })
      toast({ title: isEdit ? 'Lease updated' : 'Lease created', description: isEdit ? 'Lease updated successfully.' : 'New lease has been created.' })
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
          <DialogTitle>{isEdit ? 'Edit Lease' : 'Create New Lease'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
          {/* Property */}
          <div className="space-y-2">
            <Label>Property *</Label>
            <Select value={watch('property_id')} onValueChange={(v) => setValue('property_id', v)}>
              <SelectTrigger className={errors.property_id ? 'border-red-500' : ''}>
                <SelectValue placeholder="Select a property" />
              </SelectTrigger>
              <SelectContent>
                {properties.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.title} — {p.city}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.property_id && <p className="text-sm text-red-600">{errors.property_id.message}</p>}
          </div>

          {/* Tenant */}
          <div className="space-y-2">
            <Label>Tenant *</Label>
            <Select value={watch('tenant_id')} onValueChange={(v) => setValue('tenant_id', v)}>
              <SelectTrigger className={errors.tenant_id ? 'border-red-500' : ''}>
                <SelectValue placeholder="Select a tenant" />
              </SelectTrigger>
              <SelectContent>
                {tenants.map((t) => (
                  <SelectItem key={t.id} value={t.id}>{t.name} ({t.email})</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.tenant_id && <p className="text-sm text-red-600">{errors.tenant_id.message}</p>}
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start_date">Start Date *</Label>
              <Input id="start_date" type="date" {...register('start_date')} className={errors.start_date ? 'border-red-500' : ''} />
              {errors.start_date && <p className="text-sm text-red-600">{errors.start_date.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="end_date">End Date *</Label>
              <Input id="end_date" type="date" {...register('end_date')} className={errors.end_date ? 'border-red-500' : ''} />
              {errors.end_date && <p className="text-sm text-red-600">{errors.end_date.message}</p>}
            </div>
          </div>

          {/* Rent + Deposit */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="monthly_rent">Monthly Rent (USD) *</Label>
              <Input id="monthly_rent" type="number" min="0" step="0.01" {...register('monthly_rent')} className={errors.monthly_rent ? 'border-red-500' : ''} />
              {errors.monthly_rent && <p className="text-sm text-red-600">{errors.monthly_rent.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="security_deposit">Security Deposit</Label>
              <Input id="security_deposit" type="number" min="0" step="0.01" {...register('security_deposit')} />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" placeholder="Any additional notes..." rows={3} {...register('notes')} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? 'Update Lease' : 'Create Lease'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
