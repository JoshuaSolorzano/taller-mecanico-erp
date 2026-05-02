'use client'

import { usePathname } from 'next/navigation'

const AUTH_ROUTES = ['/login', '/onboarding', '/forgot-password', '/reset-password']

export function MainWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isAuthRoute = AUTH_ROUTES.some(route => pathname.startsWith(route))

  return (
    <main className={`min-h-screen transition-all duration-300 ${isAuthRoute ? '' : 'lg:ml-64'}`}>
      {children}
    </main>
  )
}
