'use client'

import { useEffect, useState } from 'react'
import { Car, Plus, Edit2, Trash2, Hash, Calendar, Users, Search, X, History, Wrench, ChevronDown, ChevronUp, Trash } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { AuthGuard } from '@/components/auth/auth-guard'
import { useToast } from '@/components/ui/toast'

interface Vehiculo {
  id: string
  marca: string
  modelo: string
  anio: number
  placa: string
  vin?: string
  color?: string
  tipoVehiculo: string
  combustible?: string
  transmision?: string
  kilometraje?: number
  activo: boolean
  cliente?: { id: string; nombre: string; apellido?: string; telefono?: string }
  ordenes?: { id: string; numeroOrden: string; estado: string; fechaIngreso: string; total?: number; motivoIngreso: string }[]
  _count?: { ordenes: number }
}

interface Cliente {
  id: string
  nombre: string
  apellido?: string
}

interface HistorialMantenimiento {
  id: string
  fecha: string
  tipoMantenimiento: string
  descripcion: string
  kilometraje?: number
  costo?: number
  proximoMantenimiento?: number
}

const emptyHistForm = {
  tipoMantenimiento: 'Preventivo',
  descripcion: '',
  kilometraje: '',
  costo: '',
  proximoMantenimiento: '',
}

const TIPOS = ['AUTO', 'MOTO']
const COMBUSTIBLES = ['GASOLINA', 'DIESEL', 'GLP', 'ELECTRICO', 'HIBRIDO']
const TRANSMISIONES = ['MANUAL', 'AUTOMATICA', 'SECUENCIAL']

const emptyForm = {
  marca: '', modelo: '', anio: String(new Date().getFullYear()),
  placa: '', vin: '', color: '', tipoVehiculo: 'AUTO',
  combustible: '', transmision: '', kilometraje: '', clienteId: '',
}

const estadoOrdenColor = (e: string) => {
  switch (e) {
    case 'COMPLETADO': case 'ENTREGADO': return 'success'
    case 'CANCELADO': return 'danger'
    case 'EN_PROCESO': case 'APROBADO': return 'default'
    default: return 'secondary'
  }
}

export default function VehiculosPage() {
  const toast = useToast()
  const [vehiculos, setVehiculos] = useState<Vehiculo[]>([])
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [loading, setLoading] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [detalle, setDetalle] = useState<Vehiculo | null>(null)
  const [historial, setHistorial] = useState<HistorialMantenimiento[]>([])
  const [showHistForm, setShowHistForm] = useState(false)
  const [histForm, setHistForm] = useState(emptyHistForm)
  const [savingHist, setSavingHist] = useState(false)

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [rV, rC] = await Promise.all([
        fetch('/api/vehiculos', { credentials: 'include' }),
        fetch('/api/clientes?todos=true', { credentials: 'include' }),
      ])
      if (rV.ok) setVehiculos(await rV.json())
      if (rC.ok) {
        const d = await rC.json()
        setClientes(Array.isArray(d) ? d : (d?.data || d.clientes || []))
      }
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  const fetchDetalle = async (id: string) => {
    try {
      const [rV, rH] = await Promise.all([
        fetch(`/api/vehiculos/${id}`, { credentials: 'include' }),
        fetch(`/api/historial-mantenimiento?vehiculoId=${id}`, { credentials: 'include' }),
      ])
      if (rV.ok) setDetalle(await rV.json())
      if (rH.ok) setHistorial(await rH.json())
      else setHistorial([])
    } catch (e) { console.error(e) }
  }

  const handleAddHistorial = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!detalle) return
    setSavingHist(true)
    try {
      const res = await fetch('/api/historial-mantenimiento', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ vehiculoId: detalle.id, ...histForm }),
      })
      if (res.ok) {
        toast.success('Registro de mantenimiento añadido')
        setHistForm(emptyHistForm)
        setShowHistForm(false)
        const rH = await fetch(`/api/historial-mantenimiento?vehiculoId=${detalle.id}`, { credentials: 'include' })
        if (rH.ok) setHistorial(await rH.json())
      } else {
        const err = await res.json()
        toast.error(err.error || 'Error al guardar')
      }
    } catch { toast.error('Error de conexión') }
    finally { setSavingHist(false) }
  }

  const handleDeleteHistorial = async (histId: string) => {
    if (!confirm('¿Eliminar este registro?')) return
    try {
      const res = await fetch(`/api/historial-mantenimiento/${histId}`, { method: 'DELETE', credentials: 'include' })
      if (res.ok) {
        setHistorial(prev => prev.filter(h => h.id !== histId))
        toast.success('Registro eliminado')
      }
    } catch { toast.error('Error al eliminar') }
  }

  const openNew = () => {
    setEditingId(null); setForm(emptyForm); setShowForm(true)
  }

  const openEdit = (v: Vehiculo) => {
    setEditingId(v.id)
    setForm({
      marca: v.marca, modelo: v.modelo, anio: String(v.anio),
      placa: v.placa, vin: v.vin || '', color: v.color || '',
      tipoVehiculo: v.tipoVehiculo, combustible: v.combustible || '',
      transmision: v.transmision || '', kilometraje: v.kilometraje ? String(v.kilometraje) : '',
      clienteId: v.cliente?.id || '',
    })
    setShowForm(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true)
    try {
      const url = editingId ? `/api/vehiculos/${editingId}` : '/api/vehiculos'
      const method = editingId ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method, credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(editingId ? 'Vehículo actualizado' : 'Vehículo registrado', `${form.marca} ${form.modelo} - ${form.placa}`)
        setShowForm(false); fetchData()
      } else {
        toast.error('Error', data.error)
      }
    } catch { toast.error('Error de conexión') }
    finally { setSaving(false) }
  }

  const handleDelete = async (v: Vehiculo) => {
    if (!confirm(`¿Desactivar ${v.marca} ${v.modelo} (${v.placa})?`)) return
    try {
      const res = await fetch(`/api/vehiculos/${v.id}`, { method: 'DELETE', credentials: 'include' })
      const data = await res.json()
      if (res.ok) { toast.success('Vehículo desactivado'); fetchData() }
      else toast.error('Error', data.error)
    } catch { toast.error('Error de conexión') }
  }

  const filtrados = vehiculos.filter(v => {
    const q = busqueda.toLowerCase()
    return !q || v.marca.toLowerCase().includes(q) || v.modelo.toLowerCase().includes(q) ||
      v.placa.toLowerCase().includes(q) || (v.cliente?.nombre || '').toLowerCase().includes(q)
  })

  const f = (k: keyof typeof form, val: string) => setForm(prev => ({ ...prev, [k]: val }))

  return (
    <AuthGuard>
      <div className="p-6 lg:p-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Vehículos</h1>
            <p className="text-sm text-gray-500 mt-1">{vehiculos.filter(v => v.activo !== false).length} registrados</p>
          </div>
          <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" />Nuevo vehículo</Button>
        </div>

        {/* Búsqueda */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input placeholder="Buscar por placa, marca, cliente..." className="pl-9" value={busqueda} onChange={e => setBusqueda(e.target.value)} />
        </div>

        {/* Modal form */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">{editingId ? 'Editar vehículo' : 'Nuevo vehículo'}</h2>
                <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 p-1"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tipo</label>
                    <select className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" value={form.tipoVehiculo} onChange={e => f('tipoVehiculo', e.target.value)}>
                      {TIPOS.map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Propietario</label>
                    <select className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" value={form.clienteId} onChange={e => f('clienteId', e.target.value)}>
                      <option value="">Sin asignar</option>
                      {clientes.map(c => <option key={c.id} value={c.id}>{c.nombre} {c.apellido || ''}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Marca *</label><Input value={form.marca} onChange={e => f('marca', e.target.value)} placeholder="Toyota" required /></div>
                  <div><label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Modelo *</label><Input value={form.modelo} onChange={e => f('modelo', e.target.value)} placeholder="Camry" required /></div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div><label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Año *</label><Input type="number" min="1900" max="2100" value={form.anio} onChange={e => f('anio', e.target.value)} required /></div>
                  <div><label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Placa *</label><Input value={form.placa} onChange={e => f('placa', e.target.value.toUpperCase())} placeholder="ABC-123" required /></div>
                  <div><label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Color</label><Input value={form.color} onChange={e => f('color', e.target.value)} placeholder="Blanco" /></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Combustible</label>
                    <select className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" value={form.combustible} onChange={e => f('combustible', e.target.value)}>
                      <option value="">No especificado</option>
                      {COMBUSTIBLES.map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Transmisión</label>
                    <select className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" value={form.transmision} onChange={e => f('transmision', e.target.value)}>
                      <option value="">No especificado</option>
                      {TRANSMISIONES.map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">VIN</label><Input value={form.vin} onChange={e => f('vin', e.target.value)} placeholder="Número de chasis" /></div>
                  <div><label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Kilometraje</label><Input type="number" min="0" value={form.kilometraje} onChange={e => f('kilometraje', e.target.value)} placeholder="0" /></div>
                </div>
                <div className="flex gap-3 pt-2">
                  <Button type="button" variant="outline" className="flex-1" onClick={() => setShowForm(false)}>Cancelar</Button>
                  <Button type="submit" className="flex-1" disabled={saving}>{saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Registrar'}</Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Panel detalle */}
        {detalle && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">{detalle.marca} {detalle.modelo} — {detalle.placa}</h2>
                <button onClick={() => { setDetalle(null); setHistorial([]); setShowHistForm(false) }} className="text-gray-400 hover:text-gray-600 p-1"><X className="h-5 w-5" /></button>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  {[
                    ['Año', detalle.anio], ['Tipo', detalle.tipoVehiculo],
                    ['Color', detalle.color || '–'], ['Combustible', detalle.combustible || '–'],
                    ['Transmisión', detalle.transmision || '–'], ['Km', detalle.kilometraje ?? '–'],
                    ['VIN', detalle.vin || '–'], ['Propietario', `${detalle.cliente?.nombre || '–'} ${detalle.cliente?.apellido || ''}`],
                  ].map(([k, v]) => (
                    <div key={String(k)} className="bg-gray-50 dark:bg-gray-800 rounded-lg p-2.5">
                      <p className="text-xs text-gray-400 mb-0.5">{k}</p>
                      <p className="font-medium text-gray-900 dark:text-white">{v}</p>
                    </div>
                  ))}
                </div>
                {detalle.ordenes && detalle.ordenes.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2"><History className="h-4 w-4" />Historial de órdenes</p>
                    <div className="space-y-2">
                      {detalle.ordenes.map(o => (
                        <div key={o.id} className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-800 rounded-lg text-sm">
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{o.numeroOrden}</p>
                            <p className="text-xs text-gray-400">{o.motivoIngreso} · {new Date(o.fechaIngreso).toLocaleDateString('es-AR')}</p>
                          </div>
                          <div className="text-right">
                            <Badge variant={estadoOrdenColor(o.estado) as any}>{o.estado}</Badge>
                            {o.total && <p className="text-xs text-gray-500 mt-1">${o.total.toFixed(2)}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Historial de Mantenimiento */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
                      <Wrench className="h-4 w-4" />Mantenimientos ({historial.length})
                    </p>
                    <button
                      onClick={() => setShowHistForm(p => !p)}
                      className="text-xs flex items-center gap-1 text-blue-600 hover:text-blue-700 font-medium"
                    >
                      {showHistForm ? <><ChevronUp className="h-3 w-3" />Cancelar</> : <><Plus className="h-3 w-3" />Agregar</>}
                    </button>
                  </div>

                  {showHistForm && (
                    <form onSubmit={handleAddHistorial} className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 mb-3 space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-xs text-gray-600 dark:text-gray-400 mb-1 block">Tipo *</label>
                          <select
                            className="w-full border border-gray-300 dark:border-gray-700 rounded-md px-2 py-1.5 text-sm bg-white dark:bg-gray-800"
                            value={histForm.tipoMantenimiento}
                            onChange={e => setHistForm(p => ({ ...p, tipoMantenimiento: e.target.value }))}
                          >
                            {['Preventivo', 'Correctivo', 'Predictivo', 'Cambio de aceite', 'Frenos', 'Alineación', 'Otro'].map(t => (
                              <option key={t}>{t}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-xs text-gray-600 dark:text-gray-400 mb-1 block">Kilometraje</label>
                          <Input
                            type="number" min="0"
                            placeholder="km actuales"
                            value={histForm.kilometraje}
                            onChange={e => setHistForm(p => ({ ...p, kilometraje: e.target.value }))}
                            className="h-8 text-sm"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-xs text-gray-600 dark:text-gray-400 mb-1 block">Descripción *</label>
                        <Input
                          placeholder="Detalle del mantenimiento realizado"
                          value={histForm.descripcion}
                          onChange={e => setHistForm(p => ({ ...p, descripcion: e.target.value }))}
                          required
                          className="h-8 text-sm"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-xs text-gray-600 dark:text-gray-400 mb-1 block">Costo (S/)</label>
                          <Input
                            type="number" min="0" step="0.01"
                            placeholder="0.00"
                            value={histForm.costo}
                            onChange={e => setHistForm(p => ({ ...p, costo: e.target.value }))}
                            className="h-8 text-sm"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-gray-600 dark:text-gray-400 mb-1 block">Próximo (km)</label>
                          <Input
                            type="number" min="0"
                            placeholder="km próximo servicio"
                            value={histForm.proximoMantenimiento}
                            onChange={e => setHistForm(p => ({ ...p, proximoMantenimiento: e.target.value }))}
                            className="h-8 text-sm"
                          />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button type="button" size="sm" variant="outline" className="flex-1 h-8 text-xs" onClick={() => { setShowHistForm(false); setHistForm(emptyHistForm) }}>
                          Cancelar
                        </Button>
                        <Button type="submit" size="sm" className="flex-1 h-8 text-xs" disabled={savingHist}>
                          {savingHist ? 'Guardando...' : 'Guardar'}
                        </Button>
                      </div>
                    </form>
                  )}

                  {historial.length === 0 ? (
                    <p className="text-xs text-gray-400 text-center py-3">Sin registros de mantenimiento</p>
                  ) : (
                    <div className="space-y-2">
                      {historial.map(h => (
                        <div key={h.id} className="flex items-start justify-between p-2.5 bg-gray-50 dark:bg-gray-800 rounded-lg text-sm group">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <Badge variant="secondary" className="text-xs shrink-0">{h.tipoMantenimiento}</Badge>
                              {h.kilometraje && <span className="text-xs text-gray-400">{h.kilometraje.toLocaleString()} km</span>}
                            </div>
                            <p className="text-gray-700 dark:text-gray-300 mt-1 text-xs">{h.descripcion}</p>
                            <div className="flex items-center gap-3 mt-1">
                              <span className="text-xs text-gray-400">{new Date(h.fecha).toLocaleDateString('es-PE')}</span>
                              {h.costo && <span className="text-xs font-medium text-green-600">S/ {h.costo.toFixed(2)}</span>}
                              {h.proximoMantenimiento && (
                                <span className="text-xs text-amber-600">Próximo: {h.proximoMantenimiento.toLocaleString()} km</span>
                              )}
                            </div>
                          </div>
                          <button
                            onClick={() => handleDeleteHistorial(h.id)}
                            className="ml-2 p-1 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all shrink-0"
                            title="Eliminar"
                          >
                            <Trash className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tabla */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-gray-400">Cargando...</div>
          ) : filtrados.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Car className="h-12 w-12 text-gray-300 mb-3" />
              <p className="text-gray-500">No hay vehículos registrados</p>
              <Button onClick={openNew} className="mt-3" size="sm">Registrar primero</Button>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Vehículo</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400 hidden md:table-cell">Placa / VIN</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400 hidden lg:table-cell">Propietario</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400 hidden lg:table-cell">Detalles</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filtrados.map(v => (
                  <tr key={v.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-lg bg-primary/10 dark:bg-primary/20 flex items-center justify-center shrink-0">
                          <Car className="h-4.5 w-4.5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{v.marca} {v.modelo}</p>
                          <p className="text-xs text-gray-400">{v.anio} · {v.tipoVehiculo}{v.color ? ` · ${v.color}` : ''}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <p className="font-mono font-semibold text-gray-900 dark:text-white">{v.placa}</p>
                      {v.vin && <p className="text-xs text-gray-400 font-mono">{v.vin.substring(0, 12)}...</p>}
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      {v.cliente ? (
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-xs font-semibold text-gray-600 dark:text-gray-300">
                            {v.cliente.nombre[0]}
                          </div>
                          <span className="text-gray-700 dark:text-gray-300">{v.cliente.nombre} {v.cliente.apellido || ''}</span>
                        </div>
                      ) : <span className="text-gray-400 text-xs">Sin asignar</span>}
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <div className="flex flex-wrap gap-1">
                        {v.combustible && <Badge variant="outline">{v.combustible}</Badge>}
                        {v.transmision && <Badge variant="outline">{v.transmision}</Badge>}
                        {v.kilometraje && <span className="text-xs text-gray-400">{v.kilometraje.toLocaleString()} km</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => fetchDetalle(v.id)} className="p-1.5 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors" title="Ver historial">
                          <History className="h-4 w-4" />
                        </button>
                        <button onClick={() => openEdit(v)} className="p-1.5 text-gray-400 hover:text-primary rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleDelete(v)} className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AuthGuard>
  )
}
