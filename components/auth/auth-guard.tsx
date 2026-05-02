'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useSession } from '@/contexts/SessionContext'

interface AuthGuardProps {
  children: React.ReactNode
  requiredRole?: string[]
}

function PageSkeleton() {
  return (
    <div className="p-6 lg:p-8 space-y-6 animate-pulse">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-7 w-48 bg-gray-200 dark:bg-gray-700 rounded-lg" />
          <div className="h-4 w-32 bg-gray-100 dark:bg-gray-800 rounded" />
        </div>
        <div className="h-10 w-28 bg-gray-200 dark:bg-gray-700 rounded-lg" />
      </div>
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-gray-200 dark:bg-gray-700" />
              <div className="space-y-2">
                <div className="h-3 w-16 bg-gray-100 dark:bg-gray-800 rounded" />
                <div className="h-6 w-12 bg-gray-200 dark:bg-gray-700 rounded" />
              </div>
            </div>
          </div>
        ))}
      </div>
      {/* Table */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-gray-800">
          <div className="h-9 w-64 bg-gray-200 dark:bg-gray-700 rounded-lg" />
        </div>
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-6 py-4">
              <div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded" />
              <div className="h-4 flex-1 bg-gray-100 dark:bg-gray-800 rounded" />
              <div className="h-4 w-20 bg-gray-100 dark:bg-gray-800 rounded" />
              <div className="h-6 w-16 bg-gray-200 dark:bg-gray-700 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function AuthGuard({ children, requiredRole }: AuthGuardProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { usuario, isLoading } = useSession()

  useEffect(() => {
    if (isLoading) return

    // Rutas públicas sin autenticación
    if (pathname === '/login' || pathname === '/onboarding') return

    if (!usuario) {
      router.push('/login')
      return
    }

    if (requiredRole && requiredRole.length > 0) {
      if (!requiredRole.includes(usuario.rol)) {
        if (usuario.rol === 'SUPER_ADMIN') {
          router.push('/super-admin')
        } else {
          router.push('/')
        }
      }
    }
  }, [isLoading, usuario, pathname, router, requiredRole])

  if (isLoading) {
    return <PageSkeleton />
  }

  if (!usuario && pathname !== '/login' && pathname !== '/onboarding') {
    return null
  }

  return <>{children}</>
}
