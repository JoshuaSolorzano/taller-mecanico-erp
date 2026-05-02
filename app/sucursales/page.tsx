'use client'

import { useEffect, useState } from 'react'
import { Building2, Plus, Phone, Mail, MapPin, Pencil, Trash2, Package, FileText, ShoppingCart, TrendingUp } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { AuthGuard } from '@/components/auth/auth-guard'
import { useToast } from '@/components/ui/toast'

interface Sucursal {
  id: string
  codigo: string
  nombre: string
  direccion?: string
  ciudad?: string
  pais?: string
  telefono?: string
  email?: string
  esPrincipal: boolean
  activo: boolean
  _count?: {
    autopartes: number
    ordenes: number
    ventas: number
    ordenesCompra: number
    movimientos: number
  }
}

export default function SucursalesPage() {
  const toast = useToast()
  const [sucursales, setSucursales] = useState<Sucursal[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    codigo: '',
    nombre: '',
    direccion: '',
    ciudad: '',
    pais: 'Perú',
    telefono: '',
    email: '',
    esPrincipal: false,
  })

  useEffect(() => {
    fetchSucursales()
  }, [])

  const fetchSucursales = async () => {
    try {
      const res = await fetch('/api/sucursales', { credentials: 'include' })
      const data = await res.json()
      setSucursales(data)
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const url = editingId ? `/api/sucursales/${editingId}` : '/api/sucursales'
      const method = editingId ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (res.ok) {
        toast.success(editingId ? 'Sucursal actualizada' : 'Sucursal creada')
        resetForm()
        fetchSucursales()
      }
    } catch (error) {
      console.error('Error:', error)
    }
  }

  const handleEdit = (sucursal: Sucursal) => {
    setFormData({
      codigo: sucursal.codigo,
      nombre: sucursal.nombre,
      direccion: sucursal.direccion || '',
      ciudad: sucursal.ciudad || '',
      pais: sucursal.pais || 'Perú',
      telefono: sucursal.telefono || '',
      email: sucursal.email || '',
      esPrincipal: sucursal.esPrincipal,
    })
    setEditingId(sucursal.id)
    setShowForm(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar esta sucursal?')) return

    try {
      await fetch(`/api/sucursales/${id}`, { method: 'DELETE', credentials: 'include' })
      fetchSucursales()
    } catch (error) {
      console.error('Error:', error)
    }
  }

  const resetForm = () => {
    setFormData({
      codigo: '',
      nombre: '',
      direccion: '',
      ciudad: '',
      pais: 'Perú',
      telefono: '',
      email: '',
      esPrincipal: false,
    })
    setEditingId(null)
    setShowForm(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-xl sm:text-2xl text-muted-foreground">Cargando...</div>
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
            Sucursales
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Gestiona las sucursales del taller
          </p>
        </div>
        <Button onClick={() => editingId ? resetForm() : setShowForm(!showForm)} variant={showForm ? "outline" : "default"}>
          <Plus className="mr-2 h-4 w-4" />
          {showForm ? 'Cancelar' : 'Nueva Sucursal'}
        </Button>
      </div>

      {showForm && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {editingId ? <Pencil className="h-5 w-5 text-primary" /> : <Building2 className="h-5 w-5 text-primary" />}
              {editingId ? 'Editar Sucursal' : 'Agregar Nueva Sucursal'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="codigo">Código *</Label>
                <Input
                  id="codigo"
                  type="text"
                  required
                  value={formData.codigo}
                  onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                  placeholder="Ej: SUC-001"
                />
              </div>
              <div>
                <Label htmlFor="nombre">Nombre de la Sucursal *</Label>
                <Input
                  id="nombre"
                  type="text"
                  required
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  placeholder="Ej: Sucursal Centro"
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="direccion">Dirección</Label>
                <Input
                  id="direccion"
                  type="text"
                  value={formData.direccion}
                  onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                  placeholder="Dirección completa"
                />
              </div>
              <div>
                <Label htmlFor="ciudad">Ciudad</Label>
                <Input
                  id="ciudad"
                  type="text"
                  value={formData.ciudad}
                  onChange={(e) => setFormData({ ...formData, ciudad: e.target.value })}
                  placeholder="Ej: Lima"
                />
              </div>
              <div>
                <Label htmlFor="pais">País</Label>
                <Input
                  id="pais"
                  type="text"
                  value={formData.pais}
                  onChange={(e) => setFormData({ ...formData, pais: e.target.value })}
                  placeholder="Ej: Perú"
                />
              </div>
              <div>
                <Label htmlFor="telefono">Teléfono</Label>
                <Input
                  id="telefono"
                  type="tel"
                  value={formData.telefono}
                  onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                  placeholder="+51 123 456 789"
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="sucursal@ejemplo.com"
                />
              </div>
              <div className="sm:col-span-2 flex items-center space-x-2">
                <input
                  id="esPrincipal"
                  type="checkbox"
                  checked={formData.esPrincipal}
                  onChange={(e) => setFormData({ ...formData, esPrincipal: e.target.checked })}
                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                />
                <Label htmlFor="esPrincipal" className="cursor-pointer">
                  Marcar como sucursal principal
                </Label>
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" variant="default" className="w-full">
                  {editingId ? <Pencil className="mr-2 h-4 w-4" /> : <Building2 className="mr-2 h-4 w-4" />}
                  {editingId ? 'Actualizar Sucursal' : 'Guardar Sucursal'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {sucursales.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="py-12 text-center">
              <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">
                No hay sucursales registradas. Agrega la primera.
              </p>
            </CardContent>
          </Card>
        ) : (
          sucursales.map((sucursal) => (
            <Card key={sucursal.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Building2 className="h-5 w-5 text-primary" />
                      {sucursal.nombre}
                    </CardTitle>
                    <div className="flex gap-2 mt-2">
                      <Badge variant="secondary">
                        {sucursal.codigo}
                      </Badge>
                      {sucursal.esPrincipal && (
                        <Badge variant="default">
                          Principal
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm">
                  {sucursal.telefono && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-4 w-4" />
                      <span>{sucursal.telefono}</span>
                    </div>
                  )}
                  {sucursal.email && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      <span className="truncate">{sucursal.email}</span>
                    </div>
                  )}
                  {sucursal.ciudad && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      <span>{sucursal.ciudad}, {sucursal.pais}</span>
                    </div>
                  )}

                  {sucursal._count && (
                    <div className="pt-3 border-t">
                      <div className="grid grid-cols-2 gap-2 mb-2">
                        <div className="flex items-center gap-1">
                          <Package className="h-3 w-3 text-primary" />
                          <span className="text-xs text-muted-foreground">
                            {sucursal._count.autopartes} Autopartes
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <FileText className="h-3 w-3 text-blue-500" />
                          <span className="text-xs text-muted-foreground">
                            {sucursal._count.ordenes} Órdenes
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <ShoppingCart className="h-3 w-3 text-green-500" />
                          <span className="text-xs text-muted-foreground">
                            {sucursal._count.ventas} Ventas
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <TrendingUp className="h-3 w-3 text-orange-500" />
                          <span className="text-xs text-muted-foreground">
                            {sucursal._count.ordenesCompra} Compras
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="pt-3 flex gap-2">
                    <Button
                      onClick={() => handleEdit(sucursal)}
                      variant="outline"
                      size="sm"
                      className="flex-1"
                    >
                      <Pencil className="h-4 w-4 mr-1" />
                      Editar
                    </Button>
                    <Button
                      onClick={() => handleDelete(sucursal.id)}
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
