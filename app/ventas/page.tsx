'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  ShoppingCart, Plus, X, Search, ChevronDown, User, Package, Wrench,
  CreditCard, CheckCircle, Ban, Printer, RotateCcw, FileDown
} from 'lucide-react'
import { exportToExcel, EXCEL_COLUMNS } from '@/lib/exportExcel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { AuthGuard } from '@/components/auth/auth-guard'
import { useToast } from '@/components/ui/toast'
import { ReciboModal, type ReciboVenta } from '@/components/ui/recibo'

// ── Types ─────────────────────────────────────────────────────────────────────

interface Venta {
  id: string
  numeroVenta: string
  fecha: string
  tipo: string
  subtotal: number
  descuento: number
  impuesto: number
  total: number
  metodoPago: string
  estadoPago: string
  estado: string
  cliente?: { id: string; nombre: string; apellido: string }
  vehiculo?: { marca: string; modelo: string; placa: string }
  productos: Array<{
    cantidad: number; precioUnitario: number; descuento: number; subtotal: number
    producto: { nombre: string; codigo: string }
  }>
  servicios: Array<{
    cantidad: number; precioUnitario: number; descuento: number; subtotal: number
    servicio: { nombre: string }
  }>
}

interface Cliente { id: string; nombre: string; apellido: string }
interface AutoParte { id: string; nombre: string; codigo: string; precioVenta: number; cantidad: number }
interface Servicio { id: string; nombre: string; precio: number }

// ── Constants ─────────────────────────────────────────────────────────────────

const METODOS_PAGO = ['EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'CREDITO']
const ESTADOS_PAGO: Record<string, { label: string; variant: 'success' | 'warning' | 'danger' | 'secondary' | 'outline' }> = {
  PAGADO:   { label: 'Pagado',   variant: 'success' },
  PENDIENTE:{ label: 'Pendiente',variant: 'warning' },
  PARCIAL:  { label: 'Parcial', variant: 'secondary' },
  VENCIDO:  { label: 'Vencido', variant: 'danger' },
}
const ESTADOS_VENTA: Record<string, { label: string; variant: 'success' | 'danger' | 'outline' | 'default' }> = {
  ACTIVA:   { label: 'Activa',   variant: 'success' },
  ANULADA:  { label: 'Anulada',  variant: 'danger' },
  DEVUELTA: { label: 'Devuelta', variant: 'outline' },
}

type LineItem = { id: string; cantidad: string; precio: string; descuento: string }
const emptyLine = (): LineItem => ({ id: '', cantidad: '1', precio: '', descuento: '0' })

// ── Component ─────────────────────────────────────────────────────────────────

export default function VentasPage() {
  const toast = useToast()

  const [ventas, setVentas] = useState<Venta[]>([])
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [autopartes, setAutopartes] = useState<AutoParte[]>([])
  const [servicios, setServicios] = useState<Servicio[]>([])

  const [loading, setLoading] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [reciboVenta, setReciboVenta] = useState<ReciboVenta | null>(null)

  // Form state
  const [form, setForm] = useState({
    numeroVenta: '', clienteId: '', metodoPago: 'EFECTIVO',
    estadoPago: 'PAGADO', descuento: '0', impuesto: '0', observaciones: '',
  })
  const [productos, setProductos] = useState<LineItem[]>([])
  const [serviciosLinea, setServiciosLinea] = useState<LineItem[]>([])

  // ── Fetch ──────────────────────────────────────────────────────────────────

  const fetchAll = useCallback(async () => {
    setLoading(true)
    try {
      const [vRes, cRes, apRes, sRes] = await Promise.all([
        fetch('/api/ventas?limit=100', { credentials: 'include' }),
        fetch('/api/clientes?todos=true', { credentials: 'include' }),
        fetch('/api/autopartes?todos=true', { credentials: 'include' }),
        fetch('/api/servicios', { credentials: 'include' }),
      ])
      const [v, c, ap, s] = await Promise.all([vRes.json(), cRes.json(), apRes.json(), sRes.json()])
      setVentas(Array.isArray(v) ? v : (v?.data || []))
      setClientes(Array.isArray(c) ? c : (c?.data || []))
      setAutopartes(Array.isArray(ap) ? ap : (ap?.data || []))
      setServicios(Array.isArray(s) ? s : (s?.data || []))
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  // ── Computed total ─────────────────────────────────────────────────────────

  const calcSubtotal = () => {
    const pTotal = productos.reduce((s, p) => {
      const pr = parseFloat(p.precio) || 0
      const ct = parseInt(p.cantidad) || 0
      const dc = parseFloat(p.descuento) || 0
      return s + (pr * ct - dc)
    }, 0)
    const sTotal = serviciosLinea.reduce((s, sv) => {
      const pr = parseFloat(sv.precio) || 0
      const ct = parseInt(sv.cantidad) || 0
      const dc = parseFloat(sv.descuento) || 0
      return s + (pr * ct - dc)
    }, 0)
    return pTotal + sTotal
  }

  const subtotal = calcSubtotal()
  const descuentoGlobal = parseFloat(form.descuento) || 0
  const impuesto = parseFloat(form.impuesto) || 0
  const total = Math.max(0, subtotal - descuentoGlobal + impuesto)

  // ── Line item helpers ──────────────────────────────────────────────────────

  const addProducto = () => setProductos(p => [...p, emptyLine()])
  const removeProducto = (i: number) => setProductos(p => p.filter((_, j) => j !== i))
  const updateProducto = (i: number, field: keyof LineItem, val: string) => {
    setProductos(prev => {
      const next = [...prev]
      next[i] = { ...next[i], [field]: val }
      if (field === 'id') {
        const ap = autopartes.find(a => a.id === val)
        if (ap) next[i].precio = String(ap.precioVenta)
      }
      return next
    })
  }

  const addServicio = () => setServiciosLinea(s => [...s, emptyLine()])
  const removeServicio = (i: number) => setServiciosLinea(s => s.filter((_, j) => j !== i))
  const updateServicio = (i: number, field: keyof LineItem, val: string) => {
    setServiciosLinea(prev => {
      const next = [...prev]
      next[i] = { ...next[i], [field]: val }
      if (field === 'id') {
        const sv = servicios.find(s => s.id === val)
        if (sv) next[i].precio = String(sv.precio)
      }
      return next
    })
  }

  // ── Submit ─────────────────────────────────────────────────────────────────

  const openNew = () => {
    setForm({ numeroVenta: '', clienteId: '', metodoPago: 'EFECTIVO', estadoPago: 'PAGADO', descuento: '0', impuesto: '0', observaciones: '' })
    setProductos([])
    setServiciosLinea([])
    setShowForm(true)
  }

  const closeForm = () => setShowForm(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (productos.length === 0 && serviciosLinea.length === 0) {
      toast.error('Debe agregar al menos un producto o servicio')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/ventas', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          descuento: descuentoGlobal,
          impuesto,
          productos: productos.filter(p => p.id).map(p => ({
            autoParteId: p.id,
            cantidad: parseInt(p.cantidad),
            precioUnitario: parseFloat(p.precio),
            descuento: parseFloat(p.descuento) || 0,
          })),
          servicios: serviciosLinea.filter(s => s.id).map(s => ({
            servicioId: s.id,
            cantidad: parseInt(s.cantidad),
            precioUnitario: parseFloat(s.precio),
            descuento: parseFloat(s.descuento) || 0,
          })),
        }),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success('Venta registrada', `#${form.numeroVenta}`)
        closeForm()
        fetchAll()
      } else {
        toast.error('Error', data.error)
      }
    } catch {
      toast.error('Error de conexión')
    } finally { setSaving(false) }
  }

  // ── Anular venta ───────────────────────────────────────────────────────────

  const anularVenta = async (v: Venta) => {
    if (!confirm(`¿Anular venta #${v.numeroVenta}? Esta acción restaurará el stock.`)) return
    try {
      const res = await fetch(`/api/ventas/${v.id}`, {
        method: 'PUT', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: 'ANULADA' }),
      })
      const data = await res.json()
      if (res.ok) { toast.success('Venta anulada'); fetchAll() }
      else toast.error('Error', data.error)
    } catch { toast.error('Error de conexión') }
  }

  // ── Devolución venta ───────────────────────────────────────────────────────

  const devolverVenta = async (v: Venta) => {
    const motivo = window.prompt(`Motivo de devolución para venta #${v.numeroVenta}:`)
    if (motivo === null) return // Canceló
    if (!motivo.trim()) { toast.error('El motivo es requerido'); return }
    try {
      const res = await fetch(`/api/ventas/${v.id}`, {
        method: 'PUT', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: 'DEVUELTA', observaciones: `Devolución: ${motivo}` }),
      })
      const data = await res.json()
      if (res.ok) { toast.success('Devolución registrada', `#${v.numeroVenta}`); fetchAll() }
      else toast.error('Error', data.error)
    } catch { toast.error('Error de conexión') }
  }

  // ── Marcar como pagado ─────────────────────────────────────────────────────

  const marcarPagado = async (v: Venta) => {
    try {
      const res = await fetch(`/api/ventas/${v.id}`, {
        method: 'PUT', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estadoPago: 'PAGADO' }),
      })
      if (res.ok) { toast.success('Marcada como pagada'); fetchAll() }
    } catch { toast.error('Error de conexión') }
  }

  // ── Filters ────────────────────────────────────────────────────────────────

  const filtradas = ventas.filter(v => {
    const q = busqueda.toLowerCase()
    const matchQ = !q || v.numeroVenta.toLowerCase().includes(q) ||
      `${v.cliente?.nombre || ''} ${v.cliente?.apellido || ''}`.toLowerCase().includes(q) ||
      (v.vehiculo?.placa || '').toLowerCase().includes(q)
    const matchE = !filtroEstado || v.estadoPago === filtroEstado
    return matchQ && matchE
  })

  // ── KPIs ───────────────────────────────────────────────────────────────────

  const activas = ventas.filter(v => v.estado === 'ACTIVA')
  const totalIngresos = activas.reduce((s, v) => s + v.total, 0)
  const pendientes = activas.filter(v => v.estadoPago === 'PENDIENTE' || v.estadoPago === 'PARCIAL').length

  return (
    <AuthGuard>
      <div className="p-6 lg:p-8 space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Ventas</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {activas.length} activas · ${totalIngresos.toLocaleString('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} en ingresos
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => exportToExcel(ventas, EXCEL_COLUMNS.ventas, 'ventas')}>
              <FileDown className="h-4 w-4 mr-2" /> Excel
            </Button>
            <Button onClick={openNew}>
              <Plus className="h-4 w-4 mr-2" /> Nueva venta
            </Button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total ventas', value: ventas.length },
            { label: 'Activas', value: activas.length },
            { label: 'Con pago pendiente', value: pendientes },
            { label: 'Ingresos', value: `$${totalIngresos.toLocaleString('es', { maximumFractionDigits: 0 })}` },
          ].map(k => (
            <div key={k.label} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
              <p className="text-xs text-gray-500 mb-1">{k.label}</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{k.value}</p>
            </div>
          ))}
        </div>

        {/* Filtros */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input placeholder="Buscar por número, cliente..." className="pl-9"
              value={busqueda} onChange={e => setBusqueda(e.target.value)} />
          </div>
          <select
            className="border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            value={filtroEstado} onChange={e => setFiltroEstado(e.target.value)}
          >
            <option value="">Todos los estados de pago</option>
            {Object.entries(ESTADOS_PAGO).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>

        {/* Modal formulario */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 overflow-y-auto">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-2xl my-4">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800 sticky top-0 bg-white dark:bg-gray-900 rounded-t-2xl z-10">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Nueva venta</h2>
                <button onClick={closeForm} className="text-gray-400 hover:text-gray-600 p-1">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-5">
                {/* Número + cliente */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">N° Venta *</label>
                    <Input value={form.numeroVenta} required
                      onChange={e => setForm(f => ({ ...f, numeroVenta: e.target.value }))}
                      placeholder="VTA-001" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Cliente</label>
                    <select
                      className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                      value={form.clienteId}
                      onChange={e => setForm(f => ({ ...f, clienteId: e.target.value }))}
                    >
                      <option value="">Cliente anónimo</option>
                      {clientes.map(c => <option key={c.id} value={c.id}>{c.nombre} {c.apellido}</option>)}
                    </select>
                  </div>
                </div>

                {/* Método + estado pago */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Método de pago *</label>
                    <select
                      className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                      value={form.metodoPago}
                      onChange={e => setForm(f => ({
                        ...f,
                        metodoPago: e.target.value,
                        estadoPago: e.target.value === 'CREDITO' ? 'PENDIENTE' : 'PAGADO',
                      }))}
                    >
                      {METODOS_PAGO.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Estado de pago</label>
                    <select
                      className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                      value={form.estadoPago}
                      onChange={e => setForm(f => ({ ...f, estadoPago: e.target.value }))}
                    >
                      {Object.entries(ESTADOS_PAGO).map(([k, v]) => (
                        <option key={k} value={k}>{v.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Productos */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Productos</label>
                    <button type="button" onClick={addProducto}
                      className="text-xs text-primary hover:underline flex items-center gap-1">
                      <Plus className="h-3 w-3" /> Agregar
                    </button>
                  </div>
                  <div className="space-y-2">
                    {productos.map((p, i) => (
                      <div key={i} className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-5">
                          <select
                            className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-2 py-1.5 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                            value={p.id} onChange={e => updateProducto(i, 'id', e.target.value)} required
                          >
                            <option value="">Seleccionar...</option>
                            {autopartes.filter(ap => ap.cantidad > 0 || ap.id === p.id).map(ap => (
                              <option key={ap.id} value={ap.id}>{ap.nombre} (stock: {ap.cantidad})</option>
                            ))}
                          </select>
                        </div>
                        <Input type="number" min="1" placeholder="Cant" value={p.cantidad}
                          onChange={e => updateProducto(i, 'cantidad', e.target.value)}
                          className="col-span-2 h-8 text-xs" />
                        <Input type="number" min="0" step="0.01" placeholder="Precio" value={p.precio}
                          onChange={e => updateProducto(i, 'precio', e.target.value)}
                          className="col-span-3 h-8 text-xs" />
                        <Input type="number" min="0" step="0.01" placeholder="Desc" value={p.descuento}
                          onChange={e => updateProducto(i, 'descuento', e.target.value)}
                          className="col-span-1 h-8 text-xs" />
                        <button type="button" onClick={() => removeProducto(i)}
                          className="col-span-1 text-red-400 hover:text-red-600 flex justify-center">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    {productos.length === 0 && (
                      <p className="text-xs text-gray-400 italic">Sin productos</p>
                    )}
                  </div>
                </div>

                {/* Servicios */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Servicios</label>
                    <button type="button" onClick={addServicio}
                      className="text-xs text-primary hover:underline flex items-center gap-1">
                      <Plus className="h-3 w-3" /> Agregar
                    </button>
                  </div>
                  <div className="space-y-2">
                    {serviciosLinea.map((s, i) => (
                      <div key={i} className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-5">
                          <select
                            className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-2 py-1.5 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                            value={s.id} onChange={e => updateServicio(i, 'id', e.target.value)} required
                          >
                            <option value="">Seleccionar...</option>
                            {servicios.map(sv => (
                              <option key={sv.id} value={sv.id}>{sv.nombre}</option>
                            ))}
                          </select>
                        </div>
                        <Input type="number" min="1" placeholder="Cant" value={s.cantidad}
                          onChange={e => updateServicio(i, 'cantidad', e.target.value)}
                          className="col-span-2 h-8 text-xs" />
                        <Input type="number" min="0" step="0.01" placeholder="Precio" value={s.precio}
                          onChange={e => updateServicio(i, 'precio', e.target.value)}
                          className="col-span-3 h-8 text-xs" />
                        <Input type="number" min="0" step="0.01" placeholder="Desc" value={s.descuento}
                          onChange={e => updateServicio(i, 'descuento', e.target.value)}
                          className="col-span-1 h-8 text-xs" />
                        <button type="button" onClick={() => removeServicio(i)}
                          className="col-span-1 text-red-400 hover:text-red-600 flex justify-center">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    {serviciosLinea.length === 0 && (
                      <p className="text-xs text-gray-400 italic">Sin servicios</p>
                    )}
                  </div>
                </div>

                {/* Totales */}
                <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 space-y-2">
                  <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                    <span>Subtotal líneas</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Descuento global ($)</label>
                      <Input type="number" min="0" step="0.01" value={form.descuento}
                        onChange={e => setForm(f => ({ ...f, descuento: e.target.value }))}
                        className="h-8 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Impuesto ($)</label>
                      <Input type="number" min="0" step="0.01" value={form.impuesto}
                        onChange={e => setForm(f => ({ ...f, impuesto: e.target.value }))}
                        className="h-8 text-sm" />
                    </div>
                  </div>
                  <div className="flex justify-between font-bold text-lg border-t border-gray-200 dark:border-gray-700 pt-2">
                    <span className="text-gray-900 dark:text-white">Total</span>
                    <span className="text-primary">${total.toFixed(2)}</span>
                  </div>
                </div>

                <div className="flex gap-3 pt-1">
                  <Button type="button" variant="outline" className="flex-1" onClick={closeForm}>Cancelar</Button>
                  <Button type="submit" className="flex-1" disabled={saving}>
                    {saving ? 'Guardando...' : 'Registrar venta'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Lista */}
        <div className="space-y-3">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-gray-400">Cargando...</div>
          ) : filtradas.length === 0 ? (
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 flex flex-col items-center justify-center py-16">
              <ShoppingCart className="h-12 w-12 text-gray-300 mb-3" />
              <p className="text-gray-500">No hay ventas registradas</p>
              <Button onClick={openNew} className="mt-3" size="sm">Registrar primera venta</Button>
            </div>
          ) : (
            filtradas.map(venta => {
              const epInfo = ESTADOS_PAGO[venta.estadoPago] || { label: venta.estadoPago, variant: 'default' as const }
              const evInfo = ESTADOS_VENTA[venta.estado] || { label: venta.estado, variant: 'default' as const }
              const isExpanded = expandedId === venta.id
              const isPendiente = venta.estadoPago === 'PENDIENTE' || venta.estadoPago === 'PARCIAL'
              return (
                <div key={venta.id} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
                  <div className="flex items-center gap-4 px-5 py-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="font-bold text-gray-900 dark:text-white">#{venta.numeroVenta}</span>
                        <Badge variant={evInfo.variant}>{evInfo.label}</Badge>
                        <Badge variant={epInfo.variant}>{epInfo.label}</Badge>
                        <span className="text-xs text-gray-400">
                          {new Date(venta.fecha).toLocaleDateString('es')}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 mt-1 text-sm text-gray-600 dark:text-gray-400">
                        {venta.cliente && (
                          <span className="flex items-center gap-1">
                            <User className="h-3.5 w-3.5" />
                            {venta.cliente.nombre} {venta.cliente.apellido}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <CreditCard className="h-3.5 w-3.5" />
                          {venta.metodoPago}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-lg font-bold text-gray-900 dark:text-white">
                        ${venta.total.toLocaleString('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>

                      {/* Imprimir recibo */}
                      <button onClick={() => setReciboVenta({
                        tipo: 'venta',
                        numeroVenta: venta.numeroVenta,
                        fecha: venta.fecha,
                        metodoPago: venta.metodoPago,
                        estadoPago: venta.estadoPago,
                        cliente: venta.cliente,
                        productos: venta.productos,
                        servicios: venta.servicios,
                        subtotal: venta.subtotal,
                        descuento: venta.descuento,
                        impuesto: venta.impuesto,
                        total: venta.total,
                      })}
                        title="Imprimir recibo"
                        className="p-1.5 text-gray-400 hover:text-primary rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
                        <Printer className="h-4 w-4" />
                      </button>

                      {/* Marcar pagado (sólo si pendiente y activa) */}
                      {isPendiente && venta.estado === 'ACTIVA' && (
                        <button onClick={() => marcarPagado(venta)}
                          title="Marcar como pagada"
                          className="p-1.5 text-gray-400 hover:text-green-600 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/20">
                          <CheckCircle className="h-4 w-4" />
                        </button>
                      )}

                      {/* Devolver */}
                      {venta.estado === 'ACTIVA' && (
                        <button onClick={() => devolverVenta(venta)}
                          title="Registrar devolución (restaura stock)"
                          className="p-1.5 text-gray-400 hover:text-orange-500 rounded-lg hover:bg-orange-50 dark:hover:bg-orange-900/20">
                          <RotateCcw className="h-4 w-4" />
                        </button>
                      )}

                      {/* Anular */}
                      {venta.estado === 'ACTIVA' && (
                        <button onClick={() => anularVenta(venta)}
                          title="Anular venta"
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20">
                          <Ban className="h-4 w-4" />
                        </button>
                      )}

                      {/* Expandir */}
                      <button onClick={() => setExpandedId(isExpanded ? null : venta.id)}
                        className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
                        <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-gray-100 dark:border-gray-800 px-5 py-4 space-y-4 bg-gray-50 dark:bg-gray-800/30">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Productos */}
                        {venta.productos.length > 0 && (
                          <div>
                            <p className="text-xs font-medium text-gray-500 mb-2 flex items-center gap-1">
                              <Package className="h-3.5 w-3.5" /> Productos
                            </p>
                            <div className="space-y-1">
                              {venta.productos.map((item, i) => (
                                <div key={i} className="flex justify-between text-sm">
                                  <span className="text-gray-700 dark:text-gray-300">
                                    {item.producto.nombre} ×{item.cantidad}
                                  </span>
                                  <span className="font-medium text-gray-900 dark:text-white">
                                    ${item.subtotal.toFixed(2)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Servicios */}
                        {venta.servicios.length > 0 && (
                          <div>
                            <p className="text-xs font-medium text-gray-500 mb-2 flex items-center gap-1">
                              <Wrench className="h-3.5 w-3.5" /> Servicios
                            </p>
                            <div className="space-y-1">
                              {venta.servicios.map((item, i) => (
                                <div key={i} className="flex justify-between text-sm">
                                  <span className="text-gray-700 dark:text-gray-300">
                                    {item.servicio.nombre} ×{item.cantidad}
                                  </span>
                                  <span className="font-medium text-gray-900 dark:text-white">
                                    ${item.subtotal.toFixed(2)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Resumen */}
                      <div className="border-t border-gray-200 dark:border-gray-700 pt-3 space-y-1 text-sm">
                        {venta.descuento > 0 && (
                          <div className="flex justify-between text-gray-500">
                            <span>Descuento</span><span>-${venta.descuento.toFixed(2)}</span>
                          </div>
                        )}
                        {venta.impuesto > 0 && (
                          <div className="flex justify-between text-gray-500">
                            <span>Impuesto</span><span>+${venta.impuesto.toFixed(2)}</span>
                          </div>
                        )}
                        <div className="flex justify-between font-bold text-base text-gray-900 dark:text-white pt-1">
                          <span>Total</span><span>${venta.total.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Recibo modal */}
      {reciboVenta && (
        <ReciboModal data={reciboVenta} onClose={() => setReciboVenta(null)} />
      )}
    </AuthGuard>
  )
}
