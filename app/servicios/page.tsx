'use client'

import { useEffect, useState, useCallback } from 'react'
import { ClipboardList, Plus, Edit2, Trash2, Search, X, Clock, Tag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { AuthGuard } from '@/components/auth/auth-guard'
import { useToast } from '@/components/ui/toast'

// ── Types ─────────────────────────────────────────────────────────────────────

interface Servicio {
  id: string
  codigo: string
  nombre: string
  descripcion?: string
  categoria: string
  precio: number
  duracionEstimada?: number
  activo: boolean
}

// ── Constants ─────────────────────────────────────────────────────────────────

const CATEGORIAS: Record<string, string> = {
  MANTENIMIENTO_PREVENTIVO: 'Mant. Preventivo',
  REPARACION_MOTOR: 'Reparación Motor',
  REPARACION_TRANSMISION: 'Transmisión',
  SISTEMA_FRENOS: 'Frenos',
  SUSPENSION_DIRECCION: 'Suspensión/Dirección',
  SISTEMA_ELECTRICO: 'Sistema Eléctrico',
  AIRE_ACONDICIONADO: 'Aire Acond.',
  ALINEACION_BALANCEO: 'Alineación/Balanceo',
  DIAGNOSTICO: 'Diagnóstico',
  CAMBIO_ACEITE: 'Cambio Aceite',
  OTROS: 'Otros',
}

const CATEGORIA_VARIANTS: Record<string, 'default' | 'secondary' | 'success' | 'warning' | 'danger' | 'outline'> = {
  MANTENIMIENTO_PREVENTIVO: 'success',
  REPARACION_MOTOR: 'danger',
  REPARACION_TRANSMISION: 'danger',
  SISTEMA_FRENOS: 'warning',
  SUSPENSION_DIRECCION: 'warning',
  SISTEMA_ELECTRICO: 'default',
  AIRE_ACONDICIONADO: 'secondary',
  ALINEACION_BALANCEO: 'secondary',
  DIAGNOSTICO: 'outline',
  CAMBIO_ACEITE: 'success',
  OTROS: 'outline',
}

const emptyForm = {
  codigo: '', nombre: '', descripcion: '',
  categoria: 'MANTENIMIENTO_PREVENTIVO', precio: '', duracionEstimada: '',
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function ServiciosPage() {
  const toast = useToast()
  const [servicios, setServicios] = useState<Servicio[]>([])
  const [loading, setLoading] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [filtroCategoria, setFiltroCategoria] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  // ── Fetch ──────────────────────────────────────────────────────────────────

  const fetchServicios = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/servicios', { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setServicios(Array.isArray(data) ? data : [])
      }
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchServicios() }, [fetchServicios])

  // ── Form helpers ──────────────────────────────────────────────────────────

  const openNew = () => {
    setEditingId(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  const openEdit = (s: Servicio) => {
    setEditingId(s.id)
    setForm({
      codigo: s.codigo,
      nombre: s.nombre,
      descripcion: s.descripcion || '',
      categoria: s.categoria,
      precio: String(s.precio),
      duracionEstimada: s.duracionEstimada ? String(s.duracionEstimada) : '',
    })
    setShowForm(true)
  }

  const closeForm = () => { setShowForm(false); setEditingId(null) }

  // ── Submit ────────────────────────────────────────────────────────────────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const url = editingId ? `/api/servicios/${editingId}` : '/api/servicios'
      const method = editingId ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method, credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(editingId ? 'Servicio actualizado' : 'Servicio registrado', form.nombre)
        closeForm()
        fetchServicios()
      } else {
        toast.error('Error', data.error)
      }
    } catch {
      toast.error('Error de conexión')
    } finally { setSaving(false) }
  }

  // ── Delete ────────────────────────────────────────────────────────────────

  const handleDelete = async (s: Servicio) => {
    if (!confirm(`¿Desactivar "${s.nombre}"?`)) return
    try {
      const res = await fetch(`/api/servicios/${s.id}`, { method: 'DELETE', credentials: 'include' })
      const data = await res.json()
      if (res.ok) { toast.success('Servicio desactivado'); fetchServicios() }
      else toast.error('Error', data.error)
    } catch { toast.error('Error de conexión') }
  }

  // ── Filters ────────────────────────────────────────────────────────────────

  const filtrados = servicios.filter(s => {
    const q = busqueda.toLowerCase()
    const matchQ = !q || s.nombre.toLowerCase().includes(q) ||
      s.codigo.toLowerCase().includes(q) ||
      (CATEGORIAS[s.categoria] || s.categoria).toLowerCase().includes(q)
    const matchC = !filtroCategoria || s.categoria === filtroCategoria
    return matchQ && matchC
  })

  // ── KPIs ──────────────────────────────────────────────────────────────────

  const activos = servicios.filter(s => s.activo).length
  const categorias = new Set(servicios.map(s => s.categoria)).size
  const precioPromedio = servicios.length > 0
    ? servicios.reduce((sum, s) => sum + s.precio, 0) / servicios.length
    : 0

  const formatMin = (min?: number) => {
    if (!min) return '–'
    if (min < 60) return `${min} min`
    const h = Math.floor(min / 60)
    const m = min % 60
    return m > 0 ? `${h}h ${m}m` : `${h}h`
  }

  return (
    <AuthGuard>
      <div className="p-6 lg:p-8 space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Servicios</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {activos} activo(s) · {categorias} categoría(s)
            </p>
          </div>
          <Button onClick={openNew}>
            <Plus className="h-4 w-4 mr-2" /> Nuevo servicio
          </Button>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total', value: servicios.length },
            { label: 'Activos', value: activos },
            { label: 'Categorías', value: categorias },
            { label: 'Precio promedio', value: `$${precioPromedio.toLocaleString('es', { maximumFractionDigits: 0 })}` },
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
            <Input placeholder="Buscar por nombre, código..." className="pl-9"
              value={busqueda} onChange={e => setBusqueda(e.target.value)} />
          </div>
          <select
            className="border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            value={filtroCategoria} onChange={e => setFiltroCategoria(e.target.value)}
          >
            <option value="">Todas las categorías</option>
            {Object.entries(CATEGORIAS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>

        {/* Modal formulario */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  {editingId ? 'Editar servicio' : 'Nuevo servicio'}
                </h2>
                <button onClick={closeForm} className="text-gray-400 hover:text-gray-600 p-1">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Código *</label>
                    <Input value={form.codigo} required
                      onChange={e => setForm(f => ({ ...f, codigo: e.target.value }))}
                      placeholder="SRV-001" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Precio ($) *</label>
                    <Input type="number" min="0" step="0.01" required value={form.precio}
                      onChange={e => setForm(f => ({ ...f, precio: e.target.value }))}
                      placeholder="0.00" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre *</label>
                  <Input value={form.nombre} required
                    onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))}
                    placeholder="Ej: Cambio de aceite y filtro" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Categoría *</label>
                  <select
                    className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    value={form.categoria} required
                    onChange={e => setForm(f => ({ ...f, categoria: e.target.value }))}
                  >
                    {Object.entries(CATEGORIAS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Duración estimada (minutos)</label>
                  <Input type="number" min="1" value={form.duracionEstimada}
                    onChange={e => setForm(f => ({ ...f, duracionEstimada: e.target.value }))}
                    placeholder="Ej: 60" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descripción</label>
                  <textarea
                    className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white resize-none"
                    rows={2} value={form.descripcion}
                    onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))}
                    placeholder="Descripción del servicio..." />
                </div>

                <div className="flex gap-3 pt-2">
                  <Button type="button" variant="outline" className="flex-1" onClick={closeForm}>Cancelar</Button>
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
              <ClipboardList className="h-12 w-12 text-gray-300 mb-3" />
              <p className="text-gray-500">No hay servicios registrados</p>
              <Button onClick={openNew} className="mt-3" size="sm">Registrar primero</Button>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Servicio</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400 hidden md:table-cell">Categoría</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400 hidden lg:table-cell">Duración</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Precio</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Estado</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filtrados.map(s => (
                  <tr key={s.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center shrink-0">
                          <ClipboardList className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{s.nombre}</p>
                          <p className="text-xs text-gray-400">#{s.codigo}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <Badge variant={CATEGORIA_VARIANTS[s.categoria] || 'outline'}>
                        {CATEGORIAS[s.categoria] || s.categoria}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <span className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400">
                        <Clock className="h-3.5 w-3.5" />
                        {formatMin(s.duracionEstimada)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="font-semibold text-gray-900 dark:text-white">
                        ${s.precio.toLocaleString('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {s.activo
                        ? <Badge variant="success">Activo</Badge>
                        : <Badge variant="outline">Inactivo</Badge>
                      }
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => openEdit(s)}
                          className="p-1.5 text-gray-400 hover:text-primary rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleDelete(s)}
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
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
