import { useNavigate } from 'react-router-dom'
import { MapPin, BedDouble, Bath, Square, DollarSign, MoreVertical, Pencil, Trash2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { formatCurrency, capitalizeFirst, getStatusColor } from '@/utils/helpers'
import type { Property } from '@/types'

interface PropertyCardProps {
  property: Property
  onEdit: (property: Property) => void
  onDelete: (property: Property) => void
}

export default function PropertyCard({ property, onEdit, onDelete }: PropertyCardProps) {
  const navigate = useNavigate()
  const primaryImage = property.images?.find((img) => img.is_primary) || property.images?.[0]

  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow cursor-pointer group">
      {/* Image */}
      <div
        className="relative h-48 bg-slate-100 overflow-hidden"
        onClick={() => navigate(`/dashboard/properties/${property.id}`)}
      >
        {primaryImage ? (
          <img
            src={`/uploads/${primaryImage.file_path}`}
            alt={property.title}
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <div className="text-4xl text-slate-300">🏠</div>
          </div>
        )}
        <div className="absolute top-3 left-3">
          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusColor(property.status)}`}>
            {capitalizeFirst(property.status)}
          </span>
        </div>
        <div className="absolute top-3 right-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 bg-white/90 hover:bg-white shadow-sm"
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onEdit(property) }}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={(e) => { e.stopPropagation(); onDelete(property) }}
                className="text-red-600 focus:text-red-600 focus:bg-red-50"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <CardContent
        className="p-4"
        onClick={() => navigate(`/dashboard/properties/${property.id}`)}
      >
        <div>
          <h3 className="font-semibold text-slate-900 truncate">{property.title}</h3>
          <div className="flex items-center gap-1 mt-1 text-slate-500">
            <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="text-sm truncate">{property.city}, {property.country}</span>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-3 text-slate-600">
          {property.bedrooms !== undefined && property.bedrooms !== null && (
            <div className="flex items-center gap-1">
              <BedDouble className="h-3.5 w-3.5" />
              <span className="text-xs">{property.bedrooms} bed</span>
            </div>
          )}
          {property.bathrooms !== undefined && property.bathrooms !== null && (
            <div className="flex items-center gap-1">
              <Bath className="h-3.5 w-3.5" />
              <span className="text-xs">{property.bathrooms} bath</span>
            </div>
          )}
          {property.area_sqft && (
            <div className="flex items-center gap-1">
              <Square className="h-3.5 w-3.5" />
              <span className="text-xs">{property.area_sqft.toLocaleString()} sqft</span>
            </div>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-1 text-slate-900">
            <DollarSign className="h-4 w-4 text-green-600" />
            <span className="font-bold text-lg">{formatCurrency(property.rent_amount)}</span>
            <span className="text-xs text-muted-foreground">/mo</span>
          </div>
          <Badge variant="outline" className="text-xs capitalize">
            {property.property_type.replace('_', ' ')}
          </Badge>
        </div>
      </CardContent>
    </Card>
  )
}
