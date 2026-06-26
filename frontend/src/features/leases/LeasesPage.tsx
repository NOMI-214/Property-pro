import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { useNavigate } from 'react-router-dom'
import { Plus, FileText, Eye, Pencil, Trash2, MoreVertical } from 'lucide-react'
import { leasesApi } from '@/api/leases'
import { toast } from '@/hooks/useToast'
import { getErrorMessage, formatCurrency, formatDate, getStatusColor, capitalizeFirst } from '@/utils/helpers'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Card, CardContent } from '@/components/ui/card'
import LeaseForm from './LeaseForm'
import type { Lease } from '@/types'

const ITEMS_PER_PAGE = 15

export default function LeasesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all')
  const [page, setPage] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [editLease, setEditLease] = useState<Lease | null>(null)
  const [deleteLease, setDeleteLease] = useState<Lease | null>(null)

  useEffect(() => {
    if (searchParams.get('new') === 'true') {
      setShowForm(true)
      setSearchParams({})
    }
  }, [searchParams, setSearchParams])

  const { data, isLoading } = useQuery({
    queryKey: ['leases', { status: statusFilter, page }],
    queryFn: () => leasesApi.list({
      skip: page * ITEMS_PER_PAGE,
      limit: ITEMS_PER_PAGE,
      status: statusFilter !== 'all' ? statusFilter : undefined,
    }),
    placeholderData: (prev) => prev,
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => leasesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leases'] })
      toast({ title: 'Lease deleted' })
      setDeleteLease(null)
    },
    onError: (error) => {
      toast({ title: 'Error', description: getErrorMessage(error), variant: 'destructive' })
    },
  })

  const leases = data?.data?.items ?? []
  const total = data?.data?.total ?? 0
  const totalPages = Math.ceil(total / ITEMS_PER_PAGE)

  const getDaysRemaining = (endDate: string) => {
    const end = new Date(endDate)
    const today = new Date()
    const diff = Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    return diff
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Leases</h2>
          <p className="text-sm text-muted-foreground">{total} leases total</p>
        </div>
        <Button onClick={() => setShowForm(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Create Lease
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(0) }}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="expired">Expired</SelectItem>
            <SelectItem value="terminated">Terminated</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : leases.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <FileText className="h-16 w-16 text-muted-foreground opacity-30 mb-4" />
              <h3 className="text-lg font-semibold text-slate-700">No leases found</h3>
              <p className="text-muted-foreground mt-1 mb-6">
                {statusFilter !== 'all' ? 'No leases with this status' : 'Create your first lease to get started'}
              </p>
              {statusFilter === 'all' && (
                <Button onClick={() => setShowForm(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Lease
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Property</TableHead>
                  <TableHead>Tenant</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>End Date</TableHead>
                  <TableHead>Monthly Rent</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leases.map((lease) => {
                  const daysRemaining = getDaysRemaining(lease.end_date)
                  const isExpiringSoon = lease.status === 'active' && daysRemaining <= 30 && daysRemaining > 0
                  return (
                    <TableRow
                      key={lease.id}
                      className="cursor-pointer"
                      onClick={() => navigate(`/dashboard/leases/${lease.id}`)}
                    >
                      <TableCell>
                        <p className="font-medium text-slate-900 truncate max-w-[150px]">
                          {lease.property?.title || '—'}
                        </p>
                        <p className="text-xs text-muted-foreground">{lease.property?.city}</p>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{lease.tenant?.name || '—'}</p>
                        <p className="text-xs text-muted-foreground">{lease.tenant?.email}</p>
                      </TableCell>
                      <TableCell className="text-sm">{formatDate(lease.start_date)}</TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm">{formatDate(lease.end_date)}</p>
                          {isExpiringSoon && (
                            <p className="text-xs text-amber-600 font-medium">Expires in {daysRemaining}d</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">{formatCurrency(lease.monthly_rent)}</TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusColor(lease.status)}`}>
                          {capitalizeFirst(lease.status)}
                        </span>
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => navigate(`/dashboard/leases/${lease.id}`)}>
                              <Eye className="mr-2 h-4 w-4" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setEditLease(lease); setShowForm(true) }}>
                              <Pencil className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setDeleteLease(lease)}
                              className="text-red-600 focus:text-red-600 focus:bg-red-50"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {page * ITEMS_PER_PAGE + 1}–{Math.min((page + 1) * ITEMS_PER_PAGE, total)} of {total}
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setPage(page - 1)} disabled={page === 0}>Previous</Button>
            <Button variant="outline" size="sm" onClick={() => setPage(page + 1)} disabled={page >= totalPages - 1}>Next</Button>
          </div>
        </div>
      )}

      <LeaseForm open={showForm} onClose={() => { setShowForm(false); setEditLease(null) }} lease={editLease} />

      <AlertDialog open={!!deleteLease} onOpenChange={() => setDeleteLease(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Lease</AlertDialogTitle>
            <AlertDialogDescription>Are you sure you want to delete this lease? This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={() => deleteLease && deleteMutation.mutate(deleteLease.id)}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
