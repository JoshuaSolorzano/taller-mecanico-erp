'use client'

import { useEffect, useState } from 'react'
import { Bell, CheckCheck, Trash2, Package, FileText, ShoppingCart, AlertTriangle, Info, RefreshCw } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'

interface Notificacion {
  id: string
  tipo: string
  titulo: string
  mensaje: string
  leida: boolean
  url?: string
  entidad?: string
  createdAt: string
}

const TIPO_CONFIG: Record<string, { icon: React.ElementType; color: string; label: string }> = {
  STOCK_BAJO: { icon: Package, color: 'text-orange-500', label: 'Stock Bajo' },
  ORDEN_NUEVA: { icon: FileText, color: 'text-blue-500', label: 'Orden Nueva' },
  ORDEN_COMPLETADA: { icon: FileText, color: 'text-green-500', label: 'Orden Completada' },
  ORDEN_VENCIDA: { icon: AlertTriangle, color: 'text-red-500', label: 'Orden Vencida' },
  VENTA_NUEVA: { icon: ShoppingCart, color: 'text-purple-500', label: 'Venta Nueva' },
  FACTURA_VENCIDA: { icon: AlertTriangle, color: 'text-red-600', label: 'Factura Vencida' },
  SISTEMA: { icon: Info, color: 'text-gray-500', label: 'Sistema' },
  CUENTA_POR_COBRAR: { icon: AlertTriangle, color: 'text-yellow-600', label: 'Por Cobrar' },
}

function tiempoRelativo(fecha: string): string {
  const diff = Date.now() - new Date(fecha).getTime()
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'Ahora mismo'
  if (min < 60) return `Hace ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `Hace ${h} h`
  const d = Math.floor(h / 24)
  return `Hace ${d} día${d > 1 ? 's' : ''}`
}

export default function NotificacionesPage() {
  const toast = useToast()
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([])
  const [loading, setLoading] = useState(true)
  const [totalNoLeidas, setTotalNoLeidas] = useState(0)

  const fetchNotificaciones = async () => {
    try {
      const res = await fetch('/api/notificaciones?limit=50', { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setNotificaciones(data.notificaciones || [])
        setTotalNoLeidas(data.totalNoLeidas || 0)
      }
    } catch {
      toast.error('Error al cargar notificaciones')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchNotificaciones()
  }, [])

  const marcarLeida = async (id: string) => {
    try {
      await fetch(`/api/notificaciones/${id}`, { method: 'PATCH', credentials: 'include' })
      setNotificaciones(prev => prev.map(n => n.id === id ? { ...n, leida: true } : n))
      setTotalNoLeidas(prev => Math.max(0, prev - 1))
    } catch {
      toast.error('Error al marcar como leída')
    }
  }

  const marcarTodasLeidas = async () => {
    try {
      await fetch('/api/notificaciones', { method: 'PATCH', credentials: 'include' })
      setNotificaciones(prev => prev.map(n => ({ ...n, leida: true })))
      setTotalNoLeidas(0)
      toast.success('Todas las notificaciones marcadas como leídas')
    } catch {
      toast.error('Error al actualizar notificaciones')
    }
  }

  const eliminar = async (id: string) => {
    try {
      await fetch(`/api/notificaciones/${id}`, { method: 'DELETE', credentials: 'include' })
      const eliminada = notificaciones.find(n => n.id === id)
      setNotificaciones(prev => prev.filter(n => n.id !== id))
      if (eliminada && !eliminada.leida) setTotalNoLeidas(prev => Math.max(0, prev - 1))
    } catch {
      toast.error('Error al eliminar notificación')
    }
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center relative">
            <Bell className="h-5 w-5 text-primary" />
            {totalNoLeidas > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold min-w-[16px] h-[16px] flex items-center justify-center rounded-full px-0.5">
                {totalNoLeidas}
              </span>
            )}
          </div>
          <div>
            <h1 className="text-2xl font-bold">Notificaciones</h1>
            <p className="text-sm text-muted-foreground">
              {totalNoLeidas > 0 ? `${totalNoLeidas} sin leer` : 'Todo leído'}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchNotificaciones}>
            <RefreshCw className="h-4 w-4 mr-1" />
            Actualizar
          </Button>
          {totalNoLeidas > 0 && (
            <Button variant="outline" size="sm" onClick={marcarTodasLeidas}>
              <CheckCheck className="h-4 w-4 mr-1" />
              Marcar todas leídas
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      ) : notificaciones.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-40" />
            <p className="text-muted-foreground font-medium">No hay notificaciones</p>
            <p className="text-sm text-muted-foreground mt-1">Estás al día con todo</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {notificaciones.map(notif => {
            const config = TIPO_CONFIG[notif.tipo] || TIPO_CONFIG.SISTEMA
            const Icon = config.icon

            return (
              <Card
                key={notif.id}
                className={cn(
                  'transition-colors',
                  !notif.leida && 'border-primary/40 bg-primary/5 dark:bg-primary/10'
                )}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className={cn('mt-0.5 shrink-0', config.color)}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className={cn('text-sm font-semibold', !notif.leida && 'text-primary')}>
                              {notif.titulo}
                            </p>
                            {!notif.leida && (
                              <span className="inline-block w-2 h-2 rounded-full bg-primary shrink-0" />
                            )}
                            <Badge variant="outline" className="text-xs">
                              {config.label}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mt-0.5">{notif.mensaje}</p>
                          <p className="text-xs text-muted-foreground mt-1">{tiempoRelativo(notif.createdAt)}</p>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          {!notif.leida && (
                            <button
                              onClick={() => marcarLeida(notif.id)}
                              className="p-1.5 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                              title="Marcar como leída"
                            >
                              <CheckCheck className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            onClick={() => eliminar(notif.id)}
                            className="p-1.5 rounded-md text-muted-foreground hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                            title="Eliminar"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      {notif.url && (
                        <a
                          href={notif.url}
                          className="text-xs text-primary hover:underline mt-1 inline-block"
                          onClick={() => marcarLeida(notif.id)}
                        >
                          Ver detalle →
                        </a>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
