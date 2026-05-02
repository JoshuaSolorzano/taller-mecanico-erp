'use client'

import { useEffect, useState } from 'react'
import { Wrench, Plus, Edit2, Trash2, Search, Phone, Mail, Award, X, CheckCircle, BarChart2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { AuthGuard } from '@/components/auth/auth-guard'
import { useToast } from '@/components/ui/toast'

interface Mecanico {
  id: string
  nombre: string
  apellido: string
  numeroDocumento?: string
  telefono?: string
  email?: string
  especialidad?: string
  fechaIngreso?: string
  salario?: number
  activo: boolean
  _count?: { ordenes: number }
}

interface OrdenActiva {
  id: string
  numeroOrden: string
  estado: string
  motivoIngreso: string
  fechaEstimada?: string
  vehiculo: { marca: string; modelo: string; placa: string }
  cliente: { nombre: string; apellido: string }
}

interface CargaTrabajo {
  mecanicoId: string
  nombre: string
  apellido: string
  especialidad?: string
  activo: boolean
  ordenesActivas: OrdenActiva[]
}

const ESPECIALIDADES = [
  'Mecánica general',
  'Motor y transmisión',
  'Sistema eléctrico',
  'Frenos y suspensión',
  'Aire acondicionado',
  'Diagnóstico electrónico',
  'Llantas y alineación',
  'Carrocería y pintura',
  'Motocicletas',
  'Otro',
]

const emptyForm = {
  nombre: '', apellido: '', numeroDocumento: '', telefono: '',
  email: '', especialidad: '', fechaIngreso: '', salario: '',
}

const ESTADOS_ACTIVOS_ORDEN = ['RECEPCIONADO', 'EN_DIAGNOSTICO', 'PRESUPUESTADO', 'APROBADO', 'EN_PROCESO', 'EN_ESPERA_REPUESTOS']
const ESTADOS_LABEL: Record<string, string> = {
  RECEPCIONADO: 'Recepcionado', EN_DIAGNOSTICO: 'En diagnóstico', PRESUPUESTADO: 'Presupuestado',
  APROBADO: 'Aprobado', EN_PROCESO: 'En proceso', EN_ESPERA_REPUESTOS: 'Espera repuestos',
}

export default function MecanicosPage() {
  const toast = useToast()
  const [mecanicos, setMecanicos] = useState<Mecanico[]>([])
  const [cargaTrabajo, setCargaTrabajo] = useState<CargaTrabajo[]>([])
  const [loading, setLoading] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [showCarga, setShowCarga] = useState(false)

  useEffect(() => { fetchMecanicos() }, [])

  const fetchMecanicos = async () => {
    setLoading(true)
    try {
      const [mRes, oRes] = await Promise.all([
        fetch('/api/mecanicos', { credentials: 'include' }),
        fetch('/api/ordenes?limit=200', { credentials: 'include' }),
      ])
      const mData = mRes.ok ? await mRes.json() : []
      const oData = oRes.ok ? await oRes.json() : []
      const mecsList: Mecanico[] = Array.isArray(mData) ? mData : []
      const rawOrdenes = Array.isArray(oData) ? oData : (oData?.data || [])
      const ordenesList: Array<OrdenActiva & { mecanicoId?: string; estado: string }> = rawOrdenes

      setMecanicos(mecsList)

      // Construir mapa de carga: solo órdenes activas con mecánico asignado
      const ordenesActivas = ordenesList.filter(o => ESTADOS_ACTIVOS_ORDEN.includes(o.estado))
      const mapaOrdenes: Record<string, OrdenActiva[]> = {}
      for (const o of ordenesActivas) {
        const mid = (o as any).mecanicoId
        if (mid) {
          if (!mapaOrdenes[mid]) mapaOrdenes[mid] = []
          mapaOrdenes[mid].push(o)
        }
      }

      const carga: CargaTrabajo[] = mecsList
        .filter(m => m.activo)
        .map(m => ({
          mecanicoId: m.id,
          nombre: m.nombre,
          apellido: m.apellido,
          especialidad: m.especialidad,
          activo: m.activo,
          ordenesActivas: mapaOrdenes[m.id] || [],
        }))
        .sort((a, b) => b.ordenesActivas.length - a.ordenesActivas.length)

      setCargaTrabajo(carga)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  const openNew = () => {
    setEditingId(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  const openEdit = (m: Mecanico) => {
    setEditingId(m.id)
    setForm({
      nombre: m.nombre,
      apellido: m.apellido,
      numeroDocumento: m.numeroDocumento || '',
      telefono: m.telefono || '',
      email: m.email || '',
      especialidad: m.especialidad || '',
      fechaIngreso: m.fechaIngreso ? m.fechaIngreso.split('T')[0] : '',
      salario: m.salario ? String(m.salario) : '',
    })
    setShowForm(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const url = editingId ? `/api/mecanicos/${editingId}` : '/api/mecanicos'
      const method = editingId ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method, credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(editingId ? 'Mecánico actualizado' : 'Mecánico registrado', `${form.nombre} ${form.apellido}`)
        setShowForm(false)
        fetchMecanicos()
      } else {
        toast.error('Error', data.error)
      }
    } catch (e) {
      toast.error('Error de conexión')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (m: Mecanico) => {
    if (!confirm(`¿Desactivar a ${m.nombre} ${m.apellido}?`)) return
    try {
      const res = await fetch(`/api/mecanicos/${m.id}`, { method: 'DELETE', credentials: 'include' })
      const data = await res.json()
      if (res.ok) {
        toast.success('Mecánico desactivado')
        fetchMecanicos()
      } else {
        toast.error('Error', data.error)
      }
    } catch (e) {
      toast.error('Error de conexión')
    }
  }

  const filtrados = mecanicos.filter(m => {
    const q = busqueda.toLowerCase()
    return !q || m.nombre.toLowerCase().includes(q) || m.apellido.toLowerCase().includes(q) ||
      (m.especialidad || '').toLowerCase().includes(q)
  })

  const activos = mecanicos.filter(m => m.activo).length
  const totalOrdenes = mecanicos.reduce((s, m) => s + (m._count?.ordenes || 0), 0)

  return (
    <AuthGuard>
      <div className="p-6 lg:p-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Mecánicos</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {activos} activo(s) · {totalOrdenes} órdenes asignadas
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowCarga(v => !v)}>
              <BarChart2 className="h-4 w-4 mr-2" />
              {showCarga ? 'Ocultar carga' : 'Ver carga de trabajo'}
            </Button>
            <Button onClick={openNew}>
              <Plus className="h-4 w-4 mr-2" /> Nuevo mecánico
            </Button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total', value: mecanicos.length, color: 'blue' },
            { label: 'Activos', value: activos, color: 'green' },
            { label: 'Con especialidad', value: mecanicos.filter(m => m.especialidad).length, color: 'purple' },
            { label: 'Órdenes totales', value: totalOrdenes, color: 'orange' },
          ].map(k => (
            <div key={k.label} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
              <p className="text-xs text-gray-500 mb-1">{k.label}</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{k.value}</p>
            </div>
          ))}
        </div>

        {/* Búsqueda */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input placeholder="Buscar mecánico..." className="pl-9" value={busqueda} onChange={e => setBusqueda(e.target.value)} />
        </div>

        {/* Modal formulario */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  {editingId ? 'Editar mecánico' : 'Nuevo mecánico'}
                </h2>
                <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 p-1">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre *</label>
                    <Input value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Apellido *</label>
                    <Input value={form.apellido} onChange={e => setForm(f => ({ ...f, apellido: e.target.value }))} required />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">N° Documento</label>
                    <Input value={form.numeroDocumento} onChange={e => setForm(f => ({ ...f, numeroDocumento: e.target.value }))} placeholder="DNI / Cédula" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Teléfono</label>
                    <Input value={form.telefono} onChange={e => setForm(f => ({ ...f, telefono: e.target.value }))} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                  <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Especialidad</label>
                  <select
                    className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    value={form.especialidad}
                    onChange={e => setForm(f => ({ ...f, especialidad: e.target.value }))}
                  >
                    <option value="">Sin especificar</option>
                    {ESPECIALIDADES.map(e => <option key={e} value={e}>{e}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fecha de ingreso</label>
                    <Input type="date" value={form.fechaIngreso} onChange={e => setForm(f => ({ ...f, fechaIngreso: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Salario</label>
                    <Input type="number" min="0" step="0.01" value={form.salario} onChange={e => setForm(f => ({ ...f, salario: e.target.value }))} placeholder="0.00" />
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <Button type="button" variant="outline" className="flex-1" onClick={() => setShowForm(false)}>Cancelar</Button>
                  <Button type="submit" className="flex-1" disabled={saving}>
                    {saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Registrar'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Tabla */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-gray-400">Cargando...</div>
          ) : filtrados.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Wrench className="h-12 w-12 text-gray-300 mb-3" />
              <p className="text-gray-500">No hay mecánicos registrados</p>
              <Button onClick={openNew} className="mt-3" size="sm">Registrar primero</Button>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Mecánico</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400 hidden md:table-cell">Contacto</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400 hidden lg:table-cell">Especialidad</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Órdenes</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Estado</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filtrados.map(m => (
                  <tr key={m.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center shrink-0">
                          <span className="text-sm font-semibold text-primary">{m.nombre[0]}{m.apellido[0]}</span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{m.nombre} {m.apellido}</p>
                          {m.numeroDocumento && <p className="text-xs text-gray-400">Doc: {m.numeroDocumento}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <div className="space-y-0.5">
                        {m.telefono && <p className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400"><Phone className="h-3 w-3" />{m.telefono}</p>}
                        {m.email && <p className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400"><Mail className="h-3 w-3" />{m.email}</p>}
                        {!m.telefono && !m.email && <span className="text-xs text-gray-400">–</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      {m.especialidad ? (
                        <span className="flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300">
                          <Award className="h-3.5 w-3.5 text-primary" />{m.especialidad}
                        </span>
                      ) : <span className="text-gray-400 text-xs">–</span>}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="font-semibold text-gray-900 dark:text-white">{m._count?.ordenes || 0}</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {m.activo ? <Badge variant="success">Activo</Badge> : <Badge variant="outline">Inactivo</Badge>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => openEdit(m)} className="p-1.5 text-gray-400 hover:text-primary rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleDelete(m)} className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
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

      {/* Panel de carga de trabajo */}
      {showCarga && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <BarChart2 className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Carga de trabajo actual</h2>
            <span className="text-xs text-gray-400 ml-1">Órdenes activas por mecánico</span>
          </div>

          {cargaTrabajo.length === 0 ? (
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 flex flex-col items-center justify-center py-10">
              <CheckCircle className="h-10 w-10 text-green-400 mb-2" />
              <p className="text-gray-500">Sin órdenes activas asignadas</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {cargaTrabajo.map(m => {
                const cargaMax = Math.max(...cargaTrabajo.map(x => x.ordenesActivas.length), 1)
                const pct = Math.round((m.ordenesActivas.length / cargaMax) * 100)
                const cargaColor = m.ordenesActivas.length === 0
                  ? 'bg-green-500'
                  : m.ordenesActivas.length <= 2
                    ? 'bg-blue-500'
                    : m.ordenesActivas.length <= 4
                      ? 'bg-yellow-500'
                      : 'bg-red-500'
                return (
                  <div key={m.mecanicoId} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4 space-y-3">
                    {/* Encabezado mecánico */}
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center shrink-0">
                        <span className="text-sm font-semibold text-primary">{m.nombre[0]}{m.apellido[0]}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 dark:text-white truncate">{m.nombre} {m.apellido}</p>
                        {m.especialidad && <p className="text-xs text-gray-400 truncate">{m.especialidad}</p>}
                      </div>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full text-white ${cargaColor}`}>
                        {m.ordenesActivas.length}
                      </span>
                    </div>

                    {/* Barra de carga */}
                    <div className="h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${cargaColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    {/* Lista de órdenes */}
                    {m.ordenesActivas.length === 0 ? (
                      <p className="text-xs text-gray-400 text-center py-1">Sin órdenes activas</p>
                    ) : (
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {m.ordenesActivas.map(o => {
                          const vencida = o.fechaEstimada && new Date(o.fechaEstimada) < new Date()
                          return (
                            <div key={o.id} className={`flex items-start gap-2 p-2 rounded-lg text-xs ${vencida ? 'bg-red-50 dark:bg-red-900/20' : 'bg-gray-50 dark:bg-gray-800/50'}`}>
                              {vencida && <AlertCircle className="h-3.5 w-3.5 text-red-500 shrink-0 mt-0.5" />}
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-gray-900 dark:text-white">#{o.numeroOrden}</p>
                                <p className="text-gray-500 truncate">{o.vehiculo.marca} {o.vehiculo.modelo} · {o.vehiculo.placa}</p>
                                <p className="text-gray-400 truncate">{o.cliente.nombre} {o.cliente.apellido}</p>
                              </div>
                              <span className="shrink-0 text-gray-400">{ESTADOS_LABEL[o.estado] || o.estado}</span>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </AuthGuard>
  )
}
