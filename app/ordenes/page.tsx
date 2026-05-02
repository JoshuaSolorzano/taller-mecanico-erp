'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  FileText, Plus, Edit2, Trash2, Search, X, ChevronDown,
  User, Car as CarIcon, Package, Wrench, Printer, AlertTriangle, FileDown
} from 'lucide-react'
import { exportToExcel, EXCEL_COLUMNS } from '@/lib/exportExcel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { AuthGuard } from '@/components/auth/auth-guard'
import { useToast } from '@/components/ui/toast'
import { ReciboModal, type ReciboOrden } from '@/components/ui/recibo'

// ── Types ────────────────────────────────────────────────────────────────────

interface Orden {
  id: string
  numeroOrden: string
  fechaIngreso: string
  fechaEstimada?: string
  fechaCompletada?: string
  estado: string
  motivoIngreso: string
  observaciones?: string
  subtotalRepuestos: number
  subtotalServicios: number
  total: number
  cliente: { id: string; nombre: string; apellido: string }
  vehiculo: { id: string; marca: string; modelo: string; placa: string }
  mecanico?: { id: string; nombre: string; apellido: string }
  repuestos: Array<{ autoParteId: string; cantidad: number; precioUnitario: number; autoParte: { nombre: string } }>
  servicios: Array<{ servicioId: string; cantidad: number; precioUnitario: number; servicio: { nombre: string } }>
}

interface Cliente { id: string; nombre: string; apellido: string }
interface Vehiculo { id: string; marca: string; modelo: string; placa: string; clienteId: string }
interface AutoParte { id: string; nombre: string; precioVenta: number; cantidad: number }
interface Servicio { id: string; nombre: string; precio: number }
interface Mecanico { id: string; nombre: string; apellido: string; especialidad?: string }

// ── Constants ─────────────────────────────────────────────────────────────────

const ESTADOS: Record<string, { label: string; variant: 'default' | 'secondary' | 'success' | 'warning' | 'danger' | 'outline' }> = {
  RECEPCIONADO:          { label: 'Recepcionado',      variant: 'secondary' },
  EN_DIAGNOSTICO:        { label: 'En diagnóstico',    variant: 'default' },
  PRESUPUESTADO:         { label: 'Presupuestado',     variant: 'warning' },
  APROBADO:              { label: 'Aprobado',          variant: 'default' },
  EN_PROCESO:            { label: 'En proceso',        variant: 'default' },
  EN_ESPERA_REPUESTOS:   { label: 'Espera repuestos',  variant: 'warning' },
  COMPLETADO:            { label: 'Completado',        variant: 'success' },
  ENTREGADO:             { label: 'Entregado',         variant: 'success' },
  CANCELADO:             { label: 'Cancelado',         variant: 'danger' },
}

const emptyForm = {
  numeroOrden: '', motivoIngreso: '', observaciones: '',
  fechaEstimada: '',
  clienteId: '', vehiculoId: '', mecanicoId: '',
}

type LineItem = { id: string; cantidad: string; precioUsado: string }

// ── Component ─────────────────────────────────────────────────────────────────

export default function OrdenesPage() {
  const toast = useToast()

  const [ordenes, setOrdenes] = useState<Orden[]>([])
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [vehiculos, setVehiculos] = useState<Vehiculo[]>([])
  const [autopartes, setAutopartes] = useState<AutoParte[]>([])
  const [servicios, setServicios] = useState<Servicio[]>([])
  const [mecanicos, setMecanicos] = useState<Mecanico[]>([])

  const [loading, setLoading] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [repuestos, setRepuestos] = useState<LineItem[]>([])
  const [serviciosLinea, setServiciosLinea] = useState<LineItem[]>([])
  const [saving, setSaving] = useState(false)
  const [reciboOrden, setReciboOrden] = useState<ReciboOrden | null>(null)

  // Modales inline
  const [showNuevoCliente, setShowNuevoCliente] = useState(false)
  const [showNuevoVehiculo, setShowNuevoVehiculo] = useState(false)
  const [savingCliente, setSavingCliente] = useState(false)
  const [savingVehiculo, setSavingVehiculo] = useState(false)
  const [nuevoClienteForm, setNuevoClienteForm] = useState({ nombre: '', apellido: '', telefono: '', email: '', numeroDocumento: '' })
  const [nuevoVehiculoForm, setNuevoVehiculoForm] = useState({ marca: '', modelo: '', anio: '', placa: '', color: '', clienteId: '' })

  // ── Fetch ──────────────────────────────────────────────────────────────────

  const fetchAll = useCallback(async () => {
    setLoading(true)
    try {
      const [oRes, cRes, vRes, apRes, sRes, mRes] = await Promise.all([
        fetch('/api/ordenes?limit=100', { credentials: 'include' }),
        fetch('/api/clientes?todos=true', { credentials: 'include' }),
        fetch('/api/vehiculos', { credentials: 'include' }),
        fetch('/api/autopartes?todos=true', { credentials: 'include' }),
        fetch('/api/servicios', { credentials: 'include' }),
        fetch('/api/mecanicos?activo=true', { credentials: 'include' }),
      ])
      const [o, c, v, ap, s, m] = await Promise.all([
        oRes.json(), cRes.json(), vRes.json(), apRes.json(), sRes.json(), mRes.json(),
      ])
      setOrdenes(Array.isArray(o) ? o : (o?.data || []))
      setClientes(Array.isArray(c) ? c : (c?.data || []))
      setVehiculos(Array.isArray(v) ? v : (v?.data || []))
      setAutopartes(Array.isArray(ap) ? ap : (ap?.data || []))
      setServicios(Array.isArray(s) ? s : (s?.data || []))
      setMecanicos(Array.isArray(m) ? m : (m?.data || []))
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  // ── Form helpers ──────────────────────────────────────────────────────────

  const openNew = () => {
    setEditingId(null)
    setForm(emptyForm)
    setRepuestos([])
    setServiciosLinea([])
    setShowForm(true)
  }

  const openEdit = (o: Orden) => {
    setEditingId(o.id)
    setForm({
      numeroOrden: o.numeroOrden,
      motivoIngreso: o.motivoIngreso,
      observaciones: o.observaciones || '',
      fechaEstimada: o.fechaEstimada ? o.fechaEstimada.split('T')[0] : '',
      clienteId: o.cliente.id,
      vehiculoId: o.vehiculo.id,
      mecanicoId: o.mecanico?.id || '',
    })
    setRepuestos(o.repuestos.map(r => ({
      id: r.autoParteId,
      cantidad: String(r.cantidad),
      precioUsado: String(r.precioUnitario),
    })))
    setServiciosLinea(o.servicios.map(s => ({
      id: s.servicioId,
      cantidad: String(s.cantidad),
      precioUsado: String(s.precioUnitario),
    })))
    setShowForm(true)
  }

  const closeForm = () => { setShowForm(false); setEditingId(null) }

  // ── Line item helpers ──────────────────────────────────────────────────────

  const addRepuesto = () => setRepuestos(r => [...r, { id: '', cantidad: '1', precioUsado: '' }])
  const removeRepuesto = (i: number) => setRepuestos(r => r.filter((_, j) => j !== i))
  const updateRepuesto = (i: number, field: keyof LineItem, val: string) => {
    setRepuestos(prev => {
      const next = [...prev]
      next[i] = { ...next[i], [field]: val }
      if (field === 'id') {
        const ap = autopartes.find(a => a.id === val)
        if (ap) next[i].precioUsado = String(ap.precioVenta)
      }
      return next
    })
  }

  const addServicio = () => setServiciosLinea(s => [...s, { id: '', cantidad: '1', precioUsado: '' }])
  const removeServicio = (i: number) => setServiciosLinea(s => s.filter((_, j) => j !== i))
  const updateServicio = (i: number, field: keyof LineItem, val: string) => {
    setServiciosLinea(prev => {
      const next = [...prev]
      next[i] = { ...next[i], [field]: val }
      if (field === 'id') {
        const sv = servicios.find(s => s.id === val)
        if (sv) next[i].precioUsado = String(sv.precio)
      }
      return next
    })
  }

  // ── Crear cliente inline ──────────────────────────────────────────────────

  const crearCliente = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nuevoClienteForm.nombre) { toast.error('El nombre es requerido'); return }
    setSavingCliente(true)
    try {
      const res = await fetch('/api/clientes', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nuevoClienteForm),
      })
      const data = await res.json()
      if (res.ok) {
        setClientes(prev => [...prev, data])
        setForm(f => ({ ...f, clienteId: data.id, vehiculoId: '' }))
        setShowNuevoCliente(false)
        setNuevoClienteForm({ nombre: '', apellido: '', telefono: '', email: '', numeroDocumento: '' })
        toast.success('Cliente creado', `${data.nombre} ${data.apellido || ''}`)
      } else {
        toast.error('Error', data.error)
      }
    } catch { toast.error('Error de conexión') }
    finally { setSavingCliente(false) }
  }

  // ── Crear vehículo inline ─────────────────────────────────────────────────

  const crearVehiculo = async (e: React.FormEvent) => {
    e.preventDefault()
    const cid = nuevoVehiculoForm.clienteId || form.clienteId
    if (!nuevoVehiculoForm.marca || !nuevoVehiculoForm.modelo || !nuevoVehiculoForm.placa || !cid) {
      toast.error('Marca, modelo, placa y cliente son requeridos'); return
    }
    setSavingVehiculo(true)
    try {
      const res = await fetch('/api/vehiculos', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...nuevoVehiculoForm, clienteId: cid, anio: nuevoVehiculoForm.anio ? parseInt(nuevoVehiculoForm.anio) : null }),
      })
      const data = await res.json()
      if (res.ok) {
        setVehiculos(prev => [...prev, data])
        setForm(f => ({ ...f, vehiculoId: data.id, clienteId: cid }))
        setShowNuevoVehiculo(false)
        setNuevoVehiculoForm({ marca: '', modelo: '', anio: '', placa: '', color: '', clienteId: '' })
        toast.success('Vehículo creado', `${data.marca} ${data.modelo} · ${data.placa}`)
      } else {
        toast.error('Error', data.error)
      }
    } catch { toast.error('Error de conexión') }
    finally { setSavingVehiculo(false) }
  }

  // ── Submit ────────────────────────────────────────────────────────────────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const url = editingId ? `/api/ordenes/${editingId}` : '/api/ordenes'
      const method = editingId ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method, credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          repuestos: repuestos.filter(r => r.id).map(r => ({
            autoParteId: r.id,
            cantidad: parseInt(r.cantidad),
            precioUnitario: parseFloat(r.precioUsado),
          })),
          servicios: serviciosLinea.filter(s => s.id).map(s => ({
            servicioId: s.id,
            cantidad: parseInt(s.cantidad),
            precioUnitario: parseFloat(s.precioUsado),
          })),
        }),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(editingId ? 'Orden actualizada' : 'Orden creada', `#${form.numeroOrden}`)
        closeForm()
        fetchAll()
      } else {
        toast.error('Error', data.error)
      }
    } catch {
      toast.error('Error de conexión')
    } finally { setSaving(false) }
  }

  // ── Estado inline ─────────────────────────────────────────────────────────

  const updateEstado = async (id: string, estado: string) => {
    try {
      const res = await fetch(`/api/ordenes/${id}`, {
        method: 'PUT', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          estado,
          ...(estado === 'COMPLETADO' ? { fechaCompletada: new Date().toISOString() } : {}),
          ...(estado === 'ENTREGADO' ? { fechaCompletada: new Date().toISOString() } : {}),
        }),
      })
      if (res.ok) {
        toast.success('Estado actualizado')
        fetchAll()
      }
    } catch { toast.error('Error de conexión') }
  }

  // ── Delete ────────────────────────────────────────────────────────────────

  const handleDelete = async (o: Orden) => {
    if (!confirm(`¿Cancelar orden #${o.numeroOrden}?`)) return
    try {
      const res = await fetch(`/api/ordenes/${o.id}`, { method: 'DELETE', credentials: 'include' })
      const data = await res.json()
      if (res.ok) { toast.success('Orden cancelada'); fetchAll() }
      else toast.error('Error', data.error)
    } catch { toast.error('Error de conexión') }
  }

  // ── Filters ────────────────────────────────────────────────────────────────

  const filtradas = ordenes.filter(o => {
    const q = busqueda.toLowerCase()
    const matchQ = !q || o.numeroOrden.toLowerCase().includes(q) ||
      `${o.cliente.nombre} ${o.cliente.apellido}`.toLowerCase().includes(q) ||
      o.vehiculo.placa.toLowerCase().includes(q)
    const matchE = !filtroEstado || o.estado === filtroEstado
    return matchQ && matchE
  })

  // ── Vehiculos filtered by client ──────────────────────────────────────────

  const vehiculosCliente = form.clienteId
    ? vehiculos.filter(v => v.clienteId === form.clienteId)
    : vehiculos

  // ── KPIs ──────────────────────────────────────────────────────────────────

  const enProceso = ordenes.filter(o => ['EN_PROCESO', 'EN_DIAGNOSTICO', 'APROBADO', 'EN_ESPERA_REPUESTOS'].includes(o.estado)).length
  const completadas = ordenes.filter(o => o.estado === 'COMPLETADO' || o.estado === 'ENTREGADO').length
  const totalMO = ordenes.reduce((s, o) => s + o.total, 0)

  const ESTADOS_ACTIVOS = ['RECEPCIONADO', 'EN_DIAGNOSTICO', 'PRESUPUESTADO', 'APROBADO', 'EN_PROCESO', 'EN_ESPERA_REPUESTOS']
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  const isVencida = (o: Orden) =>
    o.fechaEstimada != null &&
    ESTADOS_ACTIVOS.includes(o.estado) &&
    new Date(o.fechaEstimada) < hoy
  const vencidas = ordenes.filter(isVencida).length

  return (
    <AuthGuard>
      <div className="p-6 lg:p-8 space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Órdenes de Trabajo</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {ordenes.length} total · {enProceso} en curso
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => exportToExcel(ordenes, EXCEL_COLUMNS.ordenes, 'ordenes')}>
              <FileDown className="h-4 w-4 mr-2" /> Excel
            </Button>
            <Button onClick={openNew}>
              <Plus className="h-4 w-4 mr-2" /> Nueva orden
            </Button>
          </div>
        </div>

        {/* Banner de alerta: órdenes vencidas */}
        {vencidas > 0 && (
          <div className="flex items-center gap-3 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
            <AlertTriangle className="h-5 w-5 text-red-500 shrink-0" />
            <p className="text-sm text-red-700 dark:text-red-400 font-medium">
              {vencidas === 1
                ? '1 orden tiene la fecha estimada vencida y aún no está completada'
                : `${vencidas} órdenes tienen la fecha estimada vencida y aún no están completadas`}
            </p>
            <button
              onClick={() => setFiltroEstado('')}
              className="ml-auto text-xs text-red-600 dark:text-red-400 hover:underline shrink-0"
            >
              Ver todas
            </button>
          </div>
        )}

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total', value: ordenes.length },
            { label: 'En proceso', value: enProceso },
            { label: 'Completadas', value: completadas },
            { label: 'Total facturado', value: `$${totalMO.toLocaleString('es', { minimumFractionDigits: 0 })}` },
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
            <Input placeholder="Buscar por número, cliente, placa..." className="pl-9"
              value={busqueda} onChange={e => setBusqueda(e.target.value)} />
          </div>
          <select
            className="border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            value={filtroEstado} onChange={e => setFiltroEstado(e.target.value)}
          >
            <option value="">Todos los estados</option>
            {Object.entries(ESTADOS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>

        {/* Modal formulario */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 overflow-y-auto">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-2xl my-4">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800 sticky top-0 bg-white dark:bg-gray-900 rounded-t-2xl z-10">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  {editingId ? 'Editar orden' : 'Nueva orden de trabajo'}
                </h2>
                <button onClick={closeForm} className="text-gray-400 hover:text-gray-600 p-1">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-5">
                {/* Número y fecha */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">N° Orden *</label>
                    <Input value={form.numeroOrden} onChange={e => setForm(f => ({ ...f, numeroOrden: e.target.value }))} required placeholder="ORD-001" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fecha estimada</label>
                    <Input type="date" value={form.fechaEstimada} onChange={e => setForm(f => ({ ...f, fechaEstimada: e.target.value }))} />
                  </div>
                </div>

                {/* Cliente y vehículo */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Cliente *</label>
                      <button type="button" onClick={() => setShowNuevoCliente(true)}
                        className="text-xs text-primary hover:underline flex items-center gap-0.5">
                        <Plus className="h-3 w-3" /> Nuevo
                      </button>
                    </div>
                    <select
                      className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                      value={form.clienteId} required
                      onChange={e => setForm(f => ({ ...f, clienteId: e.target.value, vehiculoId: '' }))}
                    >
                      <option value="">Seleccionar...</option>
                      {clientes.map(c => <option key={c.id} value={c.id}>{c.nombre} {c.apellido}</option>)}
                    </select>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Vehículo *</label>
                      <button type="button" onClick={() => { setNuevoVehiculoForm(f => ({ ...f, clienteId: form.clienteId })); setShowNuevoVehiculo(true) }}
                        className="text-xs text-primary hover:underline flex items-center gap-0.5">
                        <Plus className="h-3 w-3" /> Nuevo
                      </button>
                    </div>
                    <select
                      className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                      value={form.vehiculoId} required
                      onChange={e => setForm(f => ({ ...f, vehiculoId: e.target.value }))}
                    >
                      <option value="">Seleccionar...</option>
                      {vehiculosCliente.map(v => (
                        <option key={v.id} value={v.id}>{v.marca} {v.modelo} – {v.placa}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Mecánico */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Mecánico asignado</label>
                  <select
                    className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    value={form.mecanicoId}
                    onChange={e => setForm(f => ({ ...f, mecanicoId: e.target.value }))}
                  >
                    <option value="">Sin asignar</option>
                    {mecanicos.map(m => (
                      <option key={m.id} value={m.id}>
                        {m.nombre} {m.apellido}{m.especialidad ? ` — ${m.especialidad}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Motivo de ingreso */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Motivo de ingreso *</label>
                  <textarea
                    className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white resize-none"
                    rows={3} required value={form.motivoIngreso}
                    onChange={e => setForm(f => ({ ...f, motivoIngreso: e.target.value }))}
                    placeholder="Describe el motivo de ingreso del vehículo..."
                  />
                </div>

                {/* Repuestos */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Repuestos / Autopartes</label>
                    <button type="button" onClick={addRepuesto}
                      className="text-xs text-primary hover:underline flex items-center gap-1">
                      <Plus className="h-3 w-3" /> Agregar
                    </button>
                  </div>
                  <div className="space-y-2">
                    {repuestos.map((r, i) => (
                      <div key={i} className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-6">
                          <select
                            className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-2 py-1.5 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                            value={r.id} onChange={e => updateRepuesto(i, 'id', e.target.value)} required
                          >
                            <option value="">Seleccionar...</option>
                            {autopartes.filter(ap => ap.cantidad > 0 || ap.id === r.id).map(ap => (
                              <option key={ap.id} value={ap.id}>{ap.nombre} (stock: {ap.cantidad})</option>
                            ))}
                          </select>
                        </div>
                        <Input type="number" min="1" placeholder="Cant" value={r.cantidad}
                          onChange={e => updateRepuesto(i, 'cantidad', e.target.value)}
                          className="col-span-2 h-8 text-xs" />
                        <Input type="number" min="0" step="0.01" placeholder="Precio" value={r.precioUsado}
                          onChange={e => updateRepuesto(i, 'precioUsado', e.target.value)}
                          className="col-span-3 h-8 text-xs" />
                        <button type="button" onClick={() => removeRepuesto(i)}
                          className="col-span-1 text-red-400 hover:text-red-600 flex justify-center">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Servicios */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Servicios adicionales</label>
                    <button type="button" onClick={addServicio}
                      className="text-xs text-primary hover:underline flex items-center gap-1">
                      <Plus className="h-3 w-3" /> Agregar
                    </button>
                  </div>
                  <div className="space-y-2">
                    {serviciosLinea.map((s, i) => (
                      <div key={i} className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-6">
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
                        <Input type="number" min="0" step="0.01" placeholder="Precio" value={s.precioUsado}
                          onChange={e => updateServicio(i, 'precioUsado', e.target.value)}
                          className="col-span-3 h-8 text-xs" />
                        <button type="button" onClick={() => removeServicio(i)}
                          className="col-span-1 text-red-400 hover:text-red-600 flex justify-center">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Observaciones */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Observaciones</label>
                  <textarea
                    className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white resize-none"
                    rows={2} value={form.observaciones}
                    onChange={e => setForm(f => ({ ...f, observaciones: e.target.value }))}
                    placeholder="Observaciones adicionales..."
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <Button type="button" variant="outline" className="flex-1" onClick={closeForm}>Cancelar</Button>
                  <Button type="submit" className="flex-1" disabled={saving}>
                    {saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Crear orden'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Lista de órdenes */}
        <div className="space-y-3">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-gray-400">Cargando...</div>
          ) : filtradas.length === 0 ? (
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 flex flex-col items-center justify-center py-16">
              <FileText className="h-12 w-12 text-gray-300 mb-3" />
              <p className="text-gray-500">No hay órdenes registradas</p>
              <Button onClick={openNew} className="mt-3" size="sm">Crear primera orden</Button>
            </div>
          ) : (
            filtradas.map(orden => {
              const estadoInfo = ESTADOS[orden.estado] || { label: orden.estado, variant: 'default' as const }
              const isExpanded = expandedId === orden.id
              const ordenVencida = isVencida(orden)
              return (
                <div key={orden.id} className={`bg-white dark:bg-gray-900 rounded-xl border overflow-hidden ${ordenVencida ? 'border-red-300 dark:border-red-700' : 'border-gray-200 dark:border-gray-800'}`}>
                  {/* Cabecera de la orden */}
                  <div className="flex items-center gap-4 px-5 py-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="font-bold text-gray-900 dark:text-white text-base">#{orden.numeroOrden}</span>
                        <Badge variant={estadoInfo.variant}>{estadoInfo.label}</Badge>
                        {ordenVencida && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-2 py-0.5 rounded-full">
                            <AlertTriangle className="h-3 w-3" /> Vencida
                          </span>
                        )}
                        <span className="text-xs text-gray-400">
                          {new Date(orden.fechaIngreso).toLocaleDateString('es')}
                        </span>
                        {orden.fechaEstimada && (
                          <span className={`text-xs ${ordenVencida ? 'text-red-500 font-medium' : 'text-gray-400'}`}>
                            Est: {new Date(orden.fechaEstimada).toLocaleDateString('es')}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-1 text-sm text-gray-600 dark:text-gray-400">
                        <span className="flex items-center gap-1">
                          <User className="h-3.5 w-3.5" />
                          {orden.cliente.nombre} {orden.cliente.apellido}
                        </span>
                        <span className="flex items-center gap-1">
                          <CarIcon className="h-3.5 w-3.5" />
                          {orden.vehiculo.marca} {orden.vehiculo.modelo} · {orden.vehiculo.placa}
                        </span>
                        {orden.mecanico && (
                          <span className="flex items-center gap-1">
                            <Wrench className="h-3.5 w-3.5" />
                            {orden.mecanico.nombre} {orden.mecanico.apellido}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Total + acciones */}
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-lg font-bold text-gray-900 dark:text-white">
                        ${orden.total.toLocaleString('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                      <button onClick={() => setExpandedId(isExpanded ? null : orden.id)}
                        className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
                        <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                      </button>
                      <button onClick={() => setReciboOrden({
                        tipo: 'orden',
                        numeroOrden: orden.numeroOrden,
                        fechaIngreso: orden.fechaIngreso,
                        fechaEstimada: orden.fechaEstimada,
                        estado: estadoInfo.label,
                        cliente: orden.cliente,
                        vehiculo: orden.vehiculo,
                        mecanico: orden.mecanico,
                        motivoIngreso: orden.motivoIngreso,
                        observaciones: orden.observaciones,
                        repuestos: orden.repuestos,
                        servicios: orden.servicios,
                        subtotalRepuestos: orden.subtotalRepuestos,
                        subtotalServicios: orden.subtotalServicios,
                        total: orden.total,
                      })}
                        className="p-1.5 text-gray-400 hover:text-primary rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
                        title="Imprimir recibo">
                        <Printer className="h-4 w-4" />
                      </button>
                      <button onClick={() => openEdit(orden)}
                        className="p-1.5 text-gray-400 hover:text-primary rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleDelete(orden)}
                        className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Detalle expandible */}
                  {isExpanded && (
                    <div className="border-t border-gray-100 dark:border-gray-800 px-5 py-4 space-y-4 bg-gray-50 dark:bg-gray-800/30">
                      {/* Motivo */}
                      <div>
                        <p className="text-xs font-medium text-gray-500 mb-1">Motivo de ingreso</p>
                        <p className="text-sm text-gray-700 dark:text-gray-300">{orden.motivoIngreso}</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Repuestos */}
                        {orden.repuestos.length > 0 && (
                          <div>
                            <p className="text-xs font-medium text-gray-500 mb-2 flex items-center gap-1">
                              <Package className="h-3.5 w-3.5" /> Repuestos
                            </p>
                            <div className="space-y-1">
                              {orden.repuestos.map((r, i) => (
                                <div key={i} className="flex justify-between text-sm">
                                  <span className="text-gray-700 dark:text-gray-300">{r.autoParte.nombre} ×{r.cantidad}</span>
                                  <span className="font-medium text-gray-900 dark:text-white">
                                    ${(r.precioUnitario * r.cantidad).toFixed(2)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Servicios */}
                        {orden.servicios.length > 0 && (
                          <div>
                            <p className="text-xs font-medium text-gray-500 mb-2 flex items-center gap-1">
                              <Wrench className="h-3.5 w-3.5" /> Servicios
                            </p>
                            <div className="space-y-1">
                              {orden.servicios.map((s, i) => (
                                <div key={i} className="flex justify-between text-sm">
                                  <span className="text-gray-700 dark:text-gray-300">{s.servicio.nombre} ×{s.cantidad}</span>
                                  <span className="font-medium text-gray-900 dark:text-white">
                                    ${(s.precioUnitario * s.cantidad).toFixed(2)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Totales */}
                      <div className="border-t border-gray-200 dark:border-gray-700 pt-3 space-y-1">
                        {orden.subtotalRepuestos > 0 && (
                          <div className="flex justify-between text-sm text-gray-500">
                            <span>Repuestos</span><span>${orden.subtotalRepuestos.toFixed(2)}</span>
                          </div>
                        )}
                        {orden.subtotalServicios > 0 && (
                          <div className="flex justify-between text-sm text-gray-500">
                            <span>Servicios</span><span>${orden.subtotalServicios.toFixed(2)}</span>
                          </div>
                        )}
                        <div className="flex justify-between font-bold text-base text-gray-900 dark:text-white pt-1">
                          <span>Total</span><span>${orden.total.toFixed(2)}</span>
                        </div>
                      </div>

                      {/* Cambiar estado */}
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-gray-500">Cambiar estado:</span>
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(ESTADOS).map(([k, v]) => (
                            <button
                              key={k}
                              onClick={() => updateEstado(orden.id, k)}
                              disabled={orden.estado === k}
                              className={`text-xs px-2.5 py-1 rounded-full border transition-colors
                                ${orden.estado === k
                                  ? 'bg-gray-200 dark:bg-gray-700 text-gray-500 border-transparent cursor-default'
                                  : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:border-primary hover:text-primary'
                                }`}
                            >
                              {v.label}
                            </button>
                          ))}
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
      {reciboOrden && (
        <ReciboModal data={reciboOrden} onClose={() => setReciboOrden(null)} />
      )}

      {/* Modal: Nuevo cliente inline */}
      {showNuevoCliente && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <User className="h-4 w-4 text-primary" /> Nuevo cliente
              </h3>
              <button onClick={() => setShowNuevoCliente(false)} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={crearCliente} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Nombre *</label>
                  <Input value={nuevoClienteForm.nombre} onChange={e => setNuevoClienteForm(f => ({ ...f, nombre: e.target.value }))} required placeholder="Juan" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Apellido</label>
                  <Input value={nuevoClienteForm.apellido} onChange={e => setNuevoClienteForm(f => ({ ...f, apellido: e.target.value }))} placeholder="Pérez" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Teléfono</label>
                  <Input value={nuevoClienteForm.telefono} onChange={e => setNuevoClienteForm(f => ({ ...f, telefono: e.target.value }))} placeholder="+54 9 ..." />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Documento</label>
                  <Input value={nuevoClienteForm.numeroDocumento} onChange={e => setNuevoClienteForm(f => ({ ...f, numeroDocumento: e.target.value }))} placeholder="DNI / RUC" />
                </div>
                <div className="col-span-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Email</label>
                  <Input type="email" value={nuevoClienteForm.email} onChange={e => setNuevoClienteForm(f => ({ ...f, email: e.target.value }))} placeholder="email@ejemplo.com" />
                </div>
              </div>
              <div className="flex gap-3 pt-1">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setShowNuevoCliente(false)}>Cancelar</Button>
                <Button type="submit" className="flex-1" disabled={savingCliente}>
                  {savingCliente ? 'Creando...' : 'Crear cliente'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Nuevo vehículo inline */}
      {showNuevoVehiculo && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <CarIcon className="h-4 w-4 text-primary" /> Nuevo vehículo
              </h3>
              <button onClick={() => setShowNuevoVehiculo(false)} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={crearVehiculo} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Marca *</label>
                  <Input value={nuevoVehiculoForm.marca} onChange={e => setNuevoVehiculoForm(f => ({ ...f, marca: e.target.value }))} required placeholder="Toyota" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Modelo *</label>
                  <Input value={nuevoVehiculoForm.modelo} onChange={e => setNuevoVehiculoForm(f => ({ ...f, modelo: e.target.value }))} required placeholder="Corolla" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Placa *</label>
                  <Input value={nuevoVehiculoForm.placa} onChange={e => setNuevoVehiculoForm(f => ({ ...f, placa: e.target.value.toUpperCase() }))} required placeholder="ABC-123" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Año</label>
                  <Input type="number" min="1900" max={new Date().getFullYear() + 1} value={nuevoVehiculoForm.anio} onChange={e => setNuevoVehiculoForm(f => ({ ...f, anio: e.target.value }))} placeholder="2020" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Color</label>
                  <Input value={nuevoVehiculoForm.color} onChange={e => setNuevoVehiculoForm(f => ({ ...f, color: e.target.value }))} placeholder="Blanco" />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 block">Cliente *</label>
                  <select
                    className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    value={nuevoVehiculoForm.clienteId || form.clienteId}
                    onChange={e => setNuevoVehiculoForm(f => ({ ...f, clienteId: e.target.value }))}
                    required
                  >
                    <option value="">Seleccionar...</option>
                    {clientes.map(c => <option key={c.id} value={c.id}>{c.nombre} {c.apellido}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex gap-3 pt-1">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setShowNuevoVehiculo(false)}>Cancelar</Button>
                <Button type="submit" className="flex-1" disabled={savingVehiculo}>
                  {savingVehiculo ? 'Creando...' : 'Crear vehículo'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AuthGuard>
  )
}
