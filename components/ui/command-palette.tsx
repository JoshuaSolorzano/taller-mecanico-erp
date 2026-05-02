'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Search, LayoutDashboard, Package, FileText, Users, Car,
  ShoppingCart, Truck, ShoppingBag, History, Building2,
  BarChart3, Shield, ClipboardList, Settings, Monitor,
  Boxes, HeartHandshake, X, ArrowRight, Receipt, Wrench, Zap,
} from 'lucide-react'
import { cn } from '@/lib/utils'

// ─── Rutas navegables ─────────────────────────────────────────────────────────

const RUTAS = [
  { label: 'Dashboard', href: '/', icon: LayoutDashboard, keywords: 'inicio home' },
  { label: 'POS — Punto de Venta', href: '/pos', icon: Monitor, keywords: 'caja cobrar venta rápida' },
  { label: 'Reportes', href: '/reportes', icon: BarChart3, keywords: 'informes estadísticas análisis' },
  { label: 'Ventas', href: '/ventas', icon: ShoppingCart, keywords: 'cobros punto de venta' },
  { label: 'Facturas', href: '/facturas', icon: Receipt, keywords: 'facturación emitir cobrar pago' },
  { label: 'Autopartes', href: '/autopartes', icon: Package, keywords: 'repuestos stock inventario productos' },
  { label: 'Inventario Avanzado', href: '/inventario', icon: Boxes, keywords: 'stock conteo transferencia alertas' },
  { label: 'Órdenes de Trabajo', href: '/ordenes', icon: FileText, keywords: 'trabajos servicios mecánico' },
  { label: 'Clientes', href: '/clientes', icon: Users, keywords: 'personas contactos' },
  { label: 'CRM', href: '/crm', icon: HeartHandshake, keywords: 'fidelización retención perfil cliente' },
  { label: 'Vehículos', href: '/vehiculos', icon: Car, keywords: 'autos coches motos' },
  { label: 'Mecánicos', href: '/mecanicos', icon: Wrench, keywords: 'técnicos empleados taller' },
  { label: 'Servicios', href: '/servicios', icon: Zap, keywords: 'catálogo trabajos mantenimiento' },
  { label: 'Proveedores', href: '/proveedores', icon: Truck, keywords: 'distribuidores suministros' },
  { label: 'Órdenes de Compra', href: '/ordenes-compra', icon: ShoppingBag, keywords: 'compras pedidos' },
  { label: 'Movimientos', href: '/movimientos', icon: History, keywords: 'kardex historial inventario' },
  { label: 'Sucursales', href: '/sucursales', icon: Building2, keywords: 'locales tiendas' },
  { label: 'Usuarios', href: '/usuarios', icon: Shield, keywords: 'empleados acceso permisos' },
  { label: 'Auditoría', href: '/auditoria', icon: ClipboardList, keywords: 'logs historial actividad' },
  { label: 'Configuración', href: '/configuracion', icon: Settings, keywords: 'ajustes empresa' },
]

// ─── Component ────────────────────────────────────────────────────────────────

export function CommandPalette() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  // Abrir con Ctrl/Cmd + K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setOpen(prev => !prev)
      }
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  // Focus al abrir
  useEffect(() => {
    if (open) {
      setQuery('')
      setSelected(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  const resultados = query.trim()
    ? RUTAS.filter(r => {
        const q = query.toLowerCase()
        return (
          r.label.toLowerCase().includes(q) ||
          r.keywords.toLowerCase().includes(q)
        )
      })
    : RUTAS

  // Navegación con teclado
  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelected(s => Math.min(s + 1, resultados.length - 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelected(s => Math.max(s - 1, 0))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        if (resultados[selected]) {
          navigate(resultados[selected].href)
        }
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, resultados, selected])

  const navigate = useCallback((href: string) => {
    router.push(href)
    setOpen(false)
  }, [router])

  if (!open) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[200]"
        onClick={() => setOpen(false)}
      />

      {/* Panel */}
      <div className="fixed top-[15%] left-1/2 -translate-x-1/2 z-[201] w-full max-w-lg px-4">
        <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          {/* Input */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200 dark:border-gray-800">
            <Search className="h-5 w-5 text-gray-400 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              placeholder="Buscar página o acción..."
              value={query}
              onChange={e => { setQuery(e.target.value); setSelected(0) }}
              className="flex-1 bg-transparent text-gray-900 dark:text-white placeholder-gray-400 text-sm outline-none"
            />
            {query && (
              <button onClick={() => setQuery('')} className="text-gray-400 hover:text-gray-600">
                <X className="h-4 w-4" />
              </button>
            )}
            <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded border border-gray-200 dark:border-gray-700 text-xs text-gray-400 font-mono">
              Esc
            </kbd>
          </div>

          {/* Resultados */}
          <div className="max-h-80 overflow-y-auto py-1">
            {resultados.length === 0 ? (
              <p className="text-center text-sm text-gray-400 py-8">Sin resultados para "{query}"</p>
            ) : (
              resultados.map((r, i) => {
                const Icon = r.icon
                return (
                  <button
                    key={r.href}
                    onClick={() => navigate(r.href)}
                    onMouseEnter={() => setSelected(i)}
                    className={cn(
                      'w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors text-left',
                      selected === i
                        ? 'bg-primary/10 dark:bg-primary/20 text-primary'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0 opacity-70" />
                    <span className="flex-1">{r.label}</span>
                    {selected === i && <ArrowRight className="h-3.5 w-3.5 opacity-50" />}
                  </button>
                )
              })
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center gap-4 px-4 py-2 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-400">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-700 font-mono">↑↓</kbd>
              navegar
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-700 font-mono">↵</kbd>
              ir
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-700 font-mono">Ctrl K</kbd>
              abrir/cerrar
            </span>
          </div>
        </div>
      </div>
    </>
  )
}
