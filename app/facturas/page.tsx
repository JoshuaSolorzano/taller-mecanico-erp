'use client'

import { useEffect, useState } from 'react'
import {
  Receipt, Plus, Search, CheckCircle2, Clock, AlertCircle,
  Printer, DollarSign, FileText, X, ChevronDown,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AuthGuard } from '@/components/auth/auth-guard'
import { useToast } from '@/components/ui/toast'

interface Factura {
  id: string
  numeroFactura: string
  fecha: string
  subtotal: number
  descuento: number
  impuesto: number
  total: number
  metodoPago: string
  estadoPago: string
  fechaPago?: string
  observaciones?: string
  cliente: {
    id: string
    nombre: string
    apellido: string
    numeroDocumento?: string
  }
  orden: {
    id: string
    numeroOrden: string
    motivoIngreso?: string
  }
}

interface Orden {
  id: string
  numeroOrden: string
  motivoIngreso: string
  subtotalRepuestos: number
  subtotalServicios: number
  total: number
  cliente?: { id: string; nombre: string; apellido: string }
  factura?: { id: string } | null
}

const METODOS_PAGO = ['EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'CREDITO']
const ESTADOS_PAGO = ['PENDIENTE', 'PAGADO', 'PARCIAL', 'VENCIDO']

const ESTADO_VARIANT: Record<string, 'success' | 'warning' | 'danger' | 'secondary'> = {
  PAGADO: 'success',
  PENDIENTE: 'warning',
  PARCIAL: 'secondary',
  VENCIDO: 'danger',
}

const ESTADO_LABEL: Record<string, string> = {
  PAGADO: 'Pagado',
  PENDIENTE: 'Pendiente',
  PARCIAL: 'Parcial',
  VENCIDO: 'Vencido',
}

const METODO_LABEL: Record<string, string> = {
  EFECTIVO: 'Efectivo',
  TARJETA: 'Tarjeta',
  TRANSFERENCIA: 'Transferencia',
  CREDITO: 'Crédito',
}

export default function FacturasPage() {
  const toast = useToast()
  const [facturas, setFacturas] = useState<Factura[]>([])
  const [ordenes, setOrdenes] = useState<Orden[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showEstadoModal, setShowEstadoModal] = useState(false)
  const [selectedFactura, setSelectedFactura] = useState<Factura | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('')

  const [formData, setFormData] = useState({
    ordenId: '',
    metodoPago: 'EFECTIVO',
    descuento: '0',
    observaciones: '',
  })
  const [estadoForm, setEstadoForm] = useState({
    estadoPago: '',
    metodoPago: '',
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchFacturas()
    fetchOrdenes()
  }, [filtroEstado])

  const fetchFacturas = async () => {
    try {
      const params = new URLSearchParams()
      if (filtroEstado) params.set('estadoPago', filtroEstado)
      const res = await fetch(`/api/facturas?${params}`, { credentials: 'include' })
      const data = await res.json()
      setFacturas(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchOrdenes = async () => {
    try {
      const res = await fetch('/api/ordenes?limit=200', { credentials: 'include' })
      const data = await res.json()
      const lista = Array.isArray(data) ? data : data.ordenes || []
      // Solo órdenes con cliente y sin factura
      setOrdenes(lista.filter((o: Orden) => o.cliente && !o.factura))
    } catch (error) {
      console.error('Error:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.ordenId) {
      toast.error('Selecciona una orden')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/facturas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        toast.success('Factura emitida correctamente')
        setShowModal(false)
        resetForm()
        fetchFacturas()
        fetchOrdenes()
      } else {
        const err = await res.json()
        toast.error(err.error || 'Error al emitir factura')
      }
    } catch {
      toast.error('Error de conexión')
    } finally {
      setSaving(false)
    }
  }

  const handleActualizarEstado = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedFactura) return
    setSaving(true)
    try {
      const res = await fetch(`/api/facturas/${selectedFactura.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(estadoForm),
      })
      if (res.ok) {
        toast.success('Estado actualizado')
        setShowEstadoModal(false)
        setSelectedFactura(null)
        fetchFacturas()
      } else {
        const err = await res.json()
        toast.error(err.error || 'Error al actualizar')
      }
    } catch {
      toast.error('Error de conexión')
    } finally {
      setSaving(false)
    }
  }

  const openEstadoModal = (factura: Factura) => {
    setSelectedFactura(factura)
    setEstadoForm({ estadoPago: factura.estadoPago, metodoPago: factura.metodoPago })
    setShowEstadoModal(true)
  }

  const imprimirFactura = (factura: Factura) => {
    const win = window.open('', '_blank', 'width=800,height=600')
    if (!win) return
    win.document.write(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Factura ${factura.numeroFactura}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: Arial, sans-serif; font-size: 13px; padding: 32px; color: #111; }
    h1 { font-size: 22px; font-weight: bold; margin-bottom: 4px; }
    .subtitle { color: #555; margin-bottom: 24px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
    .section-title { font-size: 11px; text-transform: uppercase; color: #888; margin-bottom: 4px; letter-spacing: 0.05em; }
    .value { font-size: 14px; font-weight: 500; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
    th { background: #f5f5f5; text-align: left; padding: 8px 12px; font-size: 11px; text-transform: uppercase; color: #555; }
    td { padding: 8px 12px; border-bottom: 1px solid #eee; }
    .totals { margin-left: auto; width: 280px; }
    .totals tr td:first-child { color: #555; }
    .totals tr td:last-child { text-align: right; font-weight: 600; }
    .totals .grand-total td { font-size: 16px; border-top: 2px solid #111; padding-top: 10px; }
    .badge { display: inline-block; padding: 2px 10px; border-radius: 9999px; font-size: 11px; font-weight: 600; }
    .badge-pagado { background: #d1fae5; color: #065f46; }
    .badge-pendiente { background: #fef3c7; color: #92400e; }
    .badge-parcial { background: #e0e7ff; color: #3730a3; }
    .badge-vencido { background: #fee2e2; color: #991b1b; }
    @media print { body { padding: 16px; } button { display: none; } }
  </style>
</head>
<body>
  <h1>Factura</h1>
  <p class="subtitle">${factura.numeroFactura} — ${new Date(factura.fecha).toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' })}</p>

  <div class="grid">
    <div>
      <p class="section-title">Cliente</p>
      <p class="value">${factura.cliente.nombre} ${factura.cliente.apellido}</p>
      ${factura.cliente.numeroDocumento ? `<p style="color:#555">${factura.cliente.numeroDocumento}</p>` : ''}
    </div>
    <div>
      <p class="section-title">Orden de Servicio</p>
      <p class="value">${factura.orden.numeroOrden}</p>
    </div>
    <div>
      <p class="section-title">Método de Pago</p>
      <p class="value">${METODO_LABEL[factura.metodoPago] || factura.metodoPago}</p>
    </div>
    <div>
      <p class="section-title">Estado</p>
      <span class="badge badge-${factura.estadoPago.toLowerCase()}">${ESTADO_LABEL[factura.estadoPago] || factura.estadoPago}</span>
    </div>
  </div>

  <table class="totals">
    <tr><td>Subtotal</td><td>S/ ${factura.subtotal.toFixed(2)}</td></tr>
    ${factura.descuento > 0 ? `<tr><td>Descuento</td><td>-S/ ${factura.descuento.toFixed(2)}</td></tr>` : ''}
    <tr><td>IGV (18%)</td><td>S/ ${factura.impuesto.toFixed(2)}</td></tr>
    <tr class="grand-total"><td>TOTAL</td><td>S/ ${factura.total.toFixed(2)}</td></tr>
  </table>

  ${factura.observaciones ? `<p style="margin-top:16px;color:#555;font-size:12px">Observaciones: ${factura.observaciones}</p>` : ''}
  <script>window.onload = () => { window.print(); window.onafterprint = () => window.close(); }</script>
</body>
</html>`)
    win.document.close()
  }

  const resetForm = () => {
    setFormData({ ordenId: '', metodoPago: 'EFECTIVO', descuento: '0', observaciones: '' })
  }

  const facturasFiltradas = facturas.filter(f => {
    const q = busqueda.toLowerCase()
    if (!q) return true
    return (
      f.numeroFactura.toLowerCase().includes(q) ||
      f.cliente.nombre.toLowerCase().includes(q) ||
      f.cliente.apellido.toLowerCase().includes(q) ||
      f.orden.numeroOrden.toLowerCase().includes(q)
    )
  })

  const formatCurrency = (v: number) =>
    new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(v)

  // KPIs
  const totalEmitidas = facturas.length
  const totalPagadas = facturas.filter(f => f.estadoPago === 'PAGADO').length
  const totalPendientes = facturas.filter(f => f.estadoPago === 'PENDIENTE').length
  const montoTotal = facturas.reduce((s, f) => s + f.total, 0)

  const ordenSeleccionada = ordenes.find(o => o.id === formData.ordenId)

  if (loading) {
    return (
      <AuthGuard>
        <div className="p-6 lg:p-8 flex items-center justify-center py-24 text-gray-400">
          Cargando...
        </div>
      </AuthGuard>
    )
  }

  return (
    <AuthGuard>
      <div className="p-4 sm:p-6 lg:p-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Facturas</h1>
            <p className="text-sm text-muted-foreground mt-1">Emisión y gestión de facturas de órdenes</p>
          </div>
          <Button onClick={() => setShowModal(true)}>
            <Plus className="h-4 w-4 mr-2" /> Nueva Factura
          </Button>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Emitidas</CardTitle>
              <Receipt className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalEmitidas}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Pagadas</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{totalPagadas}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Pendientes</CardTitle>
              <Clock className="h-4 w-4 text-amber-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-amber-600">{totalPendientes}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Monto Total</CardTitle>
              <DollarSign className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(montoTotal)}</div>
            </CardContent>
          </Card>
        </div>

        {/* Filtros */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por número, cliente u orden..."
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={filtroEstado || 'TODOS'} onValueChange={v => setFiltroEstado(v === 'TODOS' ? '' : v)}>
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODOS">Todos</SelectItem>
              {ESTADOS_PAGO.map(e => (
                <SelectItem key={e} value={e}>{ESTADO_LABEL[e]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Tabla */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40">
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Nº Factura</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Fecha</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Cliente</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Orden</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">Total</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Método</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Estado</th>
                    <th className="text-center px-4 py-3 font-medium text-muted-foreground">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {facturasFiltradas.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-12 text-muted-foreground">
                        <Receipt className="h-12 w-12 mx-auto mb-2 opacity-30" />
                        <p>No hay facturas{busqueda ? ' que coincidan' : ' emitidas'}</p>
                      </td>
                    </tr>
                  ) : (
                    facturasFiltradas.map(f => (
                      <tr key={f.id} className="border-b hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 font-mono font-medium text-blue-600">{f.numeroFactura}</td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {new Date(f.fecha).toLocaleDateString('es-PE')}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium">{f.cliente.nombre} {f.cliente.apellido}</div>
                          {f.cliente.numeroDocumento && (
                            <div className="text-xs text-muted-foreground">{f.cliente.numeroDocumento}</div>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                          {f.orden.numeroOrden}
                        </td>
                        <td className="px-4 py-3 text-right font-bold">{formatCurrency(f.total)}</td>
                        <td className="px-4 py-3 text-muted-foreground">{METODO_LABEL[f.metodoPago] || f.metodoPago}</td>
                        <td className="px-4 py-3">
                          <Badge variant={ESTADO_VARIANT[f.estadoPago] || 'secondary'}>
                            {ESTADO_LABEL[f.estadoPago] || f.estadoPago}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1">
                            <Button size="sm" variant="outline" onClick={() => openEstadoModal(f)} title="Actualizar estado">
                              <ChevronDown className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => imprimirFactura(f)} title="Imprimir">
                              <Printer className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Modal Nueva Factura */}
        {showModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-background rounded-xl shadow-2xl w-full max-w-lg">
              <div className="flex items-center justify-between p-6 border-b">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Receipt className="h-5 w-5 text-blue-600" />
                  Nueva Factura
                </h2>
                <button onClick={() => { setShowModal(false); resetForm() }} className="text-muted-foreground hover:text-foreground">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="space-y-2">
                  <Label>Orden de Servicio *</Label>
                  <Select value={formData.ordenId} onValueChange={v => setFormData(p => ({ ...p, ordenId: v }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar orden..." />
                    </SelectTrigger>
                    <SelectContent>
                      {ordenes.length === 0 ? (
                        <SelectItem value="_none" disabled>No hay órdenes disponibles</SelectItem>
                      ) : (
                        ordenes.map(o => (
                          <SelectItem key={o.id} value={o.id}>
                            {o.numeroOrden} — {o.cliente?.nombre} {o.cliente?.apellido}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">Solo órdenes con cliente asignado y sin factura previa</p>
                </div>

                {/* Preview de totales si hay orden seleccionada */}
                {ordenSeleccionada && (
                  <div className="bg-muted/40 rounded-lg p-3 text-sm space-y-1">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Repuestos</span>
                      <span>{formatCurrency(ordenSeleccionada.subtotalRepuestos)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Servicios</span>
                      <span>{formatCurrency(ordenSeleccionada.subtotalServicios)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Descuento</span>
                      <span>- {formatCurrency(parseFloat(formData.descuento) || 0)}</span>
                    </div>
                    <div className="flex justify-between font-bold border-t pt-1 mt-1">
                      <span>Total estimado</span>
                      <span>
                        {formatCurrency(
                          (() => {
                            const base = ordenSeleccionada.subtotalRepuestos + ordenSeleccionada.subtotalServicios - (parseFloat(formData.descuento) || 0)
                            return base + base * 0.18
                          })()
                        )}
                      </span>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Método de Pago</Label>
                    <Select value={formData.metodoPago} onValueChange={v => setFormData(p => ({ ...p, metodoPago: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {METODOS_PAGO.map(m => (
                          <SelectItem key={m} value={m}>{METODO_LABEL[m]}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Descuento (S/)</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.descuento}
                      onChange={e => setFormData(p => ({ ...p, descuento: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Observaciones</Label>
                  <Input
                    placeholder="Notas adicionales..."
                    value={formData.observaciones}
                    onChange={e => setFormData(p => ({ ...p, observaciones: e.target.value }))}
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <Button type="button" variant="outline" className="flex-1" onClick={() => { setShowModal(false); resetForm() }}>
                    Cancelar
                  </Button>
                  <Button type="submit" className="flex-1" disabled={saving || !formData.ordenId}>
                    {saving ? 'Emitiendo...' : 'Emitir Factura'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Actualizar Estado */}
        {showEstadoModal && selectedFactura && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-background rounded-xl shadow-2xl w-full max-w-sm">
              <div className="flex items-center justify-between p-6 border-b">
                <h2 className="text-lg font-bold">Actualizar Estado</h2>
                <button onClick={() => setShowEstadoModal(false)} className="text-muted-foreground hover:text-foreground">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={handleActualizarEstado} className="p-6 space-y-4">
                <div className="text-sm text-muted-foreground mb-2">
                  Factura <span className="font-mono font-medium text-foreground">{selectedFactura.numeroFactura}</span>
                </div>
                <div className="space-y-2">
                  <Label>Estado de Pago</Label>
                  <Select value={estadoForm.estadoPago} onValueChange={v => setEstadoForm(p => ({ ...p, estadoPago: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ESTADOS_PAGO.map(e => (
                        <SelectItem key={e} value={e}>{ESTADO_LABEL[e]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Método de Pago</Label>
                  <Select value={estadoForm.metodoPago} onValueChange={v => setEstadoForm(p => ({ ...p, metodoPago: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {METODOS_PAGO.map(m => (
                        <SelectItem key={m} value={m}>{METODO_LABEL[m]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-3 pt-2">
                  <Button type="button" variant="outline" className="flex-1" onClick={() => setShowEstadoModal(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" className="flex-1" disabled={saving}>
                    {saving ? 'Guardando...' : 'Guardar'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AuthGuard>
  )
}
