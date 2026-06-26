import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { authApi } from '@/api/auth'
import { authStore } from '@/store/authStore'
import { toast } from '@/hooks/useToast'
import type { User, UserRole, RegisterData } from '@/types'
import { getErrorMessage } from '@/utils/helpers'

export function useAuth() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const user: User | null = authStore.getUser()
  const isAuthenticated = authStore.isAuthenticated()

  const loginMutation = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      authApi.login(email, password),
    onSuccess: (response) => {
      authStore.setAuth(response.data)
      queryClient.clear()
      toast({ title: 'Welcome back!', description: `Hello, ${response.data.user.name}`, variant: 'default' })
      navigate('/dashboard')
    },
    onError: (error) => {
      toast({
        title: 'Login failed',
        description: getErrorMessage(error),
        variant: 'destructive',
      })
    },
  })

  const registerMutation = useMutation({
    mutationFn: (data: RegisterData) => authApi.register(data),
    onSuccess: () => {
      toast({
        title: 'Registration successful!',
        description: 'Your account has been created. Please log in.',
      })
      navigate('/login')
    },
    onError: (error) => {
      toast({
        title: 'Registration failed',
        description: getErrorMessage(error),
        variant: 'destructive',
      })
    },
  })

  const logoutMutation = useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => {
      authStore.clearAuth()
      queryClient.clear()
      navigate('/login')
    },
  })

  const hasRole = (role: UserRole): boolean => {
    return user?.role === role
  }

  const hasAnyRole = (...roles: UserRole[]): boolean => {
    return roles.includes(user?.role as UserRole)
  }

  const isAdmin = hasAnyRole('super_admin', 'company_admin')
  const isManager = hasAnyRole('super_admin', 'company_admin', 'property_manager')
  const isAccountant = hasAnyRole('super_admin', 'company_admin', 'accountant')
  const isTenant = hasRole('tenant')

  return {
    user,
    isAuthenticated,
    login: loginMutation.mutate,
    logout: logoutMutation.mutate,
    register: registerMutation.mutate,
    isLoggingIn: loginMutation.isPending,
    isRegistering: registerMutation.isPending,
    isLoggingOut: logoutMutation.isPending,
    hasRole,
    hasAnyRole,
    isAdmin,
    isManager,
    isAccountant,
    isTenant,
  }
}
