import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  MapPin,
  BedDouble,
  Bath,
  Square,
  DollarSign,
  Pencil,
  Building2,
  Calendar,
  User,
} from 'lucide-react'
import { propertiesApi } from '@/api/properties'
import { leasesApi } from '@/api/leases'
import { maintenanceApi } from '@/api/maintenance'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatCurrency, formatDate, getStatusColor, capitalizeFirst } from '@/utils/helpers'
import PropertyForm from './PropertyForm'

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [showEdit, setShowEdit] = useState(false)

  const { data: propertyData, isLoading } = useQuery({
    queryKey: ['properties', id],
    queryFn: () => propertiesApi.get(id!),
    enabled: !!id,
  })

  const { data: leasesData } = useQuery({
    queryKey: ['leases', { property_id: id }],
    queryFn: () => leasesApi.list({ property_id: id, limit: 10 }),
    enabled: !!id,
  })

  const { data: maintenanceData } = useQuery({
    queryKey: ['maintenance', { property_id: id }],
    queryFn: () => maintenanceApi.list({ property_id: id, limit: 10 }),
    enabled: !!id,
  })

  const property = propertyData?.data
  const leases = leasesData?.data?.items ?? []
  const maintenanceRequests = maintenanceData?.data?.items ?? []
  const activeLease = leases.find((l) => l.status === 'active')

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-8 w-8" />
          <Skeleton className="h-8 w-48" />
        </div>
        <Skeleton className="h-64 w-full rounded-lg" />
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      </div>
    )
  }

  if (!property) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground">Property not found</p>
        <Button variant="outline" onClick={() => navigate('/dashboard/properties')} className="mt-4">
          Back to Properties
        </Button>
      </div>
    )
  }

  const primaryImage = property.images?.find((img) => img.is_primary) || property.images?.[0]

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard/properties')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h2 className="text-xl font-semibold text-slate-900">{property.title}</h2>
            <div className="flex items-center gap-1 text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" />
              <span className="text-sm">{property.address}, {property.city}, {property.country}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${getStatusColor(property.status)}`}>
            {capitalizeFirst(property.status)}
          </span>
          <Button variant="outline" size="sm" onClick={() => setShowEdit(true)}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </Button>
        </div>
      </div>

      {/* Image */}
      {primaryImage && (
        <div className="h-64 overflow-hidden rounded-xl bg-slate-100">
          <img
            src={`/uploads/${primaryImage.file_path}`}
            alt={property.title}
            className="h-full w-full object-cover"
          />
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {property.bedrooms !== undefined && property.bedrooms !== null && (
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <BedDouble className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-xs text-muted-foreground">Bedrooms</p>
                <p className="font-semibold">{property.bedrooms}</p>
              </div>
            </CardContent>
          </Card>
        )}
        {property.bathrooms !== undefined && property.bathrooms !== null && (
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <Bath className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-xs text-muted-foreground">Bathrooms</p>
                <p className="font-semibold">{property.bathrooms}</p>
              </div>
            </CardContent>
          </Card>
        )}
        {property.area_sqft && (
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <Square className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-xs text-muted-foreground">Area</p>
                <p className="font-semibold">{property.area_sqft.toLocaleString()} sqft</p>
              </div>
            </CardContent>
          </Card>
        )}
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <DollarSign className="h-5 w-5 text-green-600" />
            <div>
              <p className="text-xs text-muted-foreground">Monthly Rent</p>
              <p className="font-semibold">{formatCurrency(property.rent_amount)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="leases">Leases ({leases.length})</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance ({maintenanceRequests.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="mt-4">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle className="text-base">Property Info</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Type</span>
                  <span className="font-medium capitalize">{property.property_type.replace('_', ' ')}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Status</span>
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${getStatusColor(property.status)}`}>
                    {capitalizeFirst(property.status)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Listed</span>
                  <span className="font-medium">{formatDate(property.created_at)}</span>
                </div>
                {property.description && (
                  <div className="pt-2 border-t">
                    <p className="text-sm text-muted-foreground mb-1">Description</p>
                    <p className="text-sm">{property.description}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {activeLease && (
              <Card>
                <CardHeader><CardTitle className="text-base">Current Lease</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-blue-600" />
                    <span className="text-sm font-medium">{activeLease.tenant?.name}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Monthly Rent</span>
                    <span className="font-medium">{formatCurrency(activeLease.monthly_rent)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Start Date</span>
                    <span className="font-medium">{formatDate(activeLease.start_date)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">End Date</span>
                    <span className="font-medium">{formatDate(activeLease.end_date)}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full mt-2"
                    onClick={() => navigate(`/dashboard/leases/${activeLease.id}`)}
                  >
                    View Lease Details
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="leases" className="mt-4">
          {leases.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              No leases for this property
            </div>
          ) : (
            <div className="space-y-3">
              {leases.map((lease) => (
                <Card key={lease.id} className="cursor-pointer hover:shadow-sm" onClick={() => navigate(`/dashboard/leases/${lease.id}`)}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium">{lease.tenant?.name}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>{formatDate(lease.start_date)} – {formatDate(lease.end_date)}</span>
                      </div>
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
          {maintenanceRequests.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              No maintenance requests for this property
            </div>
          ) : (
            <div className="space-y-3">
              {maintenanceRequests.map((req) => (
                <Card key={req.id} className="cursor-pointer hover:shadow-sm" onClick={() => navigate(`/dashboard/maintenance/${req.id}`)}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium">{req.title}</p>
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{req.description}</p>
                    </div>
                    <div className="text-right space-y-1">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${getStatusColor(req.status)}`}>
                        {capitalizeFirst(req.status)}
                      </span>
                      <span className={`block inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${getStatusColor(req.priority)}`}>
                        {capitalizeFirst(req.priority)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <PropertyForm
        open={showEdit}
        onClose={() => setShowEdit(false)}
        property={property}
      />
    </div>
  )
}
