import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/hooks/useAuth'

const registerSchema = z.object({
  company_name: z.string().min(2, 'Company name must be at least 2 characters'),
  company_email: z.string().email('Please enter a valid company email'),
  admin_name: z.string().min(2, 'Name must be at least 2 characters'),
  admin_email: z.string().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirm_password: z.string(),
}).refine((data) => data.password === data.confirm_password, {
  message: 'Passwords do not match',
  path: ['confirm_password'],
})

type RegisterFormData = z.infer<typeof registerSchema>

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false)
  const { register: registerUser, isRegistering } = useAuth()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  })

  const onSubmit = (data: RegisterFormData) => {
    registerUser({
      company_name: data.company_name,
      company_email: data.company_email,
      admin_name: data.admin_name,
      admin_email: data.admin_email,
      admin_password: data.password,
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Create your account
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Get started with PropertyPro today
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="border-b pb-4 space-y-4">
          <p className="text-sm font-medium text-slate-700">Company Information</p>

          <div className="space-y-2">
            <Label htmlFor="company_name">Company Name</Label>
            <Input
              id="company_name"
              placeholder="Acme Properties LLC"
              {...register('company_name')}
              className={errors.company_name ? 'border-red-500' : ''}
            />
            {errors.company_name && (
              <p className="text-sm text-red-600">{errors.company_name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="company_email">Company Email</Label>
            <Input
              id="company_email"
              type="email"
              placeholder="info@company.com"
              {...register('company_email')}
              className={errors.company_email ? 'border-red-500' : ''}
            />
            {errors.company_email && (
              <p className="text-sm text-red-600">{errors.company_email.message}</p>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <p className="text-sm font-medium text-slate-700">Admin Account</p>

          <div className="space-y-2">
            <Label htmlFor="admin_name">Your Name</Label>
            <Input
              id="admin_name"
              placeholder="John Smith"
              {...register('admin_name')}
              className={errors.admin_name ? 'border-red-500' : ''}
            />
            {errors.admin_name && (
              <p className="text-sm text-red-600">{errors.admin_name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="admin_email">Your Email</Label>
            <Input
              id="admin_email"
              type="email"
              placeholder="you@example.com"
              {...register('admin_email')}
              className={errors.admin_email ? 'border-red-500' : ''}
            />
            {errors.admin_email && (
              <p className="text-sm text-red-600">{errors.admin_email.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Min. 8 characters"
                {...register('password')}
                className={errors.password ? 'border-red-500 pr-10' : 'pr-10'}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-sm text-red-600">{errors.password.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm_password">Confirm Password</Label>
            <Input
              id="confirm_password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Repeat password"
              {...register('confirm_password')}
              className={errors.confirm_password ? 'border-red-500' : ''}
            />
            {errors.confirm_password && (
              <p className="text-sm text-red-600">{errors.confirm_password.message}</p>
            )}
          </div>
        </div>

        <Button type="submit" className="w-full" disabled={isRegistering}>
          {isRegistering ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Creating account...
            </>
          ) : (
            'Create account'
          )}
        </Button>
      </form>

      <div className="text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-blue-600 hover:text-blue-500">
          Sign in
        </Link>
      </div>
    </div>
  )
}
