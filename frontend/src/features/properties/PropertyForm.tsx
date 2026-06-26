import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { propertiesApi } from '@/api/properties'
import { toast } from '@/hooks/useToast'
import { getErrorMessage } from '@/utils/helpers'
import type { Property } from '@/types'

const propertySchema = z.object({
  title: z.string().min(2, 'Title must be at least 2 characters'),
  description: z.string().optional(),
  address: z.string().min(5, 'Address is required'),
  city: z.string().min(2, 'City is required'),
  country: z.string().min(2, 'Country is required'),
  property_type: z.enum(['apartment', 'house', 'office', 'commercial', 'warehouse']),
  bedrooms: z.coerce.number().min(0).optional(),
  bathrooms: z.coerce.number().min(0).optional(),
  area_sqft: z.coerce.number().min(0).optional(),
  rent_amount: z.coerce.number().min(1, 'Rent amount must be greater than 0'),
  status: z.enum(['available', 'occupied', 'maintenance', 'inactive']).default('available'),
})

type PropertyFormData = z.infer<typeof propertySchema>

interface PropertyFormProps {
  open: boolean
  onClose: () => void
  property?: Property | null
}

export default function PropertyForm({ open, onClose, property }: PropertyFormProps) {
  const queryClient = useQueryClient()
  const isEdit = !!property

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<PropertyFormData>({
    resolver: zodResolver(propertySchema),
    defaultValues: {
      status: 'available',
      property_type: 'apartment',
    },
  })

  useEffect(() => {
    if (property) {
      reset({
        title: property.title,
        description: property.description || '',
        address: property.address,
        city: property.city,
        country: property.country,
        property_type: property.property_type,
        bedrooms: property.bedrooms,
        bathrooms: property.bathrooms,
        area_sqft: property.area_sqft,
        rent_amount: property.rent_amount,
        status: property.status,
      })
    } else {
      reset({
        status: 'available',
        property_type: 'apartment',
        title: '',
        address: '',
        city: '',
        country: '',
        rent_amount: 0,
      })
    }
  }, [property, reset])

  const mutation = useMutation({
    mutationFn: (data: PropertyFormData) =>
      isEdit
        ? propertiesApi.update(property!.id, data)
        : propertiesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['properties'] })
      toast({
        title: isEdit ? 'Property updated' : 'Property created',
        description: isEdit
          ? 'Property has been updated successfully.'
          : 'New property has been added.',
      })
      onClose()
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: getErrorMessage(error),
        variant: 'destructive',
      })
    },
  })

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Property' : 'Add New Property'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Property Title *</Label>
            <Input
              id="title"
              placeholder="e.g. Modern 2BR Apartment in Downtown"
              {...register('title')}
              className={errors.title ? 'border-red-500' : ''}
            />
            {errors.title && <p className="text-sm text-red-600">{errors.title.message}</p>}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Describe the property..."
              rows={3}
              {...register('description')}
            />
          </div>

          {/* Address */}
          <div className="space-y-2">
            <Label htmlFor="address">Address *</Label>
            <Input
              id="address"
              placeholder="123 Main St"
              {...register('address')}
              className={errors.address ? 'border-red-500' : ''}
            />
            {errors.address && <p className="text-sm text-red-600">{errors.address.message}</p>}
          </div>

          {/* City + Country */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="city">City *</Label>
              <Input
                id="city"
                placeholder="New York"
                {...register('city')}
                className={errors.city ? 'border-red-500' : ''}
              />
              {errors.city && <p className="text-sm text-red-600">{errors.city.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="country">Country *</Label>
              <Input
                id="country"
                placeholder="United States"
                {...register('country')}
                className={errors.country ? 'border-red-500' : ''}
              />
              {errors.country && <p className="text-sm text-red-600">{errors.country.message}</p>}
            </div>
          </div>

          {/* Type + Status */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Property Type *</Label>
              <Select
                value={watch('property_type')}
                onValueChange={(v) => setValue('property_type', v as PropertyFormData['property_type'])}
              >
                <SelectTrigger className={errors.property_type ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {['apartment', 'house', 'office', 'commercial', 'warehouse'].map((t) => (
                    <SelectItem key={t} value={t} className="capitalize">
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={watch('status')}
                onValueChange={(v) => setValue('status', v as PropertyFormData['status'])}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {[
                    { value: 'available', label: 'Available' },
                    { value: 'occupied', label: 'Occupied' },
                    { value: 'maintenance', label: 'Maintenance' },
                    { value: 'inactive', label: 'Inactive' },
                  ].map((s) => (
                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Bedrooms + Bathrooms + Area */}
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="bedrooms">Bedrooms</Label>
              <Input
                id="bedrooms"
                type="number"
                min="0"
                placeholder="0"
                {...register('bedrooms')}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bathrooms">Bathrooms</Label>
              <Input
                id="bathrooms"
                type="number"
                min="0"
                step="0.5"
                placeholder="0"
                {...register('bathrooms')}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="area_sqft">Area (sqft)</Label>
              <Input
                id="area_sqft"
                type="number"
                min="0"
                placeholder="0"
                {...register('area_sqft')}
              />
            </div>
          </div>

          {/* Rent */}
          <div className="space-y-2">
            <Label htmlFor="rent_amount">Monthly Rent (USD) *</Label>
            <Input
              id="rent_amount"
              type="number"
              min="0"
              step="0.01"
              placeholder="1500"
              {...register('rent_amount')}
              className={errors.rent_amount ? 'border-red-500' : ''}
            />
            {errors.rent_amount && <p className="text-sm text-red-600">{errors.rent_amount.message}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? 'Update Property' : 'Create Property'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
