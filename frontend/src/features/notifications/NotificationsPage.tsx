import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Bell, Check, CheckCheck, Trash2, Info, AlertTriangle, DollarSign, Wrench, FileText } from 'lucide-react'
import { notificationsApi } from '@/api/notifications'
import { toast } from '@/hooks/useToast'
import { getErrorMessage, formatDateTime } from '@/utils/helpers'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/utils/helpers'

function getNotificationIcon(type: string) {
  switch (type) {
    case 'payment': return <DollarSign className="h-5 w-5 text-green-600" />
    case 'lease': return <FileText className="h-5 w-5 text-blue-600" />
    case 'maintenance': return <Wrench className="h-5 w-5 text-orange-600" />
    case 'alert': return <AlertTriangle className="h-5 w-5 text-red-600" />
    default: return <Info className="h-5 w-5 text-slate-600" />
  }
}

function getNotificationBg(type: string) {
  switch (type) {
    case 'payment': return 'bg-green-50'
    case 'lease': return 'bg-blue-50'
    case 'maintenance': return 'bg-orange-50'
    case 'alert': return 'bg-red-50'
    default: return 'bg-slate-50'
  }
}

export default function NotificationsPage() {
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['notifications', { filter }],
    queryFn: () => notificationsApi.list({
      limit: 50,
      is_read: filter === 'unread' ? false : undefined,
    }),
  })

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      toast({ title: 'All notifications marked as read' })
    },
    onError: (error) => {
      toast({ title: 'Error', description: getErrorMessage(error), variant: 'destructive' })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
    onError: (error) => {
      toast({ title: 'Error', description: getErrorMessage(error), variant: 'destructive' })
    },
  })

  const notifications = data?.data?.items ?? []
  const unreadCount = notifications.filter((n) => !n.is_read).length

  // Group by date
  const grouped = notifications.reduce<Record<string, typeof notifications>>((acc, n) => {
    const date = new Date(n.created_at).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
    if (!acc[date]) acc[date] = []
    acc[date].push(n)
    return acc
  }, {})

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Notifications</h2>
          <p className="text-sm text-muted-foreground">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}` : 'All caught up!'}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => markAllReadMutation.mutate()}
            disabled={markAllReadMutation.isPending}
          >
            <CheckCheck className="mr-2 h-4 w-4" />
            Mark all as read
          </Button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1 border-b">
        {(['all', 'unread'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              'px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors capitalize',
              filter === f
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            {f}
            {f === 'unread' && unreadCount > 0 && (
              <span className="ml-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-700">
                {unreadCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-start gap-4 p-4 border rounded-lg">
              <Skeleton className="h-10 w-10 rounded-full flex-shrink-0" />
              <div className="space-y-2 flex-1">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Bell className="h-16 w-16 text-muted-foreground opacity-30 mb-4" />
          <h3 className="text-lg font-semibold text-slate-700">
            {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          </h3>
          <p className="text-muted-foreground mt-1">
            {filter === 'unread'
              ? 'You\'re all caught up!'
              : 'You\'ll see important updates here as they happen'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([date, items]) => (
            <div key={date}>
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">{date}</h3>
              <div className="space-y-2">
                {items.map((notification) => (
                  <Card
                    key={notification.id}
                    className={cn(
                      'transition-colors',
                      !notification.is_read ? 'border-blue-200 bg-blue-50/30' : ''
                    )}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div className={cn('flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full', getNotificationBg(notification.type))}>
                          {getNotificationIcon(notification.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1">
                              <p className={cn('text-sm font-medium', !notification.is_read ? 'text-slate-900' : 'text-slate-700')}>
                                {notification.title}
                                {!notification.is_read && (
                                  <span className="ml-2 inline-block h-2 w-2 rounded-full bg-blue-500" />
                                )}
                              </p>
                              <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">{notification.message}</p>
                              <p className="text-xs text-muted-foreground mt-1">{formatDateTime(notification.created_at)}</p>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              {!notification.is_read && (
                                <button
                                  onClick={() => markReadMutation.mutate(notification.id)}
                                  className="p-1.5 rounded text-muted-foreground hover:text-slate-900 hover:bg-slate-100 transition-colors"
                                  title="Mark as read"
                                >
                                  <Check className="h-4 w-4" />
                                </button>
                              )}
                              <button
                                onClick={() => deleteMutation.mutate(notification.id)}
                                className="p-1.5 rounded text-muted-foreground hover:text-red-600 hover:bg-red-50 transition-colors"
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
