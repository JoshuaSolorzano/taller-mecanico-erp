'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Package,
  FileText,
  Users,
  Car,
  Menu,
  X,
  ShoppingCart,
  Truck,
  ShoppingBag,
  History,
  Building2,
  BarChart3,
  Shield,
  Crown,
  LogOut,
  Settings,
  ClipboardList,
  Monitor,
  Boxes,
  HeartHandshake,
  Wrench,
  Zap,
  Receipt,
  DollarSign,
  Sun,
  Moon,
  Search,
  Bell,
  Calendar,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useState, useEffect } from 'react'
import { BranchSelector } from './branch-selector'
import { useSession } from '@/contexts/SessionContext'
import { useDarkMode } from '@/hooks/useDarkMode'

// Roles operativos básicos
type RolNav = 'SUPER_ADMIN' | 'ADMINISTRADOR' | 'GERENTE' | 'VENDEDOR' | 'MECANICO' | 'ALMACENERO' | 'CAJERO'

interface NavItem {
  name: string
  href: string
  icon: React.ElementType
  roles?: RolNav[] // si no se define, visible para todos los roles normales
}

// Dashboard siempre visible
// roles: undefined = visible para TODOS los roles de empresa
const regularNavigation: NavItem[] = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Agenda', href: '/citas', icon: Calendar, roles: ['ADMINISTRADOR', 'GERENTE', 'MECANICO', 'VENDEDOR'] },
  { name: 'POS', href: '/pos', icon: Monitor, roles: ['ADMINISTRADOR', 'GERENTE', 'VENDEDOR', 'CAJERO'] },
  { name: 'Reportes', href: '/reportes', icon: BarChart3, roles: ['ADMINISTRADOR', 'GERENTE'] },
  { name: 'Caja', href: '/caja', icon: DollarSign, roles: ['ADMINISTRADOR', 'GERENTE', 'CAJERO'] },
  { name: 'Ventas', href: '/ventas', icon: ShoppingCart, roles: ['ADMINISTRADOR', 'GERENTE', 'VENDEDOR', 'CAJERO'] },
  { name: 'Facturas', href: '/facturas', icon: Receipt, roles: ['ADMINISTRADOR', 'GERENTE', 'CAJERO'] },
  { name: 'Autopartes', href: '/autopartes', icon: Package, roles: ['ADMINISTRADOR', 'GERENTE', 'ALMACENERO', 'MECANICO'] },
  { name: 'Órdenes', href: '/ordenes', icon: FileText, roles: ['ADMINISTRADOR', 'GERENTE', 'MECANICO', 'VENDEDOR'] },
  { name: 'Clientes', href: '/clientes', icon: Users, roles: ['ADMINISTRADOR', 'GERENTE', 'VENDEDOR', 'CAJERO', 'MECANICO'] },
  { name: 'CRM', href: '/crm', icon: HeartHandshake, roles: ['ADMINISTRADOR', 'GERENTE', 'VENDEDOR'] },
  { name: 'Vehículos', href: '/vehiculos', icon: Car, roles: ['ADMINISTRADOR', 'GERENTE', 'MECANICO', 'VENDEDOR'] },
  { name: 'Mecánicos', href: '/mecanicos', icon: Wrench, roles: ['ADMINISTRADOR', 'GERENTE'] },
  { name: 'Servicios', href: '/servicios', icon: Zap, roles: ['ADMINISTRADOR', 'GERENTE', 'MECANICO', 'VENDEDOR', 'CAJERO'] },
  { name: 'Proveedores', href: '/proveedores', icon: Truck, roles: ['ADMINISTRADOR', 'GERENTE', 'ALMACENERO'] },
  { name: 'Órdenes de Compra', href: '/ordenes-compra', icon: ShoppingBag, roles: ['ADMINISTRADOR', 'GERENTE', 'ALMACENERO'] },
  { name: 'Inventario', href: '/inventario', icon: Boxes, roles: ['ADMINISTRADOR', 'GERENTE', 'ALMACENERO'] },
  { name: 'Movimientos', href: '/movimientos', icon: History, roles: ['ADMINISTRADOR', 'GERENTE', 'ALMACENERO'] },
  { name: 'Sucursales', href: '/sucursales', icon: Building2, roles: ['ADMINISTRADOR', 'GERENTE'] },
  { name: 'Usuarios', href: '/usuarios', icon: Shield, roles: ['ADMINISTRADOR', 'GERENTE'] },
]

const adminExtras: NavItem[] = [
  { name: 'Auditoría', href: '/auditoria', icon: ClipboardList },
  { name: 'Configuración', href: '/configuracion', icon: Settings },
]

const superAdminNavigation: NavItem[] = [
  { name: 'Panel Super Admin', href: '/super-admin', icon: Crown },
  { name: 'Empresas', href: '/empresas', icon: Building2 },
  { name: 'Usuarios Globales', href: '/usuarios', icon: Users },
]

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const { usuario, refetch } = useSession()
  const { isDark, toggle: toggleDark } = useDarkMode()
  const [stockBajoCount, setStockBajoCount] = useState(0)
  const [notifCount, setNotifCount] = useState(0)

  useEffect(() => {
    const fetchStockBajo = async () => {
      try {
        const res = await fetch('/api/autopartes/stock-bajo', { credentials: 'include' })
        if (res.ok) {
          const data = await res.json()
          setStockBajoCount(data.count || 0)
        }
      } catch { /* silencioso */ }
    }
    fetchStockBajo()
    const interval = setInterval(fetchStockBajo, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const fetchNotif = async () => {
      try {
        const res = await fetch('/api/notificaciones?noLeidas=true&limit=1', { credentials: 'include' })
        if (res.ok) {
          const data = await res.json()
          setNotifCount(data.totalNoLeidas || 0)
        }
      } catch { /* silencioso */ }
    }
    if (usuario) {
      fetchNotif()
      const interval = setInterval(fetchNotif, 2 * 60 * 1000) // cada 2 min
      return () => clearInterval(interval)
    }
  }, [usuario])

  const isSuperAdmin = usuario?.rol === 'SUPER_ADMIN'
  const isAdmin = usuario?.rol === 'ADMINISTRADOR' || usuario?.rol === 'GERENTE'
  const userRol = usuario?.rol as RolNav | undefined

  // Filtrar ítems del menú según el rol del usuario
  const filteredNavigation = regularNavigation.filter(item => {
    if (!item.roles) return true // visible para todos
    if (!userRol) return false
    return item.roles.includes(userRol)
  })

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
    localStorage.removeItem('usuario')
    refetch()
    router.push('/login')
    router.refresh()
  }

  // Abrir command palette desde el sidebar
  const openSearch = () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))
  }

  const navigation = isSuperAdmin ? superAdminNavigation : filteredNavigation

  // No mostrar sidebar en rutas de autenticación
  const authRoutes = ['/login', '/onboarding', '/forgot-password', '/reset-password']
  if (authRoutes.some(route => pathname.startsWith(route))) {
    return null
  }

  return (
    <>
      {/* Mobile menu button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-50 p-2.5 rounded-lg bg-primary text-white shadow-xl lg:hidden hover:bg-primary-hover transition-colors"
        aria-label="Toggle menu"
      >
        {isOpen ? (
          <X className="h-6 w-6" />
        ) : (
          <Menu className="h-6 w-6" />
        )}
      </button>

      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-0 left-0 z-40 h-screen w-64 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 transition-transform duration-300",
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center border-b border-gray-200 dark:border-gray-800 px-4 gap-2">
            <div className={cn(
              "h-9 w-9 rounded-full flex items-center justify-center shrink-0",
              isSuperAdmin
                ? "bg-gradient-to-br from-yellow-400 to-yellow-600"
                : "bg-primary"
            )}>
              {isSuperAdmin ? (
                <Crown className="h-5 w-5 text-white" />
              ) : (
                <Package className="h-5 w-5 text-white" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-sm font-bold text-gray-900 dark:text-white truncate">
                {isSuperAdmin ? 'Super Admin' : 'Taller Mecánico'}
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                {isSuperAdmin ? 'Gestión Global' : 'Sistema de gestión'}
              </p>
            </div>
            {/* Dark mode toggle */}
            <button
              onClick={toggleDark}
              className="shrink-0 p-1.5 rounded-md text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>

          {/* Search button */}
          <div className="px-3 py-2 border-b border-gray-200 dark:border-gray-800">
            <button
              onClick={openSearch}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <Search className="h-4 w-4" />
              <span className="flex-1 text-left">Buscar...</span>
              <kbd className="text-xs px-1.5 py-0.5 rounded border border-gray-300 dark:border-gray-600 font-mono hidden sm:inline-flex">
                Ctrl K
              </kbd>
            </button>
          </div>

          {/* Branch Selector - only for non-super admins */}
          {!isSuperAdmin && (
            <div className="px-3 py-3 border-b border-gray-200 dark:border-gray-800">
              <BranchSelector />
            </div>
          )}

          {/* Navigation */}
          <nav className="flex-1 space-y-0.5 px-3 py-3 overflow-y-auto">
            {navigation.map((item) => {
              const isActive = pathname === item.href
              const Icon = item.icon
              const showBadge = item.href === '/autopartes' && stockBajoCount > 0

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary text-white"
                      : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span className="flex-1">{item.name}</span>
                  {showBadge && (
                    <span className={cn(
                      "text-xs font-bold min-w-[18px] h-[18px] flex items-center justify-center rounded-full px-1",
                      isActive ? "bg-white/30 text-white" : "bg-red-500 text-white"
                    )}>
                      {stockBajoCount > 99 ? '99+' : stockBajoCount}
                    </span>
                  )}
                </Link>
              )
            })}

            {/* Admin extras */}
            {isAdmin && !isSuperAdmin && (
              <>
                <div className="pt-3 pb-1 px-3">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Administración</p>
                </div>
                {adminExtras.map((item) => {
                  const isActive = pathname === item.href
                  const Icon = item.icon
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setIsOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-primary text-white"
                          : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {item.name}
                    </Link>
                  )
                })}
              </>
            )}
          </nav>

          {/* Footer */}
          <div className="border-t border-gray-200 dark:border-gray-800 p-3">
            <div className="space-y-1">
              {/* Notificaciones */}
              <Link
                href="/notificaciones"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800 rounded-lg transition-colors"
              >
                <div className="relative">
                  <Bell className="h-4 w-4" />
                  {notifCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] font-bold min-w-[16px] h-[16px] flex items-center justify-center rounded-full px-0.5">
                      {notifCount > 99 ? '99+' : notifCount}
                    </span>
                  )}
                </div>
                <span className="flex-1">Notificaciones</span>
              </Link>

              {/* Usuario */}
              <div className="flex items-center gap-3 px-3 py-2">
                <div className="h-8 w-8 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center shrink-0">
                  <span className="text-sm font-semibold text-primary">
                    {usuario?.nombre?.[0]}{usuario?.apellido?.[0]}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    {usuario?.nombre} {usuario?.apellido}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {usuario?.rol?.toLowerCase().replace('_', ' ')}
                  </p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 rounded-lg transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
