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
import { paymentsApi } from '@/api/payments'
import { leasesApi } from '@/api/leases'
import { toast } from '@/hooks/useToast'
import { getErrorMessage, formatCurrency } from '@/utils/helpers'
import type { Payment } from '@/types'
import { format } from 'date-fns'

const paymentSchema = z.object({
  lease_id: z.string().min(1, 'Lease is required'),
  amount: z.coerce.number().min(0.01, 'Amount must be greater than 0'),
  payment_method: z.enum(['cash', 'bank_transfer', 'card', 'cheque']),
  status: z.enum(['pending', 'completed', 'failed', 'refunded']).default('completed'),
  payment_date: z.string().min(1, 'Payment date is required'),
  notes: z.string().optional(),
})

type PaymentFormData = z.infer<typeof paymentSchema>

interface PaymentFormProps {
  open: boolean
  onClose: () => void
  payment?: Payment | null
  defaultLeaseId?: string
}

export default function PaymentForm({ open, onClose, payment, defaultLeaseId }: PaymentFormProps) {
  const queryClient = useQueryClient()
  const isEdit = !!payment

  const { data: leasesData } = useQuery({
    queryKey: ['leases', { status: 'active', limit: 100 }],
    queryFn: () => leasesApi.list({ status: 'active', limit: 100 }),
    enabled: open,
  })

  const leases = leasesData?.data?.items ?? []

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<PaymentFormData>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      status: 'completed',
      payment_method: 'bank_transfer',
      payment_date: format(new Date(), 'yyyy-MM-dd'),
    },
  })

  const selectedLeaseId = watch('lease_id')
  const selectedLease = leases.find((l) => l.id === selectedLeaseId)

  useEffect(() => {
    if (selectedLease && !isEdit) {
      setValue('amount', selectedLease.monthly_rent)
    }
  }, [selectedLease, setValue, isEdit])

  useEffect(() => {
    if (payment) {
      reset({
        lease_id: payment.lease_id,
        amount: payment.amount,
        payment_method: payment.payment_method,
        status: payment.status,
        payment_date: payment.payment_date.split('T')[0],
        notes: payment.notes || '',
      })
    } else {
      reset({
        lease_id: defaultLeaseId || '',
        amount: 0,
        payment_method: 'bank_transfer',
        status: 'completed',
        payment_date: format(new Date(), 'yyyy-MM-dd'),
        notes: '',
      })
    }
  }, [payment, defaultLeaseId, reset])

  const mutation = useMutation({
    mutationFn: (data: PaymentFormData) =>
      isEdit ? paymentsApi.update(payment!.id, data) : paymentsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] })
      toast({ title: isEdit ? 'Payment updated' : 'Payment recorded', description: isEdit ? 'Payment updated successfully.' : 'Payment has been recorded.' })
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
          <DialogTitle>{isEdit ? 'Edit Payment' : 'Record Payment'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
          {/* Lease */}
          <div className="space-y-2">
            <Label>Lease *</Label>
            <Select value={watch('lease_id')} onValueChange={(v) => setValue('lease_id', v)}>
              <SelectTrigger className={errors.lease_id ? 'border-red-500' : ''}>
                <SelectValue placeholder="Select a lease" />
              </SelectTrigger>
              <SelectContent>
                {leases.map((l) => (
                  <SelectItem key={l.id} value={l.id}>
                    {l.property?.title} — {l.tenant?.name} ({formatCurrency(l.monthly_rent)}/mo)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.lease_id && <p className="text-sm text-red-600">{errors.lease_id.message}</p>}
          </div>

          {/* Amount + Date */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Amount (USD) *</Label>
              <Input id="amount" type="number" min="0" step="0.01" {...register('amount')} className={errors.amount ? 'border-red-500' : ''} />
              {errors.amount && <p className="text-sm text-red-600">{errors.amount.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="payment_date">Payment Date *</Label>
              <Input id="payment_date" type="date" {...register('payment_date')} className={errors.payment_date ? 'border-red-500' : ''} />
              {errors.payment_date && <p className="text-sm text-red-600">{errors.payment_date.message}</p>}
            </div>
          </div>

          {/* Method + Status */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Payment Method *</Label>
              <Select value={watch('payment_method')} onValueChange={(v) => setValue('payment_method', v as PaymentFormData['payment_method'])}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={watch('status')} onValueChange={(v) => setValue('status', v as PaymentFormData['status'])}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                  <SelectItem value="refunded">Refunded</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" placeholder="Additional notes..." rows={2} {...register('notes')} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? 'Update Payment' : 'Record Payment'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
