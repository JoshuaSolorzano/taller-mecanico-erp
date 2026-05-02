'use client'

import { useEffect, useState } from 'react'
import { Truck, Plus, Phone, Mail, MapPin, FileText, Building, Pencil, Trash2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { AuthGuard } from '@/components/auth/auth-guard'
import { useToast } from '@/components/ui/toast'

interface Proveedor {
  id: string
  codigo: string
  nombre: string
  nombreContacto?: string
  telefono?: string
  email?: string
  direccion?: string
  ciudad?: string
  pais?: string
  ruc?: string
  condicionesPago?: string
  tiempoEntrega?: string
  notas?: string
  _count?: {
    autopartes: number
    ordenesCompra: number
  }
}

export default function ProveedoresPage() {
  const toast = useToast()
  const [proveedores, setProveedores] = useState<Proveedor[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    codigo: '',
    nombre: '',
    nombreContacto: '',
    telefono: '',
    email: '',
    direccion: '',
    ciudad: '',
    pais: 'Perú',
    ruc: '',
    condicionesPago: '',
    tiempoEntrega: '',
    notas: '',
  })

  useEffect(() => {
    fetchProveedores()
  }, [])

  const fetchProveedores = async () => {
    try {
      const res = await fetch('/api/proveedores', { credentials: 'include' })
      const data = await res.json()
      setProveedores(data)
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const url = editingId ? `/api/proveedores/${editingId}` : '/api/proveedores'
      const method = editingId ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (res.ok) {
        toast.success(editingId ? 'Proveedor actualizado' : 'Proveedor creado')
        resetForm()
        fetchProveedores()
      }
    } catch (error) {
      console.error('Error:', error)
    }
  }

  const handleEdit = (proveedor: Proveedor) => {
    setFormData({
      codigo: proveedor.codigo,
      nombre: proveedor.nombre,
      nombreContacto: proveedor.nombreContacto || '',
      telefono: proveedor.telefono || '',
      email: proveedor.email || '',
      direccion: proveedor.direccion || '',
      ciudad: proveedor.ciudad || '',
      pais: proveedor.pais || 'Perú',
      ruc: proveedor.ruc || '',
      condicionesPago: proveedor.condicionesPago || '',
      tiempoEntrega: proveedor.tiempoEntrega || '',
      notas: proveedor.notas || '',
    })
    setEditingId(proveedor.id)
    setShowForm(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar este proveedor?')) return

    try {
      await fetch(`/api/proveedores/${id}`, { method: 'DELETE', credentials: 'include' })
      fetchProveedores()
    } catch (error) {
      console.error('Error:', error)
    }
  }

  const resetForm = () => {
    setFormData({
      codigo: '',
      nombre: '',
      nombreContacto: '',
      telefono: '',
      email: '',
      direccion: '',
      ciudad: '',
      pais: 'Perú',
      ruc: '',
      condicionesPago: '',
      tiempoEntrega: '',
      notas: '',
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
            <Truck className="h-8 w-8 text-primary" />
            Proveedores
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Gestiona los proveedores de autopartes
          </p>
        </div>
        <Button onClick={() => editingId ? resetForm() : setShowForm(!showForm)} variant={showForm ? "outline" : "default"}>
          <Plus className="mr-2 h-4 w-4" />
          {showForm ? 'Cancelar' : 'Nuevo Proveedor'}
        </Button>
      </div>

      {showForm && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {editingId ? <Pencil className="h-5 w-5 text-primary" /> : <Truck className="h-5 w-5 text-primary" />}
              {editingId ? 'Editar Proveedor' : 'Agregar Nuevo Proveedor'}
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
                  placeholder="Ej: PROV-001"
                />
              </div>
              <div>
                <Label htmlFor="nombre">Nombre de la Empresa *</Label>
                <Input
                  id="nombre"
                  type="text"
                  required
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  placeholder="Ej: Autopartes del Norte"
                />
              </div>
              <div>
                <Label htmlFor="nombreContacto">Nombre de Contacto</Label>
                <Input
                  id="nombreContacto"
                  type="text"
                  value={formData.nombreContacto}
                  onChange={(e) => setFormData({ ...formData, nombreContacto: e.target.value })}
                  placeholder="Nombre del representante"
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
                  placeholder="proveedor@ejemplo.com"
                />
              </div>
              <div>
                <Label htmlFor="ruc">RUC</Label>
                <Input
                  id="ruc"
                  type="text"
                  value={formData.ruc}
                  onChange={(e) => setFormData({ ...formData, ruc: e.target.value })}
                  placeholder="20123456789"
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
                <Label htmlFor="condicionesPago">Condiciones de Pago</Label>
                <Input
                  id="condicionesPago"
                  type="text"
                  value={formData.condicionesPago}
                  onChange={(e) => setFormData({ ...formData, condicionesPago: e.target.value })}
                  placeholder="Ej: Crédito 30 días"
                />
              </div>
              <div>
                <Label htmlFor="tiempoEntrega">Tiempo de Entrega</Label>
                <Input
                  id="tiempoEntrega"
                  type="text"
                  value={formData.tiempoEntrega}
                  onChange={(e) => setFormData({ ...formData, tiempoEntrega: e.target.value })}
                  placeholder="Ej: 3-5 días"
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="notas">Notas</Label>
                <Textarea
                  id="notas"
                  value={formData.notas}
                  onChange={(e) => setFormData({ ...formData, notas: e.target.value })}
                  rows={3}
                  placeholder="Notas adicionales sobre el proveedor"
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" variant="default" className="w-full">
                  {editingId ? <Pencil className="mr-2 h-4 w-4" /> : <Truck className="mr-2 h-4 w-4" />}
                  {editingId ? 'Actualizar Proveedor' : 'Guardar Proveedor'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {proveedores.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="py-12 text-center">
              <Truck className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">
                No hay proveedores registrados. Agrega el primero.
              </p>
            </CardContent>
          </Card>
        ) : (
          proveedores.map((proveedor) => (
            <Card key={proveedor.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Building className="h-5 w-5 text-primary" />
                  {proveedor.nombre}
                </CardTitle>
                <Badge variant="secondary" className="w-fit">
                  {proveedor.codigo}
                </Badge>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm">
                  {proveedor.nombreContacto && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-4 w-4" />
                      <span>{proveedor.nombreContacto}</span>
                    </div>
                  )}
                  {proveedor.telefono && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-4 w-4" />
                      <span>{proveedor.telefono}</span>
                    </div>
                  )}
                  {proveedor.email && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      <span className="truncate">{proveedor.email}</span>
                    </div>
                  )}
                  {proveedor.ciudad && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      <span>{proveedor.ciudad}, {proveedor.pais}</span>
                    </div>
                  )}
                  <div className="pt-3 border-t grid grid-cols-2 gap-2">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-primary">{proveedor._count?.autopartes || 0}</div>
                      <div className="text-xs text-muted-foreground">Autopartes</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-secondary">{proveedor._count?.ordenesCompra || 0}</div>
                      <div className="text-xs text-muted-foreground">Órdenes</div>
                    </div>
                  </div>
                  <div className="pt-3 flex gap-2">
                    <Button
                      onClick={() => handleEdit(proveedor)}
                      variant="outline"
                      size="sm"
                      className="flex-1"
                    >
                      <Pencil className="h-4 w-4 mr-1" />
                      Editar
                    </Button>
                    <Button
                      onClick={() => handleDelete(proveedor.id)}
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
