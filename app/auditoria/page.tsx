'use client'

import { useEffect, useState } from 'react'
import { ClipboardList, Search, Filter, ChevronLeft, ChevronRight, User, Clock } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { AuthGuard } from '@/components/auth/auth-guard'

interface LogAuditoria {
  id: string
  usuarioId: string
  usuarioNombre: string
  accion: string
  entidad: string
  entidadId: string | null
  descripcion: string | null
  ip: string | null
  createdAt: string
}

const COLORES_ACCION: Record<string, string> = {
  CREATE: 'bg-green-100 text-green-700',
  UPDATE: 'bg-blue-100 text-blue-700',
  DELETE: 'bg-red-100 text-red-700',
  LOGIN: 'bg-purple-100 text-purple-700',
  LOGOUT: 'bg-gray-100 text-gray-700',
}

export default function AuditoriaPage() {
  const [logs, setLogs] = useState<LogAuditoria[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const [filtros, setFiltros] = useState({
    entidad: '',
    accion: '',
    desde: '',
    hasta: '',
  })

  useEffect(() => {
    fetchLogs()
  }, [page, filtros])

  const fetchLogs = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('page', String(page))
      params.set('limit', '50')
      if (filtros.entidad) params.set('entidad', filtros.entidad)
      if (filtros.accion) params.set('accion', filtros.accion)
      if (filtros.desde) params.set('desde', filtros.desde)
      if (filtros.hasta) params.set('hasta', filtros.hasta)

      const res = await fetch(`/api/auditoria?${params}`, { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setLogs(data.logs)
        setTotal(data.total)
        setTotalPages(data.totalPages)
      }
    } catch (error) {
      console.error('Error al cargar logs:', error)
    } finally {
      setLoading(false)
    }
  }

  const limpiarFiltros = () => {
    setFiltros({ entidad: '', accion: '', desde: '', hasta: '' })
    setPage(1)
  }

  const formatFecha = (fecha: string) => {
    return new Date(fecha).toLocaleString('es-AR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    })
  }

  return (
    <AuthGuard requiredRole={['SUPER_ADMIN', 'ADMINISTRADOR', 'GERENTE']}>
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <ClipboardList className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Auditoría</h1>
            <p className="text-sm text-muted-foreground">Registro de todas las acciones del sistema</p>
          </div>
        </div>

        {/* Filtros */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Filter className="h-4 w-4" /> Filtros
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <Label className="text-xs">Entidad</Label>
                <select
                  className="w-full h-9 px-2 rounded-md border border-input bg-background text-sm mt-1"
                  value={filtros.entidad}
                  onChange={e => { setFiltros({...filtros, entidad: e.target.value}); setPage(1) }}
                >
                  <option value="">Todas</option>
                  <option value="Cliente">Clientes</option>
                  <option value="Orden">Órdenes</option>
                  <option value="Venta">Ventas</option>
                  <option value="AutoParte">Autopartes</option>
                  <option value="Proveedor">Proveedores</option>
                  <option value="Usuario">Usuarios</option>
                  <option value="Sistema">Sistema</option>
                </select>
              </div>
              <div>
                <Label className="text-xs">Acción</Label>
                <select
                  className="w-full h-9 px-2 rounded-md border border-input bg-background text-sm mt-1"
                  value={filtros.accion}
                  onChange={e => { setFiltros({...filtros, accion: e.target.value}); setPage(1) }}
                >
                  <option value="">Todas</option>
                  <option value="CREATE">Creación</option>
                  <option value="UPDATE">Modificación</option>
                  <option value="DELETE">Eliminación</option>
                  <option value="LOGIN">Inicio de sesión</option>
                  <option value="LOGOUT">Cierre de sesión</option>
                </select>
              </div>
              <div>
                <Label className="text-xs">Desde</Label>
                <Input type="date" className="h-9 mt-1" value={filtros.desde} onChange={e => { setFiltros({...filtros, desde: e.target.value}); setPage(1) }} />
              </div>
              <div>
                <Label className="text-xs">Hasta</Label>
                <Input type="date" className="h-9 mt-1" value={filtros.hasta} onChange={e => { setFiltros({...filtros, hasta: e.target.value}); setPage(1) }} />
              </div>
            </div>
            {(filtros.entidad || filtros.accion || filtros.desde || filtros.hasta) && (
              <button onClick={limpiarFiltros} className="mt-3 text-xs text-primary hover:underline">
                Limpiar filtros
              </button>
            )}
          </CardContent>
        </Card>

        {/* Estadísticas rápidas */}
        <div className="text-sm text-muted-foreground">
          {loading ? 'Cargando...' : `${total} registros encontrados`}
        </div>

        {/* Tabla */}
        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <p className="text-muted-foreground">Cargando logs...</p>
              </div>
            ) : logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 gap-2">
                <ClipboardList className="h-10 w-10 text-gray-300" />
                <p className="text-muted-foreground">No hay registros de auditoría</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50 dark:bg-gray-800">
                      <th className="text-left px-4 py-3 font-medium text-gray-500">Fecha</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-500">Usuario</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-500">Acción</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-500">Entidad</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-500">Descripción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((log, idx) => (
                      <tr key={log.id} className={`border-b border-gray-50 hover:bg-gray-50 dark:hover:bg-gray-800/50 ${idx % 2 === 0 ? '' : 'bg-gray-50/50'}`}>
                        <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatFecha(log.createdAt)}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <User className="h-3 w-3 text-gray-400" />
                            <span className="font-medium">{log.usuarioNombre}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${COLORES_ACCION[log.accion] || 'bg-gray-100 text-gray-600'}`}>
                            {log.accion}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-gray-700 dark:text-gray-300">{log.entidad}</span>
                          {log.entidadId && (
                            <span className="text-gray-400 text-xs ml-1">#{log.entidadId.slice(-8)}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-500 max-w-xs truncate">
                          {log.descripcion || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Paginación */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Página {page} de {totalPages}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </AuthGuard>
  )
}
