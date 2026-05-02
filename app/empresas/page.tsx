'use client'

import { useEffect, useState } from 'react'
import { Building2, Plus, Pencil, Trash2, Mail, Phone, MapPin, FileText } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/toast'
import { AuthGuard } from '@/components/auth/auth-guard'

interface Empresa {
  id: string
  nombre: string
  razonSocial?: string
  ruc?: string
  telefono?: string
  email?: string
  direccion?: string
  ciudad?: string
  pais?: string
  activo: boolean
  _count?: {
    sucursales: number
    usuarios: number
    clientes: number
    ordenes: number
    ventas: number
  }
  createdAt: string
}

export default function EmpresasPage() {
  const toast = useToast()
  const [empresas, setEmpresas] = useState<Empresa[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    nombre: '',
    razonSocial: '',
    ruc: '',
    telefono: '',
    email: '',
    direccion: '',
    ciudad: '',
    pais: 'Perú',
  })

  useEffect(() => {
    fetchEmpresas()
  }, [])

  const fetchEmpresas = async () => {
    try {
      const res = await fetch('/api/empresas', { credentials: 'include' })
      const data = await res.json()
      setEmpresas(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('Error:', error)
      setEmpresas([])
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const url = editingId ? `/api/empresas/${editingId}` : '/api/empresas'
      const method = editingId ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (res.ok) {
        toast.success(editingId ? 'Empresa actualizada' : 'Empresa creada')
        resetForm()
        fetchEmpresas()
      } else {
        const error = await res.json()
        toast.error(error.error || 'Error al guardar empresa')
      }
    } catch (error) {
      console.error('Error:', error)
      toast.error('Error al guardar empresa')
    }
  }

  const handleEdit = (empresa: Empresa) => {
    setFormData({
      nombre: empresa.nombre,
      razonSocial: empresa.razonSocial || '',
      ruc: empresa.ruc || '',
      telefono: empresa.telefono || '',
      email: empresa.email || '',
      direccion: empresa.direccion || '',
      ciudad: empresa.ciudad || '',
      pais: empresa.pais || 'Perú',
    })
    setEditingId(empresa.id)
    setShowForm(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de desactivar esta empresa?')) return

    try {
      await fetch(`/api/empresas/${id}`, { method: 'DELETE', credentials: 'include' })
      fetchEmpresas()
    } catch (error) {
      console.error('Error:', error)
    }
  }

  const resetForm = () => {
    setFormData({
      nombre: '',
      razonSocial: '',
      ruc: '',
      telefono: '',
      email: '',
      direccion: '',
      ciudad: '',
      pais: 'Perú',
    })
    setEditingId(null)
    setShowForm(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-muted-foreground">Cargando...</div>
      </div>
    )
  }

  return (
    <AuthGuard>
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2 flex items-center gap-3">
            <Building2 className="h-8 w-8 text-primary" />
            Gestión de Empresas
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Administra todas las empresas del sistema
          </p>
        </div>
        <Button onClick={() => editingId ? resetForm() : setShowForm(!showForm)} variant={showForm ? "outline" : "default"}>
          <Plus className="mr-2 h-4 w-4" />
          {showForm ? 'Cancelar' : 'Nueva Empresa'}
        </Button>
      </div>

      {showForm && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{editingId ? 'Editar Empresa' : 'Agregar Nueva Empresa'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="nombre">Nombre Comercial *</Label>
                <Input
                  id="nombre"
                  type="text"
                  required
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  placeholder="Taller Automotriz S.A."
                />
              </div>
              <div>
                <Label htmlFor="razonSocial">Razón Social</Label>
                <Input
                  id="razonSocial"
                  type="text"
                  value={formData.razonSocial}
                  onChange={(e) => setFormData({ ...formData, razonSocial: e.target.value })}
                  placeholder="Taller Automotriz Sociedad Anónima"
                />
              </div>
              <div>
                <Label htmlFor="ruc">RUC / NIT</Label>
                <Input
                  id="ruc"
                  type="text"
                  value={formData.ruc}
                  onChange={(e) => setFormData({ ...formData, ruc: e.target.value })}
                  placeholder="20123456789"
                />
              </div>
              <div>
                <Label htmlFor="telefono">Teléfono</Label>
                <Input
                  id="telefono"
                  type="tel"
                  value={formData.telefono}
                  onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                  placeholder="+51 999 888 777"
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="contacto@empresa.com"
                />
              </div>
              <div>
                <Label htmlFor="ciudad">Ciudad</Label>
                <Input
                  id="ciudad"
                  type="text"
                  value={formData.ciudad}
                  onChange={(e) => setFormData({ ...formData, ciudad: e.target.value })}
                  placeholder="Lima"
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="direccion">Dirección</Label>
                <Input
                  id="direccion"
                  type="text"
                  value={formData.direccion}
                  onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                  placeholder="Av. Principal 123"
                />
              </div>
              <div>
                <Label htmlFor="pais">País</Label>
                <Input
                  id="pais"
                  type="text"
                  value={formData.pais}
                  onChange={(e) => setFormData({ ...formData, pais: e.target.value })}
                  placeholder="Perú"
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" className="w-full">
                  {editingId ? 'Actualizar' : 'Crear'} Empresa
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {empresas.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="py-12 text-center">
              <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No hay empresas registradas</p>
            </CardContent>
          </Card>
        ) : (
          empresas.map((empresa) => (
            <Card key={empresa.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Building2 className="h-5 w-5 text-primary" />
                      {empresa.nombre}
                    </CardTitle>
                    {empresa.razonSocial && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {empresa.razonSocial}
                      </p>
                    )}
                    <div className="mt-2">
                      <Badge variant={empresa.activo ? "default" : "danger"}>
                        {empresa.activo ? 'Activa' : 'Inactiva'}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  {empresa.ruc && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <FileText className="h-4 w-4" />
                      <span>RUC: {empresa.ruc}</span>
                    </div>
                  )}
                  {empresa.email && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      <span className="truncate">{empresa.email}</span>
                    </div>
                  )}
                  {empresa.telefono && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-4 w-4" />
                      <span>{empresa.telefono}</span>
                    </div>
                  )}
                  {empresa.ciudad && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      <span>{empresa.ciudad}, {empresa.pais || 'Perú'}</span>
                    </div>
                  )}

                  {empresa._count && (
                    <div className="pt-3 border-t grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <p className="text-muted-foreground">Sucursales</p>
                        <p className="font-semibold">{empresa._count.sucursales}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Usuarios</p>
                        <p className="font-semibold">{empresa._count.usuarios}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Clientes</p>
                        <p className="font-semibold">{empresa._count.clientes}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Ventas</p>
                        <p className="font-semibold">{empresa._count.ventas}</p>
                      </div>
                    </div>
                  )}

                  <div className="pt-3 flex gap-2">
                    <Button
                      onClick={() => handleEdit(empresa)}
                      variant="outline"
                      size="sm"
                      className="flex-1"
                    >
                      <Pencil className="h-4 w-4 mr-1" />
                      Editar
                    </Button>
                    <Button
                      onClick={() => handleDelete(empresa.id)}
                      variant="danger"
                      size="sm"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
    </AuthGuard>
  )
}
