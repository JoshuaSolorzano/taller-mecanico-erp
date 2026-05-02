'use client'

import { useEffect, useState, useCallback } from 'react'
import { Users, Plus, Edit2, Trash2, Search, X, Phone, Mail, MapPin, Building2, FileDown } from 'lucide-react'
import { exportToExcel, EXCEL_COLUMNS } from '@/lib/exportExcel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { AuthGuard } from '@/components/auth/auth-guard'
import { useToast } from '@/components/ui/toast'

// ── Types ─────────────────────────────────────────────────────────────────────

interface Cliente {
  id: string
  nombre: string
  apellido: string
  tipoDocumento?: string
  numeroDocumento?: string
  telefono?: string
  email?: string
  direccion?: string
  ciudad?: string
  esEmpresa: boolean
  activo: boolean
  _count?: { ordenes: number; ventas: number }
}

// ── Constants ─────────────────────────────────────────────────────────────────

const TIPOS_DOC = ['DNI', 'Cédula', 'RUC', 'NIT', 'CUIT', 'Pasaporte', 'Otro']

const emptyForm = {
  nombre: '', apellido: '', tipoDocumento: '', numeroDocumento: '',
  telefono: '', email: '', direccion: '', ciudad: '', esEmpresa: false,
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function ClientesPage() {
  const toast = useToast()
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [loading, setLoading] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  // ── Fetch ──────────────────────────────────────────────────────────────────

  const fetchClientes = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/clientes?todos=true', { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setClientes(Array.isArray(data) ? data : (data?.data || []))
      }
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchClientes() }, [fetchClientes])

  // ── Form helpers ──────────────────────────────────────────────────────────

  const openNew = () => {
    setEditingId(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  const openEdit = (c: Cliente) => {
    setEditingId(c.id)
    setForm({
      nombre: c.nombre,
      apellido: c.apellido,
      tipoDocumento: c.tipoDocumento || '',
      numeroDocumento: c.numeroDocumento || '',
      telefono: c.telefono || '',
      email: c.email || '',
      direccion: c.direccion || '',
      ciudad: c.ciudad || '',
      esEmpresa: c.esEmpresa,
    })
    setShowForm(true)
  }

  const closeForm = () => { setShowForm(false); setEditingId(null) }

  // ── Submit ────────────────────────────────────────────────────────────────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const url = editingId ? `/api/clientes/${editingId}` : '/api/clientes'
      const method = editingId ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method, credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(editingId ? 'Cliente actualizado' : 'Cliente registrado', `${form.nombre} ${form.apellido}`)
        closeForm()
        fetchClientes()
      } else {
        toast.error('Error', data.error)
      }
    } catch {
      toast.error('Error de conexión')
    } finally { setSaving(false) }
  }

  // ── Delete ────────────────────────────────────────────────────────────────

  const handleDelete = async (c: Cliente) => {
    if (!confirm(`¿Desactivar a ${c.nombre} ${c.apellido}?`)) return
    try {
      const res = await fetch(`/api/clientes/${c.id}`, { method: 'DELETE', credentials: 'include' })
      const data = await res.json()
      if (res.ok) { toast.success('Cliente desactivado'); fetchClientes() }
      else toast.error('Error', data.error)
    } catch { toast.error('Error de conexión') }
  }

  // ── Filters ────────────────────────────────────────────────────────────────

  const filtrados = clientes.filter(c => {
    const q = busqueda.toLowerCase()
    return !q ||
      `${c.nombre} ${c.apellido}`.toLowerCase().includes(q) ||
      (c.numeroDocumento || '').toLowerCase().includes(q) ||
      (c.telefono || '').includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.ciudad || '').toLowerCase().includes(q)
  })

  // ── KPIs ──────────────────────────────────────────────────────────────────

  const activos = clientes.filter(c => c.activo).length
  const conOrdenes = clientes.filter(c => (c._count?.ordenes || 0) > 0).length
  const empresas = clientes.filter(c => c.esEmpresa).length

  return (
    <AuthGuard>
      <div className="p-6 lg:p-8 space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Clientes</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {activos} activo(s) · {conOrdenes} con órdenes
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => exportToExcel(clientes, EXCEL_COLUMNS.clientes, 'clientes')}>
              <FileDown className="h-4 w-4 mr-2" /> Excel
            </Button>
            <Button onClick={openNew}>
              <Plus className="h-4 w-4 mr-2" /> Nuevo cliente
            </Button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total', value: clientes.length },
            { label: 'Activos', value: activos },
            { label: 'Con órdenes', value: conOrdenes },
            { label: 'Empresas', value: empresas },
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
          <Input placeholder="Buscar por nombre, doc, email, ciudad..." className="pl-9"
            value={busqueda} onChange={e => setBusqueda(e.target.value)} />
        </div>

        {/* Modal formulario */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800 sticky top-0 bg-white dark:bg-gray-900 rounded-t-2xl">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  {editingId ? 'Editar cliente' : 'Nuevo cliente'}
                </h2>
                <button onClick={closeForm} className="text-gray-400 hover:text-gray-600 p-1">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {/* Nombre y apellido */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre *</label>
                    <Input value={form.nombre} required
                      onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Apellido *</label>
                    <Input value={form.apellido} required
                      onChange={e => setForm(f => ({ ...f, apellido: e.target.value }))} />
                  </div>
                </div>

                {/* Documento */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tipo documento</label>
                    <select
                      className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                      value={form.tipoDocumento}
                      onChange={e => setForm(f => ({ ...f, tipoDocumento: e.target.value }))}
                    >
                      <option value="">Sin especificar</option>
                      {TIPOS_DOC.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">N° Documento</label>
                    <Input value={form.numeroDocumento}
                      onChange={e => setForm(f => ({ ...f, numeroDocumento: e.target.value }))}
                      placeholder="Ej: 12345678" />
                  </div>
                </div>

                {/* Contacto */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Teléfono</label>
                    <Input type="tel" value={form.telefono}
                      onChange={e => setForm(f => ({ ...f, telefono: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                    <Input type="email" value={form.email}
                      onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                  </div>
                </div>

                {/* Dirección */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Dirección</label>
                  <Input value={form.direccion}
                    onChange={e => setForm(f => ({ ...f, direccion: e.target.value }))} />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Ciudad</label>
                  <Input value={form.ciudad}
                    onChange={e => setForm(f => ({ ...f, ciudad: e.target.value }))} />
                </div>

                {/* Es empresa */}
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.esEmpresa}
                    onChange={e => setForm(f => ({ ...f, esEmpresa: e.target.checked }))}
                    className="w-4 h-4 rounded border-gray-300" />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Es empresa / persona jurídica</span>
                </label>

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
              <Users className="h-12 w-12 text-gray-300 mb-3" />
              <p className="text-gray-500">No hay clientes registrados</p>
              <Button onClick={openNew} className="mt-3" size="sm">Registrar primero</Button>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Cliente</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400 hidden md:table-cell">Contacto</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400 hidden lg:table-cell">Ciudad</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Órdenes</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Estado</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-400">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filtrados.map(c => (
                  <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center shrink-0">
                          {c.esEmpresa
                            ? <Building2 className="h-4 w-4 text-primary" />
                            : <span className="text-sm font-semibold text-primary">{c.nombre[0]}{c.apellido?.[0] || ''}</span>
                          }
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{c.nombre} {c.apellido}</p>
                          {c.numeroDocumento && (
                            <p className="text-xs text-gray-400">{c.tipoDocumento || 'Doc'}: {c.numeroDocumento}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <div className="space-y-0.5">
                        {c.telefono && (
                          <p className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400">
                            <Phone className="h-3 w-3" />{c.telefono}
                          </p>
                        )}
                        {c.email && (
                          <p className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400">
                            <Mail className="h-3 w-3" />{c.email}
                          </p>
                        )}
                        {!c.telefono && !c.email && <span className="text-xs text-gray-400">–</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      {c.ciudad
                        ? <span className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400">
                            <MapPin className="h-3.5 w-3.5" />{c.ciudad}
                          </span>
                        : <span className="text-gray-400 text-xs">–</span>
                      }
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="font-semibold text-gray-900 dark:text-white">{c._count?.ordenes || 0}</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {c.activo
                        ? <Badge variant="success">Activo</Badge>
                        : <Badge variant="outline">Inactivo</Badge>
                      }
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => openEdit(c)}
                          className="p-1.5 text-gray-400 hover:text-primary rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleDelete(c)}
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
