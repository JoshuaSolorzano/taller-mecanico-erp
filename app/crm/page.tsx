'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  Users, Search, Star, TrendingUp, Clock, ChevronRight,
  Phone, Mail, MapPin, Car, ShoppingCart, Wrench,
  X, RefreshCw, Award, AlertCircle, CheckCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { AuthGuard } from '@/components/auth/auth-guard'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Cliente {
  id: string
  nombre: string
  apellido?: string
  telefono?: string
  email?: string
  ciudad?: string
  esEmpresa: boolean
  activo: boolean
  createdAt: string
  _count?: { ordenes: number; ventas: number }
}

interface PerfilCRM {
  cliente: Cliente & {
    vehiculos: { id: string; marca: string; modelo: string; placa: string; anio?: number }[]
  }
  metricas: {
    gastoTotal: number
    totalVentas: number
    totalOrdenes: number
    cantidadVentas: number
    cantidadOrdenes: number
    segmento: string
    diasInactivo: number | null
    frecuenciaPromedioDias: number | null
    categoriasFavoritas: string[]
    primeraVenta: string | null
    ultimaActividad: string | null
  }
  ventas: any[]
  ordenes: any[]
}

const fmt = (n: number) =>
  n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const segmentoBadge = (segmento: string) => {
  switch (segmento) {
    case 'VIP': return <Badge variant="warning" className="gap-1"><Award className="h-3 w-3" />VIP</Badge>
    case 'Frecuente': return <Badge variant="success">Frecuente</Badge>
    case 'Regular': return <Badge variant="secondary">Regular</Badge>
    case 'Ocasional': return <Badge variant="outline">Ocasional</Badge>
    default: return <Badge variant="outline">Nuevo</Badge>
  }
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function CRMPage() {
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [loading, setLoading] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [filtroSegmento, setFiltroSegmento] = useState('todos')

  // Panel de perfil
  const [clienteSel, setClienteSel] = useState<string | null>(null)
  const [perfil, setPerfil] = useState<PerfilCRM | null>(null)
  const [loadingPerfil, setLoadingPerfil] = useState(false)
  const [vistaDetalle, setVistaDetalle] = useState<'resumen' | 'ventas' | 'ordenes' | 'vehiculos'>('resumen')

  useEffect(() => {
    fetchClientes()
  }, [])

  const fetchClientes = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/clientes?todos=true', { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setClientes(Array.isArray(data) ? data : (data?.data || data.clientes || []))
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const fetchPerfil = useCallback(async (id: string) => {
    setLoadingPerfil(true)
    setPerfil(null)
    try {
      const res = await fetch(`/api/crm/perfil/${id}`, { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setPerfil(data)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingPerfil(false)
    }
  }, [])

  const seleccionarCliente = (id: string) => {
    setClienteSel(id)
    setVistaDetalle('resumen')
    fetchPerfil(id)
  }

  // Segmentos calculados localmente (aproximado por _count)
  const getSegmentoLocal = (c: Cliente) => {
    const total = (c._count?.ordenes || 0) + (c._count?.ventas || 0)
    if (total === 0) return 'Nuevo'
    if (total >= 10) return 'VIP'
    if (total >= 5) return 'Frecuente'
    if (total >= 2) return 'Regular'
    return 'Ocasional'
  }

  const clientesFiltrados = clientes
    .filter(c => c.activo)
    .filter(c => {
      const q = busqueda.toLowerCase()
      return !q ||
        c.nombre.toLowerCase().includes(q) ||
        (c.apellido || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.telefono || '').includes(q)
    })
    .filter(c => filtroSegmento === 'todos' || getSegmentoLocal(c) === filtroSegmento)

  // KPIs
  const totalClientes = clientes.filter(c => c.activo).length
  const clientesNuevos = clientes.filter(c => {
    const dias = Math.floor((Date.now() - new Date(c.createdAt).getTime()) / (1000 * 60 * 60 * 24))
    return dias <= 30
  }).length
  const vipCount = clientes.filter(c => getSegmentoLocal(c) === 'VIP').length

  return (
    <AuthGuard>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">CRM — Clientes</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Gestión de relaciones y fidelización
            </p>
          </div>
          <Button onClick={fetchClientes} variant="outline" size="sm" disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Total clientes</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">{totalClientes}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Nuevos (30 días)</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">{clientesNuevos}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center">
                <Award className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Clientes VIP</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">{vipCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                <Star className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Con actividad</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">
                  {clientes.filter(c => (c._count?.ordenes || 0) + (c._count?.ventas || 0) > 0).length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Layout principal: lista + panel detalle */}
        <div className="flex gap-4 items-start">
          {/* Lista de clientes */}
          <div className={`bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 flex flex-col ${clienteSel ? 'w-96 shrink-0' : 'flex-1'}`}>
            {/* Filtros */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-800 space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Buscar por nombre, email, teléfono..."
                  className="pl-9"
                  value={busqueda}
                  onChange={e => setBusqueda(e.target.value)}
                />
              </div>
              <div className="flex gap-2 flex-wrap">
                {['todos', 'VIP', 'Frecuente', 'Regular', 'Ocasional', 'Nuevo'].map(seg => (
                  <button
                    key={seg}
                    onClick={() => setFiltroSegmento(seg)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      filtroSegmento === seg
                        ? 'bg-primary text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200'
                    }`}
                  >
                    {seg === 'todos' ? 'Todos' : seg}
                  </button>
                ))}
              </div>
            </div>

            {/* Lista */}
            <div className="divide-y divide-gray-100 dark:divide-gray-800 overflow-y-auto max-h-[600px]">
              {loading ? (
                <div className="flex items-center justify-center py-16 text-gray-400">
                  <RefreshCw className="h-6 w-6 animate-spin mr-2" />
                  Cargando...
                </div>
              ) : clientesFiltrados.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Users className="h-10 w-10 text-gray-300 mb-2" />
                  <p className="text-gray-500">No hay clientes</p>
                </div>
              ) : (
                clientesFiltrados.map(c => {
                  const segmento = getSegmentoLocal(c)
                  const isSelected = clienteSel === c.id
                  const total = (c._count?.ordenes || 0) + (c._count?.ventas || 0)
                  return (
                    <button
                      key={c.id}
                      onClick={() => seleccionarCliente(c.id)}
                      className={`w-full text-left px-4 py-3.5 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors ${
                        isSelected ? 'bg-primary/5 dark:bg-primary/10 border-l-2 border-primary' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`h-9 w-9 rounded-full shrink-0 flex items-center justify-center text-sm font-semibold ${
                            segmento === 'VIP'
                              ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
                              : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                          }`}>
                            {c.nombre[0]}{c.apellido?.[0] || ''}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-gray-900 dark:text-white truncate">
                              {c.nombre} {c.apellido || ''}
                            </p>
                            <p className="text-xs text-gray-400 truncate">{c.email || c.telefono || 'Sin contacto'}</p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          {segmentoBadge(segmento)}
                          <p className="text-xs text-gray-400 mt-1">{total} registros</p>
                        </div>
                      </div>
                    </button>
                  )
                })
              )}
            </div>

            <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-800 text-xs text-gray-400">
              {clientesFiltrados.length} cliente(s)
            </div>
          </div>

          {/* Panel de perfil detallado */}
          {clienteSel && (
            <div className="flex-1 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800">
              {loadingPerfil ? (
                <div className="flex items-center justify-center py-24 text-gray-400">
                  <RefreshCw className="h-6 w-6 animate-spin mr-2" />
                  Cargando perfil...
                </div>
              ) : perfil ? (
                <>
                  {/* Header del perfil */}
                  <div className="p-5 border-b border-gray-200 dark:border-gray-800">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-4">
                        <div className={`h-14 w-14 rounded-full flex items-center justify-center text-xl font-bold ${
                          perfil.metricas.segmento === 'VIP'
                            ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700'
                            : 'bg-primary/10 text-primary'
                        }`}>
                          {perfil.cliente.nombre[0]}{perfil.cliente.apellido?.[0] || ''}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                              {perfil.cliente.nombre} {perfil.cliente.apellido || ''}
                            </h2>
                            {segmentoBadge(perfil.metricas.segmento)}
                          </div>
                          <div className="flex flex-wrap gap-3 mt-1 text-sm text-gray-500">
                            {perfil.cliente.telefono && (
                              <span className="flex items-center gap-1">
                                <Phone className="h-3.5 w-3.5" />
                                {perfil.cliente.telefono}
                              </span>
                            )}
                            {perfil.cliente.email && (
                              <span className="flex items-center gap-1">
                                <Mail className="h-3.5 w-3.5" />
                                {perfil.cliente.email}
                              </span>
                            )}
                            {perfil.cliente.ciudad && (
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5" />
                                {perfil.cliente.ciudad}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => { setClienteSel(null); setPerfil(null) }}
                        className="text-gray-400 hover:text-gray-600 p-1"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  </div>

                  {/* Métricas clave */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 p-5 border-b border-gray-200 dark:border-gray-800">
                    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-center">
                      <p className="text-xs text-gray-500 mb-1">Gasto total</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white">${fmt(perfil.metricas.gastoTotal)}</p>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-center">
                      <p className="text-xs text-gray-500 mb-1">Ventas</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white">{perfil.metricas.cantidadVentas}</p>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-center">
                      <p className="text-xs text-gray-500 mb-1">Órdenes</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white">{perfil.metricas.cantidadOrdenes}</p>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-center">
                      <p className="text-xs text-gray-500 mb-1">Inactivo</p>
                      <p className={`text-lg font-bold ${
                        perfil.metricas.diasInactivo === null ? 'text-gray-400' :
                        perfil.metricas.diasInactivo > 90 ? 'text-red-600' :
                        perfil.metricas.diasInactivo > 30 ? 'text-yellow-600' : 'text-green-600'
                      }`}>
                        {perfil.metricas.diasInactivo !== null ? `${perfil.metricas.diasInactivo}d` : '–'}
                      </p>
                    </div>
                  </div>

                  {/* Alertas de retención */}
                  {perfil.metricas.diasInactivo !== null && perfil.metricas.diasInactivo > 60 && (
                    <div className="mx-5 mt-4 flex items-center gap-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                      <AlertCircle className="h-4 w-4 text-yellow-600 shrink-0" />
                      <p className="text-sm text-yellow-800 dark:text-yellow-300">
                        Este cliente lleva <strong>{perfil.metricas.diasInactivo} días</strong> sin actividad. Considera contactarlo para recuperarlo.
                      </p>
                    </div>
                  )}
                  {perfil.metricas.frecuenciaPromedioDias !== null && (
                    <div className="mx-5 mt-2 flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                      <Clock className="h-4 w-4 text-blue-600 shrink-0" />
                      <p className="text-sm text-blue-800 dark:text-blue-300">
                        Frecuencia promedio: cada <strong>{perfil.metricas.frecuenciaPromedioDias} días</strong>
                        {perfil.metricas.categoriasFavoritas.length > 0 && (
                          <> · Prefiere: <strong>{perfil.metricas.categoriasFavoritas.join(', ').replace(/_/g, ' ')}</strong></>
                        )}
                      </p>
                    </div>
                  )}

                  {/* Sub-tabs */}
                  <div className="flex border-b border-gray-200 dark:border-gray-800 px-5 mt-4">
                    {[
                      { id: 'resumen', label: 'Resumen' },
                      { id: 'ventas', label: `Ventas (${perfil.metricas.cantidadVentas})` },
                      { id: 'ordenes', label: `Órdenes (${perfil.metricas.cantidadOrdenes})` },
                      { id: 'vehiculos', label: `Vehículos (${perfil.cliente.vehiculos.length})` },
                    ].map(t => (
                      <button
                        key={t.id}
                        onClick={() => setVistaDetalle(t.id as any)}
                        className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
                          vistaDetalle === t.id
                            ? 'border-primary text-primary'
                            : 'border-transparent text-gray-500 hover:text-gray-700'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <div className="p-5">
                    {/* Resumen */}
                    {vistaDetalle === 'resumen' && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Cliente desde</p>
                            <p className="font-medium text-gray-900 dark:text-white">
                              {new Date(perfil.cliente.createdAt).toLocaleDateString('es-AR')}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Última actividad</p>
                            <p className="font-medium text-gray-900 dark:text-white">
                              {perfil.metricas.ultimaActividad
                                ? new Date(perfil.metricas.ultimaActividad).toLocaleDateString('es-AR')
                                : '–'}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Ventas (monto)</p>
                            <p className="font-medium text-gray-900 dark:text-white">${fmt(perfil.metricas.totalVentas)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Órdenes (monto)</p>
                            <p className="font-medium text-gray-900 dark:text-white">${fmt(perfil.metricas.totalOrdenes)}</p>
                          </div>
                        </div>
                        {perfil.metricas.categoriasFavoritas.length > 0 && (
                          <div>
                            <p className="text-xs text-gray-500 mb-2">Categorías más compradas</p>
                            <div className="flex flex-wrap gap-2">
                              {perfil.metricas.categoriasFavoritas.map(cat => (
                                <Badge key={cat} variant="outline">{cat.replace(/_/g, ' ')}</Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Ventas */}
                    {vistaDetalle === 'ventas' && (
                      <div className="space-y-2 overflow-y-auto max-h-80">
                        {perfil.ventas.length === 0 ? (
                          <p className="text-center text-gray-400 py-8">Sin ventas registradas</p>
                        ) : (
                          perfil.ventas.map((v: any) => (
                            <div key={v.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                              <div>
                                <p className="text-sm font-medium text-gray-900 dark:text-white">{v.numeroVenta}</p>
                                <p className="text-xs text-gray-400">
                                  {new Date(v.fecha).toLocaleDateString('es-AR')} · {v.metodoPago}
                                </p>
                              </div>
                              <p className="font-semibold text-gray-900 dark:text-white">${fmt(v.total)}</p>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {/* Órdenes */}
                    {vistaDetalle === 'ordenes' && (
                      <div className="space-y-2 overflow-y-auto max-h-80">
                        {perfil.ordenes.length === 0 ? (
                          <p className="text-center text-gray-400 py-8">Sin órdenes registradas</p>
                        ) : (
                          perfil.ordenes.map((o: any) => (
                            <div key={o.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                              <div>
                                <p className="text-sm font-medium text-gray-900 dark:text-white">
                                  {o.numeroOrden}
                                  {o.vehiculo && (
                                    <span className="text-xs text-gray-400 ml-2">
                                      {o.vehiculo.marca} {o.vehiculo.modelo}
                                    </span>
                                  )}
                                </p>
                                <p className="text-xs text-gray-400">
                                  {new Date(o.fechaIngreso).toLocaleDateString('es-AR')} · {o.estado}
                                </p>
                              </div>
                              <p className="font-semibold text-gray-900 dark:text-white">
                                {o.total ? `$${fmt(o.total)}` : '–'}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {/* Vehículos */}
                    {vistaDetalle === 'vehiculos' && (
                      <div className="space-y-2">
                        {perfil.cliente.vehiculos.length === 0 ? (
                          <p className="text-center text-gray-400 py-8">Sin vehículos registrados</p>
                        ) : (
                          perfil.cliente.vehiculos.map(v => (
                            <div key={v.id} className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                              <Car className="h-5 w-5 text-gray-400 shrink-0" />
                              <div>
                                <p className="text-sm font-medium text-gray-900 dark:text-white">
                                  {v.marca} {v.modelo} {v.anio ? `(${v.anio})` : ''}
                                </p>
                                <p className="text-xs text-gray-400">Placa: {v.placa}</p>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-24 text-center">
                  <Users className="h-12 w-12 text-gray-300 mb-3" />
                  <p className="text-gray-500">No se pudo cargar el perfil</p>
                </div>
              )}
            </div>
          )}

          {/* Placeholder cuando no hay cliente seleccionado */}
          {!clienteSel && !loading && clientes.length > 0 && (
            <div className="flex-1 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 flex flex-col items-center justify-center py-24 text-center">
              <Users className="h-12 w-12 text-gray-200 dark:text-gray-700 mb-3" />
              <p className="text-gray-400 text-sm">Selecciona un cliente para ver su perfil</p>
            </div>
          )}
        </div>
      </div>
    </AuthGuard>
  )
}
