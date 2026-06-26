import { createBrowserRouter, Navigate } from 'react-router-dom'
import AuthLayout from '@/layouts/AuthLayout'
import DashboardLayout from '@/layouts/DashboardLayout'
import LoginPage from '@/features/auth/LoginPage'
import RegisterPage from '@/features/auth/RegisterPage'
import ForgotPasswordPage from '@/features/auth/ForgotPasswordPage'
import ResetPasswordPage from '@/features/auth/ResetPasswordPage'
import DashboardPage from '@/features/dashboard/DashboardPage'
import PropertiesPage from '@/features/properties/PropertiesPage'
import PropertyDetailPage from '@/features/properties/PropertyDetailPage'
import TenantsPage from '@/features/tenants/TenantsPage'
import TenantDetailPage from '@/features/tenants/TenantDetailPage'
import LeasesPage from '@/features/leases/LeasesPage'
import LeaseDetailPage from '@/features/leases/LeaseDetailPage'
import PaymentsPage from '@/features/payments/PaymentsPage'
import PaymentDetailPage from '@/features/payments/PaymentDetailPage'
import MaintenancePage from '@/features/maintenance/MaintenancePage'
import MaintenanceDetailPage from '@/features/maintenance/MaintenanceDetailPage'
import NotificationsPage from '@/features/notifications/NotificationsPage'
import ReportsPage from '@/features/reports/ReportsPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/dashboard" replace />,
  },
  {
    path: '/',
    element: <AuthLayout />,
    children: [
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
      { path: 'reset-password', element: <ResetPasswordPage /> },
    ],
  },
  {
    path: '/dashboard',
    element: <DashboardLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'properties', element: <PropertiesPage /> },
      { path: 'properties/:id', element: <PropertyDetailPage /> },
      { path: 'tenants', element: <TenantsPage /> },
      { path: 'tenants/:id', element: <TenantDetailPage /> },
      { path: 'leases', element: <LeasesPage /> },
      { path: 'leases/:id', element: <LeaseDetailPage /> },
      { path: 'payments', element: <PaymentsPage /> },
      { path: 'payments/:id', element: <PaymentDetailPage /> },
      { path: 'maintenance', element: <MaintenancePage /> },
      { path: 'maintenance/:id', element: <MaintenanceDetailPage /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'reports', element: <ReportsPage /> },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/dashboard" replace />,
  },
])
