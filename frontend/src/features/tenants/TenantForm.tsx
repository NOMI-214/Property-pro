import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { tenantsApi } from '@/api/tenants'
import { toast } from '@/hooks/useToast'
import { getErrorMessage } from '@/utils/helpers'
import type { Tenant } from '@/types'

const tenantSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
  national_id: z.string().optional(),
  occupation: z.string().optional(),
  emergency_contact_name: z.string().optional(),
  emergency_contact_phone: z.string().optional(),
})

type TenantFormData = z.infer<typeof tenantSchema>

interface TenantFormProps {
  open: boolean
  onClose: () => void
  tenant?: Tenant | null
}

export default function TenantForm({ open, onClose, tenant }: TenantFormProps) {
  const queryClient = useQueryClient()
  const isEdit = !!tenant

  const { register, handleSubmit, reset, formState: { errors } } = useForm<TenantFormData>({
    resolver: zodResolver(tenantSchema),
  })

  useEffect(() => {
    if (tenant) {
      reset({
        name: tenant.name,
        email: tenant.email,
        phone: tenant.phone || '',
        national_id: tenant.national_id || '',
        occupation: tenant.occupation || '',
        emergency_contact_name: tenant.emergency_contact_name || '',
        emergency_contact_phone: tenant.emergency_contact_phone || '',
      })
    } else {
      reset({ name: '', email: '', phone: '', national_id: '', occupation: '', emergency_contact_name: '', emergency_contact_phone: '' })
    }
  }, [tenant, reset])

  const mutation = useMutation({
    mutationFn: (data: TenantFormData) =>
      isEdit ? tenantsApi.update(tenant!.id, data) : tenantsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] })
      toast({ title: isEdit ? 'Tenant updated' : 'Tenant added', description: isEdit ? 'Tenant info updated.' : 'New tenant has been added.' })
      onClose()
    },
    onError: (error) => {
      toast({ title: 'Error', description: getErrorMessage(error), variant: 'destructive' })
    },
  })

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Tenant' : 'Add New Tenant'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-2">
              <Label htmlFor="name">Full Name *</Label>
              <Input id="name" placeholder="John Smith" {...register('name')} className={errors.name ? 'border-red-500' : ''} />
              {errors.name && <p className="text-sm text-red-600">{errors.name.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input id="email" type="email" placeholder="john@example.com" {...register('email')} className={errors.email ? 'border-red-500' : ''} />
              {errors.email && <p className="text-sm text-red-600">{errors.email.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" placeholder="+1 (555) 000-0000" {...register('phone')} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="national_id">National ID</Label>
              <Input id="national_id" placeholder="ID number" {...register('national_id')} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="occupation">Occupation</Label>
              <Input id="occupation" placeholder="Software Engineer" {...register('occupation')} />
            </div>
          </div>

          <div className="border-t pt-4">
            <p className="text-sm font-medium text-slate-700 mb-3">Emergency Contact</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="emergency_contact_name">Contact Name</Label>
                <Input id="emergency_contact_name" placeholder="Jane Smith" {...register('emergency_contact_name')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="emergency_contact_phone">Contact Phone</Label>
                <Input id="emergency_contact_phone" placeholder="+1 (555) 000-0000" {...register('emergency_contact_phone')} />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? 'Update Tenant' : 'Add Tenant'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
