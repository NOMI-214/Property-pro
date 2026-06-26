import { Outlet } from 'react-router-dom'
import { Building2 } from 'lucide-react'

export default function AuthLayout() {
  return (
    <div className="min-h-screen flex">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex-col justify-between p-12 relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-0 left-0 w-96 h-96 bg-blue-500 rounded-full blur-3xl transform -translate-x-1/2 -translate-y-1/2" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-500 rounded-full blur-3xl transform translate-x-1/2 translate-y-1/2" />
        </div>

        {/* Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600">
            <Building2 className="h-6 w-6 text-white" />
          </div>
          <span className="text-2xl font-bold text-white">PropertyPro</span>
        </div>

        {/* Main content */}
        <div className="relative z-10">
          <h1 className="text-4xl font-bold text-white mb-6 leading-tight">
            Manage your properties<br />
            <span className="text-blue-400">smarter & faster</span>
          </h1>
          <p className="text-slate-400 text-lg leading-relaxed mb-10">
            Everything you need to manage properties, tenants, leases, and payments — all in one powerful platform.
          </p>

          {/* Feature list */}
          <div className="space-y-4">
            {[
              { icon: '🏠', text: 'Manage unlimited properties' },
              { icon: '👥', text: 'Track tenants and leases' },
              { icon: '💳', text: 'Process payments seamlessly' },
              { icon: '🔧', text: 'Handle maintenance requests' },
              { icon: '📊', text: 'Real-time analytics & reports' },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-3">
                <span className="text-xl">{item.icon}</span>
                <span className="text-slate-300">{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10">
          <p className="text-slate-500 text-sm">
            © {new Date().getFullYear()} PropertyPro. All rights reserved.
          </p>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex flex-1 flex-col justify-center px-6 py-12 lg:px-8 bg-white overflow-y-auto">
        {/* Mobile logo */}
        <div className="flex items-center justify-center gap-3 mb-8 lg:hidden">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600">
            <Building2 className="h-6 w-6 text-white" />
          </div>
          <span className="text-2xl font-bold text-slate-900">PropertyPro</span>
        </div>

        <div className="mx-auto w-full max-w-sm">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
