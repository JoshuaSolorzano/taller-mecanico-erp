'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  Package, AlertTriangle, ArrowLeftRight, ClipboardCheck,
  Search, RefreshCw, ChevronDown, ChevronUp, CheckCircle,
  TrendingDown, BarChart2, Filter,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { AuthGuard } from '@/components/auth/auth-guard'
import { useToast } from '@/components/ui/toast'

// ─── Types ────────────────────────────────────────────────────────────────────

interface AutoParte {
  id: string
  codigo: string
  nombre: string
  categoria: string
  cantidad: number
  stockMinimo: number
  precioVenta: number
  precioCompra: number
  ubicacion?: string
  sucursalId?: string
  sucursal?: { id: string; nombre: string }
}

interface Sucursal {
  id: string
  nombre: string
  codigo: string
}

type Vista = 'alertas' | 'conteo' | 'transferencia' | 'resumen'

const fmt = (n: number) =>
  n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// ─── Component ────────────────────────────────────────────────────────────────

export default function InventarioPage() {
  const toast = useToast()
  const [vista, setVista] = useState<Vista>('alertas')
  const [autopartes, setAutopartes] = useState<AutoParte[]>([])
  const [sucursales, setSucursales] = useState<Sucursal[]>([])
  const [loading, setLoading] = useState(true)
  const [busqueda, setBusqueda] = useState('')

  // Conteo
  const [conteoItems, setConteoItems] = useState<Record<string, number>>({})
  const [loadingConteo, setLoadingConteo] = useState(false)
  const [resultadoConteo, setResultadoConteo] = useState<any>(null)
  const [motivoConteo, setMotivoConteo] = useState('')

  // Transferencia
  const [transAutoParteId, setTransAutoParteId] = useState('')
  const [transOrigenId, setTransOrigenId] = useState('')
  const [transDestinoId, setTransDestinoId] = useState('')
  const [transCantidad, setTransCantidad] = useState('')
  const [transMotivo, setTransMotivo] = useState('')
  const [loadingTrans, setLoadingTrans] = useState(false)
  const [resultadoTrans, setResultadoTrans] = useState<any>(null)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [resA, resS] = await Promise.all([
        fetch('/api/autopartes?todos=true', { credentials: 'include' }),
        fetch('/api/sucursales', { credentials: 'include' }),
      ])
      if (resA.ok) {
        const data = await resA.json()
        setAutopartes(Array.isArray(data) ? data : (data?.data || data.autopartes || []))
      }
      if (resS.ok) {
        const data = await resS.json()
        setSucursales(Array.isArray(data) ? data : data.sucursales || [])
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  // ─── Alertas de stock bajo ───────────────────────────────────────────────────

  const stockBajo = autopartes.filter(a => a.cantidad <= a.stockMinimo && a.cantidad > 0)
  const sinStock = autopartes.filter(a => a.cantidad === 0)

  const alertasFiltradas = [...sinStock, ...stockBajo].filter(a => {
    const q = busqueda.toLowerCase()
    return !q || a.nombre.toLowerCase().includes(q) || a.codigo.toLowerCase().includes(q)
  })

  // ─── Resumen por categoría ───────────────────────────────────────────────────

  const resumenCategorias = autopartes.reduce((acc: Record<string, { total: number; valor: number; bajo: number }>, a) => {
    if (!acc[a.categoria]) acc[a.categoria] = { total: 0, valor: 0, bajo: 0 }
    acc[a.categoria].total += a.cantidad
    acc[a.categoria].valor += a.cantidad * a.precioVenta
    if (a.cantidad <= a.stockMinimo) acc[a.categoria].bajo += 1
    return acc
  }, {})

  // ─── Conteo físico ──────────────────────────────────────────────────────────

  const partidasConteo = autopartes.filter(a => {
    const q = busqueda.toLowerCase()
    return !q || a.nombre.toLowerCase().includes(q) || a.codigo.toLowerCase().includes(q)
  })

  const handleConteoChange = (id: string, val: string) => {
    const n = parseInt(val)
    if (isNaN(n) || n < 0) return
    setConteoItems(prev => ({ ...prev, [id]: n }))
  }

  const aplicarConteo = async () => {
    const items = Object.entries(conteoItems).map(([autoParteId, cantidadContada]) => ({
      autoParteId,
      cantidadContada,
    }))
    if (items.length === 0) return
    setLoadingConteo(true)
    try {
      const res = await fetch('/api/inventario/conteo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ items, motivo: motivoConteo || 'Conteo físico' }),
      })
      const data = await res.json()
      if (res.ok) {
        setResultadoConteo(data)
        setConteoItems({})
        setMotivoConteo('')
        toast.success('Conteo aplicado', data.mensaje)
        fetchData()
      } else {
        toast.error('Error al aplicar conteo', data.error)
      }
    } catch (e) {
      toast.error('Error de conexión')
    } finally {
      setLoadingConteo(false)
    }
  }

  // ─── Transferencia ──────────────────────────────────────────────────────────

  const aplicarTransferencia = async () => {
    if (!transAutoParteId || !transOrigenId || !transDestinoId || !transCantidad) {
      toast.error('Complete todos los campos')
      return
    }
    setLoadingTrans(true)
    try {
      const res = await fetch('/api/inventario/transferencia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          autoParteId: transAutoParteId,
          cantidadTransferir: parseInt(transCantidad),
          sucursalOrigenId: transOrigenId,
          sucursalDestinoId: transDestinoId,
          motivo: transMotivo,
        }),
      })
      const data = await res.json()
      if (res.ok) {
        setResultadoTrans(data)
        setTransAutoParteId('')
        setTransOrigenId('')
        setTransDestinoId('')
        setTransCantidad('')
        setTransMotivo('')
        toast.success('Transferencia realizada', `Ref: ${data.referencia}`)
        fetchData()
      } else {
        toast.error('Error en transferencia', data.error)
      }
    } catch (e) {
      toast.error('Error de conexión')
    } finally {
      setLoadingTrans(false)
    }
  }

  // ─── Render ────────────────────────────────────────────────────────────────

  const tabs: { id: Vista; label: string; icon: React.ReactNode; badge?: number }[] = [
    {
      id: 'alertas',
      label: 'Alertas de Stock',
      icon: <AlertTriangle className="h-4 w-4" />,
      badge: sinStock.length + stockBajo.length || undefined,
    },
    {
      id: 'conteo',
      label: 'Conteo Físico',
      icon: <ClipboardCheck className="h-4 w-4" />,
    },
    {
      id: 'transferencia',
      label: 'Transferencias',
      icon: <ArrowLeftRight className="h-4 w-4" />,
    },
    {
      id: 'resumen',
      label: 'Resumen',
      icon: <BarChart2 className="h-4 w-4" />,
    },
  ]

  return (
    <AuthGuard>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Inventario Avanzado</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {autopartes.length} productos · Valor total: ${fmt(autopartes.reduce((s, a) => s + a.cantidad * a.precioVenta, 0))}
            </p>
          </div>
          <Button onClick={fetchData} variant="outline" size="sm" disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <Package className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Productos</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">{autopartes.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Sin stock</p>
                <p className="text-xl font-bold text-red-600 dark:text-red-400">{sinStock.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center">
                <TrendingDown className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Stock bajo</p>
                <p className="text-xl font-bold text-yellow-600 dark:text-yellow-400">{stockBajo.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <BarChart2 className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Valor inventario</p>
                <p className="text-xl font-bold text-gray-900 dark:text-white">
                  ${fmt(autopartes.reduce((s, a) => s + a.cantidad * a.precioCompra, 0))}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800">
          <div className="flex border-b border-gray-200 dark:border-gray-800 overflow-x-auto">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => { setVista(tab.id); setBusqueda(''); setResultadoConteo(null); setResultadoTrans(null) }}
                className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium whitespace-nowrap transition-colors border-b-2 -mb-px ${
                  vista === tab.id
                    ? 'border-primary text-primary'
                    : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                }`}
              >
                {tab.icon}
                {tab.label}
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className="ml-1 bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 text-xs rounded-full px-1.5 py-0.5 font-semibold">
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="p-5">
            {/* ── ALERTAS ── */}
            {vista === 'alertas' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Buscar producto..."
                      className="pl-9"
                      value={busqueda}
                      onChange={e => setBusqueda(e.target.value)}
                    />
                  </div>
                </div>

                {alertasFiltradas.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <CheckCircle className="h-12 w-12 text-green-500 mb-3" />
                    <p className="text-lg font-semibold text-gray-700 dark:text-gray-300">¡Todo en orden!</p>
                    <p className="text-sm text-gray-400">No hay productos con stock bajo o agotado.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 dark:bg-gray-800">
                        <tr>
                          <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Producto</th>
                          <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Categoría</th>
                          <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Stock</th>
                          <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Mínimo</th>
                          <th className="text-center px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Estado</th>
                          <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Pérdida potencial</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {alertasFiltradas.map(a => (
                          <tr key={a.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                            <td className="px-4 py-3">
                              <div className="font-medium text-gray-900 dark:text-white">{a.nombre}</div>
                              <div className="text-xs text-gray-400">{a.codigo}</div>
                            </td>
                            <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{a.categoria.replace(/_/g, ' ')}</td>
                            <td className="px-4 py-3 text-right font-semibold">
                              <span className={a.cantidad === 0 ? 'text-red-600' : 'text-yellow-600'}>{a.cantidad}</span>
                            </td>
                            <td className="px-4 py-3 text-right text-gray-500">{a.stockMinimo}</td>
                            <td className="px-4 py-3 text-center">
                              {a.cantidad === 0 ? (
                                <Badge variant="danger">Sin stock</Badge>
                              ) : (
                                <Badge variant="warning">Stock bajo</Badge>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-400">
                              ${fmt((a.stockMinimo - a.cantidad) * a.precioVenta)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* ── CONTEO FÍSICO ── */}
            {vista === 'conteo' && (
              <div className="space-y-4">
                {resultadoConteo ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                      <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
                      <div>
                        <p className="font-medium text-green-800 dark:text-green-300">{resultadoConteo.mensaje}</p>
                        <p className="text-xs text-green-600 dark:text-green-400">Ref: {resultadoConteo.referencia}</p>
                      </div>
                    </div>
                    {resultadoConteo.ajustes.length > 0 && (
                      <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
                        <table className="w-full text-sm">
                          <thead className="bg-gray-50 dark:bg-gray-800">
                            <tr>
                              <th className="text-left px-4 py-2 font-medium text-gray-600 dark:text-gray-400">Producto</th>
                              <th className="text-right px-4 py-2 font-medium text-gray-600 dark:text-gray-400">Anterior</th>
                              <th className="text-right px-4 py-2 font-medium text-gray-600 dark:text-gray-400">Nuevo</th>
                              <th className="text-right px-4 py-2 font-medium text-gray-600 dark:text-gray-400">Diferencia</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                            {resultadoConteo.ajustes.map((a: any) => (
                              <tr key={a.autoParteId}>
                                <td className="px-4 py-2">
                                  <span className="font-medium">{a.nombre}</span>
                                  <span className="text-gray-400 text-xs ml-2">{a.codigo}</span>
                                </td>
                                <td className="px-4 py-2 text-right text-gray-500">{a.cantidadAnterior}</td>
                                <td className="px-4 py-2 text-right font-semibold">{a.cantidadNueva}</td>
                                <td className={`px-4 py-2 text-right font-semibold ${a.diferencia > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                  {a.diferencia > 0 ? '+' : ''}{a.diferencia}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    <Button variant="outline" onClick={() => setResultadoConteo(null)}>Nuevo conteo</Button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <div className="relative flex-1 max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          placeholder="Buscar producto..."
                          className="pl-9"
                          value={busqueda}
                          onChange={e => setBusqueda(e.target.value)}
                        />
                      </div>
                      <Input
                        placeholder="Motivo del conteo (opcional)"
                        value={motivoConteo}
                        onChange={e => setMotivoConteo(e.target.value)}
                        className="max-w-xs"
                      />
                    </div>
                    <p className="text-sm text-gray-500">
                      Ingresa la cantidad real contada para cada producto. Solo se aplicarán ajustes donde la cantidad difiera del stock actual.
                    </p>
                    <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50 dark:bg-gray-800">
                          <tr>
                            <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Producto</th>
                            <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Stock actual</th>
                            <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-400 w-40">Cantidad contada</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                          {partidasConteo.slice(0, 50).map(a => (
                            <tr key={a.id} className={`hover:bg-gray-50 dark:hover:bg-gray-800/50 ${conteoItems[a.id] !== undefined && conteoItems[a.id] !== a.cantidad ? 'bg-yellow-50/50 dark:bg-yellow-900/10' : ''}`}>
                              <td className="px-4 py-2.5">
                                <div className="font-medium text-gray-900 dark:text-white">{a.nombre}</div>
                                <div className="text-xs text-gray-400">{a.codigo}{a.ubicacion ? ` · ${a.ubicacion}` : ''}</div>
                              </td>
                              <td className="px-4 py-2.5 text-right text-gray-600">{a.cantidad}</td>
                              <td className="px-4 py-2.5 text-right">
                                <Input
                                  type="number"
                                  min="0"
                                  placeholder={String(a.cantidad)}
                                  value={conteoItems[a.id] !== undefined ? conteoItems[a.id] : ''}
                                  onChange={e => handleConteoChange(a.id, e.target.value)}
                                  className="w-24 text-right ml-auto"
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {Object.keys(conteoItems).length > 0 && (
                      <div className="flex items-center justify-between pt-2">
                        <p className="text-sm text-gray-500">
                          {Object.keys(conteoItems).length} producto(s) con cantidad ingresada
                        </p>
                        <div className="flex gap-2">
                          <Button variant="outline" onClick={() => setConteoItems({})}>Limpiar</Button>
                          <Button onClick={aplicarConteo} disabled={loadingConteo}>
                            {loadingConteo ? 'Aplicando...' : 'Aplicar ajustes'}
                          </Button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* ── TRANSFERENCIAS ── */}
            {vista === 'transferencia' && (
              <div className="space-y-5 max-w-xl">
                {resultadoTrans ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                      <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
                      <div>
                        <p className="font-medium text-green-800 dark:text-green-300">
                          Transferencia realizada exitosamente
                        </p>
                        <p className="text-xs text-green-600 dark:text-green-400">Ref: {resultadoTrans.referencia}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-200 dark:border-red-800">
                        <p className="font-semibold text-red-700 dark:text-red-400 mb-1">Origen: {resultadoTrans.origen?.sucursal}</p>
                        <p className="text-gray-600">{resultadoTrans.origen?.cantidadAnterior} → {resultadoTrans.origen?.cantidadNueva}</p>
                      </div>
                      <div className="p-3 bg-green-50 dark:bg-green-900/10 rounded-lg border border-green-200 dark:border-green-800">
                        <p className="font-semibold text-green-700 dark:text-green-400 mb-1">Destino: {resultadoTrans.destino?.sucursal}</p>
                        <p className="text-gray-600">{resultadoTrans.destino?.cantidadAnterior} → {resultadoTrans.destino?.cantidadNueva}</p>
                      </div>
                    </div>
                    <Button variant="outline" onClick={() => setResultadoTrans(null)}>Nueva transferencia</Button>
                  </div>
                ) : (
                  <>
                    <p className="text-sm text-gray-500">
                      Transfiere stock de una sucursal a otra. Se crearán los movimientos correspondientes automáticamente.
                    </p>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Producto a transferir
                        </label>
                        <select
                          className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800"
                          value={transAutoParteId}
                          onChange={e => setTransAutoParteId(e.target.value)}
                        >
                          <option value="">Seleccionar producto...</option>
                          {autopartes.map(a => (
                            <option key={a.id} value={a.id}>
                              {a.codigo} - {a.nombre} (Stock: {a.cantidad})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Sucursal origen
                          </label>
                          <select
                            className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800"
                            value={transOrigenId}
                            onChange={e => setTransOrigenId(e.target.value)}
                          >
                            <option value="">Seleccionar...</option>
                            {sucursales.map(s => (
                              <option key={s.id} value={s.id}>{s.nombre}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Sucursal destino
                          </label>
                          <select
                            className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800"
                            value={transDestinoId}
                            onChange={e => setTransDestinoId(e.target.value)}
                          >
                            <option value="">Seleccionar...</option>
                            {sucursales.filter(s => s.id !== transOrigenId).map(s => (
                              <option key={s.id} value={s.id}>{s.nombre}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Cantidad a transferir
                          </label>
                          <Input
                            type="number"
                            min="1"
                            placeholder="0"
                            value={transCantidad}
                            onChange={e => setTransCantidad(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Motivo (opcional)
                          </label>
                          <Input
                            placeholder="Ej: Reposición"
                            value={transMotivo}
                            onChange={e => setTransMotivo(e.target.value)}
                          />
                        </div>
                      </div>
                      <Button
                        onClick={aplicarTransferencia}
                        disabled={loadingTrans || !transAutoParteId || !transOrigenId || !transDestinoId || !transCantidad}
                      >
                        <ArrowLeftRight className="h-4 w-4 mr-2" />
                        {loadingTrans ? 'Procesando...' : 'Transferir'}
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* ── RESUMEN ── */}
            {vista === 'resumen' && (
              <div className="space-y-4">
                <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 dark:bg-gray-800">
                      <tr>
                        <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Categoría</th>
                        <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Unidades</th>
                        <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Valor venta</th>
                        <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Con alerta</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {Object.entries(resumenCategorias)
                        .sort((a, b) => b[1].valor - a[1].valor)
                        .map(([cat, datos]) => (
                          <tr key={cat} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                            <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                              {cat.replace(/_/g, ' ')}
                            </td>
                            <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-400">{datos.total}</td>
                            <td className="px-4 py-3 text-right text-gray-900 dark:text-white">${fmt(datos.valor)}</td>
                            <td className="px-4 py-3 text-right">
                              {datos.bajo > 0 ? (
                                <span className="text-yellow-600 font-medium">{datos.bajo}</span>
                              ) : (
                                <span className="text-green-500">–</span>
                              )}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                    <tfoot className="bg-gray-50 dark:bg-gray-800">
                      <tr>
                        <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">Total</td>
                        <td className="px-4 py-3 text-right font-semibold text-gray-900 dark:text-white">
                          {autopartes.reduce((s, a) => s + a.cantidad, 0)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-gray-900 dark:text-white">
                          ${fmt(autopartes.reduce((s, a) => s + a.cantidad * a.precioVenta, 0))}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-yellow-600">
                          {stockBajo.length + sinStock.length}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AuthGuard>
  )
}
