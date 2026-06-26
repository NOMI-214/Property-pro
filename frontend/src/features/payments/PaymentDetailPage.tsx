import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Printer, Pencil, Building2, User, Calendar, DollarSign, CreditCard, FileText } from 'lucide-react'
import { paymentsApi } from '@/api/payments'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency, formatDate, getStatusColor, capitalizeFirst } from '@/utils/helpers'
import PaymentForm from './PaymentForm'

export default function PaymentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [showEdit, setShowEdit] = useState(false)

  const { data: paymentData, isLoading } = useQuery({
    queryKey: ['payments', id],
    queryFn: () => paymentsApi.get(id!),
    enabled: !!id,
  })

  const payment = paymentData?.data

  const handlePrint = () => {
    window.print()
  }

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (!payment) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground">Payment not found</p>
        <Button variant="outline" onClick={() => navigate('/dashboard/payments')} className="mt-4">Back</Button>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between print:hidden">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard/payments')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h2 className="text-xl font-semibold text-slate-900">Payment Details</h2>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Print Receipt
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowEdit(true)}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </Button>
        </div>
      </div>

      {/* Receipt Card */}
      <Card className="max-w-2xl mx-auto">
        <CardHeader className="text-center border-b pb-6">
          <div className="flex justify-center mb-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-green-100">
              <DollarSign className="h-8 w-8 text-green-600" />
            </div>
          </div>
          <CardTitle className="text-2xl">Payment Receipt</CardTitle>
          <div className="flex justify-center mt-2">
            <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${getStatusColor(payment.status)}`}>
              {capitalizeFirst(payment.status)}
            </span>
          </div>
          <p className="text-muted-foreground mt-2 font-mono text-sm">
            #{payment.receipt_number || payment.id.slice(0, 12).toUpperCase()}
          </p>
        </CardHeader>

        <CardContent className="p-6 space-y-6">
          {/* Amount */}
          <div className="text-center py-4 bg-slate-50 rounded-lg">
            <p className="text-sm text-muted-foreground">Amount Paid</p>
            <p className="text-4xl font-bold text-slate-900 mt-1">{formatCurrency(payment.amount)}</p>
            <p className="text-sm text-muted-foreground mt-1">{formatDate(payment.payment_date)}</p>
          </div>

          {/* Details */}
          <div className="space-y-4">
            <div className="flex items-start gap-3 py-3 border-b">
              <Building2 className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Property</p>
                <p className="font-medium">{payment.lease?.property?.title || '—'}</p>
                <p className="text-sm text-muted-foreground">{payment.lease?.property?.address}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 py-3 border-b">
              <User className="h-5 w-5 text-purple-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Tenant</p>
                <p className="font-medium">{payment.lease?.tenant?.name || '—'}</p>
                <p className="text-sm text-muted-foreground">{payment.lease?.tenant?.email}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 py-3 border-b">
              <CreditCard className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Payment Method</p>
                <p className="font-medium capitalize">{payment.payment_method.replace('_', ' ')}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 py-3 border-b">
              <Calendar className="h-5 w-5 text-orange-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Payment Date</p>
                <p className="font-medium">{formatDate(payment.payment_date)}</p>
              </div>
            </div>

            {payment.notes && (
              <div className="flex items-start gap-3 py-3">
                <FileText className="h-5 w-5 text-slate-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Notes</p>
                  <p className="text-sm mt-0.5">{payment.notes}</p>
                </div>
              </div>
            )}
          </div>

          <div className="text-center text-xs text-muted-foreground pt-4 border-t">
            <p>PropertyPro — Property Management System</p>
            <p className="mt-1">Generated on {formatDate(new Date().toISOString())}</p>
          </div>
        </CardContent>
      </Card>

      <PaymentForm open={showEdit} onClose={() => setShowEdit(false)} payment={payment} />
    </div>
  )
}
