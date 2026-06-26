export type UserRole = 'super_admin' | 'company_admin' | 'property_manager' | 'accountant' | 'tenant'
export type PropertyType = 'apartment' | 'house' | 'office' | 'commercial' | 'warehouse'
export type PropertyStatus = 'available' | 'occupied' | 'maintenance' | 'inactive'
export type LeaseStatus = 'active' | 'expired' | 'terminated' | 'pending'
export type PaymentMethod = 'cash' | 'bank_transfer' | 'card' | 'cheque'
export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded'
export type MaintenancePriority = 'low' | 'medium' | 'high' | 'emergency'
export type MaintenanceStatus = 'open' | 'assigned' | 'in_progress' | 'completed' | 'cancelled'

export interface Company {
  id: string
  name: string
  email: string
  phone?: string
  subscription_plan: string
  is_active: boolean
  created_at: string
}

export interface User {
  id: string
  company_id?: string
  name: string
  email: string
  role: UserRole
  is_active: boolean
  is_email_verified: boolean
  created_at: string
}

export interface Property {
  id: string
  company_id: string
  title: string
  description?: string
  address: string
  city: string
  country: string
  property_type: PropertyType
  bedrooms?: number
  bathrooms?: number
  area_sqft?: number
  rent_amount: number
  status: PropertyStatus
  images: PropertyImage[]
  created_at: string
}

export interface PropertyImage {
  id: string
  property_id: string
  file_path: string
  is_primary: boolean
  created_at: string
}

export interface Tenant {
  id: string
  company_id: string
  name: string
  email: string
  phone?: string
  national_id?: string
  occupation?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  created_at: string
}

export interface Lease {
  id: string
  property_id: string
  tenant_id: string
  start_date: string
  end_date: string
  monthly_rent: number
  security_deposit: number
  status: LeaseStatus
  notes?: string
  property?: Property
  tenant?: Tenant
  created_at: string
}

export interface Payment {
  id: string
  lease_id: string
  amount: number
  payment_method: PaymentMethod
  status: PaymentStatus
  payment_date: string
  notes?: string
  receipt_number?: string
  lease?: Lease
  created_at: string
}

export interface MaintenanceRequest {
  id: string
  property_id: string
  tenant_id?: string
  title: string
  description: string
  priority: MaintenancePriority
  status: MaintenanceStatus
  assigned_to?: string
  resolved_at?: string
  notes?: string
  property?: Property
  tenant?: Tenant
  created_at: string
}

export interface Notification {
  id: string
  user_id: string
  title: string
  message: string
  type: string
  is_read: boolean
  created_at: string
}

export interface DashboardStats {
  total_properties: number
  occupied_properties: number
  vacant_properties: number
  maintenance_properties: number
  total_tenants: number
  active_leases: number
  monthly_revenue: number
  pending_maintenance: number
  expiring_leases_count: number
}

export interface RevenueData {
  year: number
  month: number
  revenue: number
}

export interface OccupancyData {
  year: number
  month: number
  occupied: number
  total: number
  occupancy_rate: number
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  skip: number
  limit: number
}

export interface AuthTokens {
  access_token: string
  refresh_token: string
  token_type: string
  user: User
}

export interface RegisterData {
  company_name: string
  company_email: string
  admin_name: string
  admin_email: string
  admin_password: string
}
