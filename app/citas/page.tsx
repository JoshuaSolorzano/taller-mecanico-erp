'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  Calendar,
  List,
  Plus,
  Edit2,
  Trash2,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  Clock,
  User,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { AuthGuard } from '@/components/auth/auth-guard'
import { useToast } from '@/components/ui/toast'

// ─── Types ───────────────────────────────────────────────────────────────────

interface CitaCliente { id: string; nombre: string; apellido: string; telefono?: string }
interface CitaVehiculo { id: string; marca: string; modelo: string; placa: string; tipoVehiculo: string }
interface CitaMecanico { id: string; nombre: string; apellido: string }

interface Cita {
  id: string
  numeroCita: string
  fecha: string
  duracion: number
  asunto?: string
  descripcion?: string
  observaciones?: string
  estado: EstadoCita
  cliente: CitaCliente
  vehiculo: CitaVehiculo
  mecanico?: CitaMecanico
}

type EstadoCita = 'PROGRAMADA' | 'CONFIRMADA' | 'REALIZADA' | 'CANCELADA' | 'NO_ASISTIO'

interface ClienteOption { id: string; nombre: string; apellido?: string }
interface MecanicoOption { id: string; nombre: string; apellido: string }
interface VehiculoOption { id: string; marca: string; modelo: string; placa: string }

// ─── Helpers ─────────────────────────────────────────────────────────────────

const ESTADOS: EstadoCita[] = ['PROGRAMADA', 'CONFIRMADA', 'REALIZADA', 'CANCELADA', 'NO_ASISTIO']

const ESTADO_LABELS: Record<EstadoCita, string> = {
  PROGRAMADA: 'Programada',
  CONFIRMADA: 'Confirmada',
  REALIZADA: 'Realizada',
  CANCELADA: 'Cancelada',
  NO_ASISTIO: 'No Asistió',
}

type BadgeVariant = 'default' | 'secondary' | 'success' | 'danger' | 'outline'

const ESTADO_BADGE: Record<EstadoCita, BadgeVariant> = {
  PROGRAMADA: 'default',
  CONFIRMADA: 'secondary',
  REALIZADA: 'success',
  CANCELADA: 'danger',
  NO_ASISTIO: 'outline',
}

const ESTADO_COLOR_CAL: Record<EstadoCita, string> = {
  PROGRAMADA: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200',
  CONFIRMADA: 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-200',
  REALIZADA: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200',
  CANCELADA: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
  NO_ASISTIO: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400',
}

const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

function formatFecha(iso: string) {
  const d = new Date(iso)
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function formatHora(iso: string) {
  const d = new Date(iso)
  return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
}

function toDateInput(iso: string) {
  return new Date(iso).toISOString().split('T')[0]
}

function toTimeInput(iso: string) {
  return new Date(iso).toTimeString().slice(0, 5)
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function CitasPage() {
  const toast = useToast()
  const [vista, setVista] = useState<'lista' | 'calendario'>('lista')
  const [citas, setCitas] = useState<Cita[]>([])
  const [citasMes, setCitasMes] = useState<Cita[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [search, setSearch] = useState('')
  const [filterEstado, setFilterEstado] = useState('')
  const [mesActual, setMesActual] = useState(new Date())

  const [showModal, setShowModal] = useState(false)
  const [editCita, setEditCita] = useState<Cita | null>(null)
  const [prefillFecha, setPrefillFecha] = useState('')

  // Dropdowns
  const [clientes, setClientes] = useState<ClienteOption[]>([])
  const [mecanicos, setMecanicos] = useState<MecanicoOption[]>([])
  const [vehiculosPorCliente, setVehiculosPorCliente] = useState<Record<string, VehiculoOption[]>>({})

  // ── Fetch lista paginada ──
  const fetchCitas = useCallback(async () => {
    setLoading(true)
    try {
      const p = new URLSearchParams({ page: String(page), limit: '20' })
      if (search) p.set('search', search)
      if (filterEstado) p.set('estado', filterEstado)
      const res = await fetch(`/api/citas?${p}`, { credentials: 'include' })
      if (!res.ok) throw new Error('Error al obtener citas')
      const json = await res.json()
      setCitas(Array.isArray(json) ? json : (json.data || []))
      setTotalPages(json.pagination?.totalPages || 1)
    } catch (e: unknown) {
      toast.error((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [page, search, filterEstado, toast])

  // ── Fetch citas del mes para calendario ──
  const fetchCitasMes = useCallback(async () => {
    const year = mesActual.getFullYear()
    const month = mesActual.getMonth()
    const desde = new Date(year, month, 1).toISOString()
    const hasta = new Date(year, month + 1, 0, 23, 59, 59).toISOString()
    try {
      const res = await fetch(`/api/citas?todos=true&fechaDesde=${desde}&fechaHasta=${hasta}`, { credentials: 'include' })
      if (!res.ok) return
      const json = await res.json()
      setCitasMes(Array.isArray(json) ? json : (json.data || []))
    } catch { /* silencioso */ }
  }, [mesActual])

  // ── Fetch dropdowns ──
  const fetchDropdowns = useCallback(async () => {
    const [cRes, mRes] = await Promise.all([
      fetch('/api/clientes?todos=true', { credentials: 'include' }),
      fetch('/api/mecanicos?todos=true', { credentials: 'include' }),
    ])
    if (cRes.ok) {
      const d = await cRes.json()
      setClientes(Array.isArray(d) ? d : (d.data || []))
    }
    if (mRes.ok) {
      const d = await mRes.json()
      setMecanicos(Array.isArray(d) ? d : (d.data || []))
    }
  }, [])

  useEffect(() => { fetchDropdowns() }, [fetchDropdowns])
  useEffect(() => { fetchCitas() }, [fetchCitas])
  useEffect(() => { if (vista === 'calendario') fetchCitasMes() }, [vista, fetchCitasMes])

  const cargarVehiculos = async (clienteId: string) => {
    if (vehiculosPorCliente[clienteId]) return
    const res = await fetch(`/api/vehiculos?clienteId=${clienteId}&todos=true`, { credentials: 'include' })
    if (res.ok) {
      const d = await res.json()
      setVehiculosPorCliente(prev => ({ ...prev, [clienteId]: Array.isArray(d) ? d : (d.data || []) }))
    }
  }

  // ── CRUD ──
  const handleCreate = async (data: CitaFormData) => {
    const res = await fetch('/api/citas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    })
    if (!res.ok) {
      const err = await res.json()
      throw new Error(err.error || 'Error al crear cita')
    }
    toast.success('Cita creada')
    setShowModal(false)
    fetchCitas()
    if (vista === 'calendario') fetchCitasMes()
  }

  const handleUpdate = async (id: string, data: Partial<CitaFormData> & { estado?: EstadoCita }) => {
    const res = await fetch(`/api/citas/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error('Error al actualizar cita')
    toast.success('Cita actualizada')
    setEditCita(null)
    setShowModal(false)
    fetchCitas()
    if (vista === 'calendario') fetchCitasMes()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar esta cita?')) return
    const res = await fetch(`/api/citas/${id}`, { method: 'DELETE', credentials: 'include' })
    if (!res.ok) { toast.error('Error al eliminar'); return }
    toast.success('Cita eliminada')
    fetchCitas()
    if (vista === 'calendario') fetchCitasMes()
  }

  const abrirCrear = (fecha?: string) => {
    setEditCita(null)
    setPrefillFecha(fecha || '')
    setShowModal(true)
  }

  const abrirEditar = (cita: Cita) => {
    setEditCita(cita)
    setPrefillFecha('')
    setShowModal(true)
  }

  // ─── Calendar helpers ─────────────────────────────────────────────────────

  const diasDelMes = () => {
    const year = mesActual.getFullYear()
    const month = mesActual.getMonth()
    const total = new Date(year, month + 1, 0).getDate()
    // día de semana del 1ro (0=dom → convertir a lun=0)
    let primerDia = new Date(year, month, 1).getDay()
    primerDia = primerDia === 0 ? 6 : primerDia - 1
    return { total, primerDia }
  }

  const citasDelDia = (dia: number) => {
    const year = mesActual.getFullYear()
    const month = mesActual.getMonth()
    return citasMes.filter(c => {
      const d = new Date(c.fecha)
      return d.getFullYear() === year && d.getMonth() === month && d.getDate() === dia
    })
  }

  const { total: totalDias, primerDia } = diasDelMes()

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
        <div className="max-w-7xl mx-auto">

          {/* ── Header ── */}
          <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Agenda de Citas</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Gestiona las citas de tu taller</p>
            </div>
            <div className="flex items-center gap-3">
              {/* Toggle vista */}
              <div className="flex rounded-lg border border-gray-300 dark:border-gray-600 overflow-hidden">
                <button
                  onClick={() => setVista('lista')}
                  className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors ${
                    vista === 'lista'
                      ? 'bg-primary text-white'
                      : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  <List className="h-4 w-4" /> Lista
                </button>
                <button
                  onClick={() => setVista('calendario')}
                  className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors ${
                    vista === 'calendario'
                      ? 'bg-primary text-white'
                      : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  <Calendar className="h-4 w-4" /> Calendario
                </button>
              </div>
              <Button onClick={() => abrirCrear()} className="flex items-center gap-2">
                <Plus className="h-4 w-4" /> Nueva Cita
              </Button>
            </div>
          </div>

          {/* ══ VISTA LISTA ══ */}
          {vista === 'lista' && (
            <>
              {/* Filtros */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-4 mb-4 flex flex-wrap gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Buscar cliente, placa o asunto..."
                    value={search}
                    onChange={e => { setSearch(e.target.value); setPage(1) }}
                    className="pl-9"
                  />
                </div>
                <select
                  value={filterEstado}
                  onChange={e => { setFilterEstado(e.target.value); setPage(1) }}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Todos los estados</option>
                  {ESTADOS.map(e => <option key={e} value={e}>{ESTADO_LABELS[e]}</option>)}
                </select>
              </div>

              {/* Tabla */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm overflow-hidden">
                {loading ? (
                  <div className="p-12 text-center text-gray-400">Cargando...</div>
                ) : citas.length === 0 ? (
                  <div className="p-12 text-center">
                    <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No hay citas registradas</p>
                    <Button variant="outline" className="mt-4" onClick={() => abrirCrear()}>
                      <Plus className="h-4 w-4 mr-2" /> Crear primera cita
                    </Button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 dark:bg-gray-700 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        <tr>
                          <th className="px-4 py-3 text-left">Nro.</th>
                          <th className="px-4 py-3 text-left">Cliente</th>
                          <th className="px-4 py-3 text-left">Vehículo</th>
                          <th className="px-4 py-3 text-left">Fecha</th>
                          <th className="px-4 py-3 text-left">Hora</th>
                          <th className="px-4 py-3 text-left">Mecánico</th>
                          <th className="px-4 py-3 text-left">Asunto</th>
                          <th className="px-4 py-3 text-left">Estado</th>
                          <th className="px-4 py-3 text-center">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                        {citas.map(cita => (
                          <tr key={cita.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                            <td className="px-4 py-3 text-sm font-mono font-medium text-gray-900 dark:text-white">{cita.numeroCita}</td>
                            <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                              <div className="flex items-center gap-1.5">
                                <User className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                                {cita.cliente.nombre} {cita.cliente.apellido}
                              </div>
                              {cita.cliente.telefono && <p className="text-xs text-gray-400">{cita.cliente.telefono}</p>}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                              <p className="font-medium">{cita.vehiculo.placa}</p>
                              <p className="text-xs text-gray-400">{cita.vehiculo.marca} {cita.vehiculo.modelo}</p>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">{formatFecha(cita.fecha)}</td>
                            <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                              <div className="flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5 text-gray-400" />
                                {formatHora(cita.fecha)}
                              </div>
                              <p className="text-xs text-gray-400">{cita.duracion} min</p>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                              {cita.mecanico ? `${cita.mecanico.nombre} ${cita.mecanico.apellido}` : <span className="text-gray-400">—</span>}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 max-w-[160px] truncate">
                              {cita.asunto || <span className="text-gray-400">—</span>}
                            </td>
                            <td className="px-4 py-3">
                              <Badge variant={ESTADO_BADGE[cita.estado]}>{ESTADO_LABELS[cita.estado]}</Badge>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <div className="flex items-center justify-center gap-2">
                                <button onClick={() => abrirEditar(cita)} className="text-blue-500 hover:text-blue-700 p-1 rounded" title="Editar">
                                  <Edit2 className="h-4 w-4" />
                                </button>
                                <button onClick={() => handleDelete(cita.id)} className="text-red-500 hover:text-red-700 p-1 rounded" title="Eliminar">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Paginación */}
              {totalPages > 1 && (
                <div className="mt-4 flex justify-center gap-1">
                  <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1.5 rounded border text-sm disabled:opacity-40 dark:border-gray-600 dark:text-gray-300">‹</button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
                    <button
                      key={n}
                      onClick={() => setPage(n)}
                      className={`px-3 py-1.5 rounded border text-sm ${n === page ? 'bg-primary text-white border-primary' : 'dark:border-gray-600 dark:text-gray-300'}`}
                    >{n}</button>
                  ))}
                  <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="px-3 py-1.5 rounded border text-sm disabled:opacity-40 dark:border-gray-600 dark:text-gray-300">›</button>
                </div>
              )}
            </>
          )}

          {/* ══ VISTA CALENDARIO ══ */}
          {vista === 'calendario' && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm overflow-hidden">
              {/* Nav mes */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                <button
                  onClick={() => setMesActual(new Date(mesActual.getFullYear(), mesActual.getMonth() - 1, 1))}
                  className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  {MESES[mesActual.getMonth()]} {mesActual.getFullYear()}
                </h2>
                <button
                  onClick={() => setMesActual(new Date(mesActual.getFullYear(), mesActual.getMonth() + 1, 1))}
                  className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              {/* Leyenda */}
              <div className="flex flex-wrap gap-3 px-6 py-2 border-b border-gray-100 dark:border-gray-700">
                {ESTADOS.map(e => (
                  <span key={e} className={`text-xs px-2 py-0.5 rounded-full font-medium ${ESTADO_COLOR_CAL[e]}`}>
                    {ESTADO_LABELS[e]}
                  </span>
                ))}
              </div>

              {/* Grid días de semana */}
              <div className="grid grid-cols-7 border-b border-gray-200 dark:border-gray-700">
                {DIAS.map(d => (
                  <div key={d} className="py-2 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                    {d}
                  </div>
                ))}
              </div>

              {/* Grid días */}
              <div className="grid grid-cols-7 auto-rows-[minmax(100px,auto)]">
                {/* Celdas vacías al inicio */}
                {Array.from({ length: primerDia }).map((_, i) => (
                  <div key={`empty-${i}`} className="border-r border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50" />
                ))}

                {/* Días del mes */}
                {Array.from({ length: totalDias }, (_, i) => i + 1).map(dia => {
                  const citasDia = citasDelDia(dia)
                  const today = new Date()
                  const isToday = today.getDate() === dia &&
                    today.getMonth() === mesActual.getMonth() &&
                    today.getFullYear() === mesActual.getFullYear()
                  const fechaStr = `${mesActual.getFullYear()}-${String(mesActual.getMonth() + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`

                  return (
                    <div
                      key={dia}
                      onClick={() => abrirCrear(fechaStr)}
                      className="border-r border-b border-gray-100 dark:border-gray-700 p-1.5 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors min-h-[100px]"
                    >
                      <div className={`text-sm font-medium mb-1 w-7 h-7 flex items-center justify-center rounded-full ${
                        isToday ? 'bg-primary text-white' : 'text-gray-700 dark:text-gray-300'
                      }`}>
                        {dia}
                      </div>
                      <div className="space-y-0.5">
                        {citasDia.slice(0, 3).map(cita => (
                          <button
                            key={cita.id}
                            onClick={e => { e.stopPropagation(); abrirEditar(cita) }}
                            className={`w-full text-left text-xs px-1.5 py-0.5 rounded truncate font-medium ${ESTADO_COLOR_CAL[cita.estado]}`}
                            title={`${formatHora(cita.fecha)} - ${cita.cliente.nombre} ${cita.cliente.apellido}`}
                          >
                            {formatHora(cita.fecha)} {cita.cliente.nombre}
                          </button>
                        ))}
                        {citasDia.length > 3 && (
                          <p className="text-xs text-gray-400 px-1">+{citasDia.length - 3} más</p>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Modal */}
        {showModal && (
          <CitaModal
            cita={editCita}
            prefillFecha={prefillFecha}
            clientes={clientes}
            mecanicos={mecanicos}
            vehiculosPorCliente={vehiculosPorCliente}
            onCargarVehiculos={cargarVehiculos}
            onClose={() => { setShowModal(false); setEditCita(null) }}
            onCreate={handleCreate}
            onUpdate={handleUpdate}
          />
        )}
      </div>
    </AuthGuard>
  )
}

// ─── Modal Form ───────────────────────────────────────────────────────────────

interface CitaFormData {
  fecha: string
  hora: string
  duracion: number
  clienteId: string
  vehiculoId: string
  mecanicoId?: string
  asunto?: string
  descripcion?: string
  observaciones?: string
}

interface CitaModalProps {
  cita: Cita | null
  prefillFecha: string
  clientes: ClienteOption[]
  mecanicos: MecanicoOption[]
  vehiculosPorCliente: Record<string, VehiculoOption[]>
  onCargarVehiculos: (clienteId: string) => Promise<void>
  onClose: () => void
  onCreate: (data: CitaFormData) => Promise<void>
  onUpdate: (id: string, data: Partial<CitaFormData> & { estado?: EstadoCita }) => Promise<void>
}

function CitaModal({ cita, prefillFecha, clientes, mecanicos, vehiculosPorCliente, onCargarVehiculos, onClose, onCreate, onUpdate }: CitaModalProps) {
  const toast = useToast()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    clienteId: cita?.cliente.id || '',
    vehiculoId: cita?.vehiculo.id || '',
    mecanicoId: cita?.mecanico?.id || '',
    fecha: cita ? toDateInput(cita.fecha) : (prefillFecha || ''),
    hora: cita ? toTimeInput(cita.fecha) : '',
    duracion: cita?.duracion ?? 60,
    asunto: cita?.asunto || '',
    descripcion: cita?.descripcion || '',
    observaciones: cita?.observaciones || '',
    estado: cita?.estado || 'PROGRAMADA' as EstadoCita,
  })

  // Cargar vehículos del cliente si ya hay uno seleccionado
  useEffect(() => {
    if (form.clienteId) onCargarVehiculos(form.clienteId)
  }, [form.clienteId, onCargarVehiculos])

  const vehiculos = vehiculosPorCliente[form.clienteId] || []

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.clienteId || !form.vehiculoId || !form.fecha || !form.hora) {
      toast.error('Cliente, vehículo, fecha y hora son requeridos')
      return
    }
    setSaving(true)
    try {
      const data = {
        fecha: form.fecha,
        hora: form.hora,
        duracion: form.duracion,
        clienteId: form.clienteId,
        vehiculoId: form.vehiculoId,
        mecanicoId: form.mecanicoId || undefined,
        asunto: form.asunto || undefined,
        descripcion: form.descripcion || undefined,
        observaciones: form.observaciones || undefined,
      }
      if (cita) {
        await onUpdate(cita.id, { ...data, estado: form.estado })
      } else {
        await onCreate(data)
      }
    } catch (e: unknown) {
      toast.error((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            {cita ? `Editar Cita — ${cita.numeroCita}` : 'Nueva Cita'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Cliente */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Cliente *</label>
              <select
                value={form.clienteId}
                onChange={e => {
                  setForm(f => ({ ...f, clienteId: e.target.value, vehiculoId: '' }))
                  if (e.target.value) onCargarVehiculos(e.target.value)
                }}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 dark:text-white"
                required
              >
                <option value="">Seleccionar cliente</option>
                {clientes.map(c => <option key={c.id} value={c.id}>{c.nombre} {c.apellido}</option>)}
              </select>
            </div>

            {/* Vehículo */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Vehículo *</label>
              <select
                value={form.vehiculoId}
                onChange={e => setForm(f => ({ ...f, vehiculoId: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 dark:text-white disabled:opacity-50"
                required
                disabled={!form.clienteId}
              >
                <option value="">{form.clienteId ? 'Seleccionar vehículo' : 'Primero selecciona cliente'}</option>
                {vehiculos.map(v => <option key={v.id} value={v.id}>{v.placa} — {v.marca} {v.modelo}</option>)}
              </select>
            </div>

            {/* Fecha */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fecha *</label>
              <input
                type="date"
                value={form.fecha}
                onChange={e => setForm(f => ({ ...f, fecha: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 dark:text-white"
                required
              />
            </div>

            {/* Hora */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Hora *</label>
              <input
                type="time"
                value={form.hora}
                onChange={e => setForm(f => ({ ...f, hora: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 dark:text-white"
                required
              />
            </div>

            {/* Duración */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Duración (min)</label>
              <select
                value={form.duracion}
                onChange={e => setForm(f => ({ ...f, duracion: Number(e.target.value) }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 dark:text-white"
              >
                {[30, 45, 60, 90, 120, 180, 240].map(d => <option key={d} value={d}>{d} min</option>)}
              </select>
            </div>

            {/* Mecánico */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Mecánico</label>
              <select
                value={form.mecanicoId}
                onChange={e => setForm(f => ({ ...f, mecanicoId: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 dark:text-white"
              >
                <option value="">Sin asignar</option>
                {mecanicos.map(m => <option key={m.id} value={m.id}>{m.nombre} {m.apellido}</option>)}
              </select>
            </div>

            {/* Estado (solo en edición) */}
            {cita && (
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Estado</label>
                <select
                  value={form.estado}
                  onChange={e => setForm(f => ({ ...f, estado: e.target.value as EstadoCita }))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 dark:text-white"
                >
                  {ESTADOS.map(e => <option key={e} value={e}>{ESTADO_LABELS[e]}</option>)}
                </select>
              </div>
            )}
          </div>

          {/* Asunto */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Asunto</label>
            <Input
              value={form.asunto}
              onChange={e => setForm(f => ({ ...f, asunto: e.target.value }))}
              placeholder="Ej: Cambio de aceite, Revisión de frenos..."
            />
          </div>

          {/* Descripción */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descripción</label>
            <textarea
              value={form.descripcion}
              onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))}
              rows={3}
              placeholder="Detalles del servicio solicitado..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 dark:text-white resize-none"
            />
          </div>

          {/* Observaciones */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Observaciones</label>
            <textarea
              value={form.observaciones}
              onChange={e => setForm(f => ({ ...f, observaciones: e.target.value }))}
              rows={2}
              placeholder="Notas adicionales..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 dark:text-white resize-none"
            />
          </div>
        </form>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200 dark:border-gray-700">
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button onClick={handleSubmit as unknown as React.MouseEventHandler<HTMLButtonElement>} disabled={saving}>
            {saving ? 'Guardando...' : (cita ? 'Actualizar' : 'Crear Cita')}
          </Button>
        </div>
      </div>
    </div>
  )
}
