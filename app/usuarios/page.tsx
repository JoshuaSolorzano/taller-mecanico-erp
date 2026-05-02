'use client'

import { useEffect, useState } from 'react'
import { Users, Plus, Pencil, Trash2, Shield, Mail, Phone, Building2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/components/ui/toast'
import { AuthGuard } from '@/components/auth/auth-guard'

interface Usuario {
  id: string
  email: string
  nombre: string
  apellido: string
  telefono?: string
  rol: string
  activo: boolean
  sucursalId?: string
  sucursal?: {
    id: string
    codigo: string
    nombre: string
  }
  ultimoAcceso?: string
  createdAt: string
}

export default function UsuariosPage() {
  const toast = useToast()
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [sucursales, setSucursales] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    nombre: '',
    apellido: '',
    telefono: '',
    rol: 'VENDEDOR',
    sucursalId: '',
  })

  useEffect(() => {
    fetchUsuarios()
    fetchSucursales()
  }, [])

  const fetchUsuarios = async () => {
    try {
      const res = await fetch('/api/usuarios', { credentials: 'include' })
      const data = await res.json()
      setUsuarios(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('Error:', error)
      setUsuarios([])
    } finally {
      setLoading(false)
    }
  }

  const fetchSucursales = async () => {
    try {
      const res = await fetch('/api/sucursales', { credentials: 'include' })
      const data = await res.json()
      setSucursales(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('Error:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const url = editingId ? `/api/usuarios/${editingId}` : '/api/usuarios'
      const method = editingId ? 'PUT' : 'POST'

      const dataToSend: Record<string, string | undefined> = { ...formData }
      if (editingId && !dataToSend.password) {
        dataToSend.password = undefined
      }

      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dataToSend),
      })

      if (res.ok) {
        toast.success(editingId ? 'Usuario actualizado' : 'Usuario creado')
        resetForm()
        fetchUsuarios()
      } else {
        const error = await res.json()
        toast.error(error.error || 'Error al guardar usuario')
      }
    } catch (error) {
      console.error('Error:', error)
      toast.error('Error al guardar usuario')
    }
  }

  const handleEdit = (usuario: Usuario) => {
    setFormData({
      email: usuario.email,
      password: '',
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      telefono: usuario.telefono || '',
      rol: usuario.rol,
      sucursalId: usuario.sucursalId || '',
    })
    setEditingId(usuario.id)
    setShowForm(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de desactivar este usuario?')) return

    try {
      await fetch(`/api/usuarios/${id}`, { method: 'DELETE', credentials: 'include' })
      fetchUsuarios()
    } catch (error) {
      console.error('Error:', error)
    }
  }

  const resetForm = () => {
    setFormData({
      email: '',
      password: '',
      nombre: '',
      apellido: '',
      telefono: '',
      rol: 'VENDEDOR',
      sucursalId: '',
    })
    setEditingId(null)
    setShowForm(false)
  }

  const getRolBadgeColor = (rol: string) => {
    const colors: any = {
      SUPER_ADMIN: 'bg-gradient-to-r from-yellow-400 to-yellow-600 text-white font-bold',
      ADMINISTRADOR: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
      GERENTE: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
      VENDEDOR: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      MECANICO: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      ALMACENERO: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
      CAJERO: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    }
    return colors[rol] || 'bg-gray-100 text-gray-800'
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
            <Users className="h-8 w-8 text-primary" />
            Gestión de Usuarios
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Administra usuarios y permisos del sistema
          </p>
        </div>
        <Button onClick={() => editingId ? resetForm() : setShowForm(!showForm)} variant={showForm ? "outline" : "default"}>
          <Plus className="mr-2 h-4 w-4" />
          {showForm ? 'Cancelar' : 'Nuevo Usuario'}
        </Button>
      </div>

      {showForm && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{editingId ? 'Editar Usuario' : 'Agregar Nuevo Usuario'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="usuario@ejemplo.com"
                />
              </div>
              <div>
                <Label htmlFor="password">
                  Contraseña {editingId ? '(dejar en blanco para no cambiar)' : '*'}
                </Label>
                <Input
                  id="password"
                  type="password"
                  required={!editingId}
                  value={formData.password || ''}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••"
                  minLength={6}
                  autoComplete="new-password"
                />
              </div>
              <div>
                <Label htmlFor="nombre">Nombre *</Label>
                <Input
                  id="nombre"
                  type="text"
                  required
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="apellido">Apellido *</Label>
                <Input
                  id="apellido"
                  type="text"
                  required
                  value={formData.apellido}
                  onChange={(e) => setFormData({ ...formData, apellido: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="telefono">Teléfono</Label>
                <Input
                  id="telefono"
                  type="tel"
                  value={formData.telefono || ''}
                  onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                  placeholder="+51 999 888 777"
                />
              </div>
              <div>
                <Label htmlFor="rol">Rol *</Label>
                <Select
                  required
                  value={formData.rol || undefined}
                  onValueChange={(value) => setFormData({ ...formData, rol: value })}
                >
                  <SelectTrigger id="rol">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SUPER_ADMIN">Super Administrador</SelectItem>
                    <SelectItem value="ADMINISTRADOR">Administrador</SelectItem>
                    <SelectItem value="GERENTE">Gerente</SelectItem>
                    <SelectItem value="VENDEDOR">Vendedor</SelectItem>
                    <SelectItem value="MECANICO">Mecánico</SelectItem>
                    <SelectItem value="ALMACENERO">Almacenero</SelectItem>
                    <SelectItem value="CAJERO">Cajero</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {formData.rol !== 'SUPER_ADMIN' && (
                <div className="sm:col-span-2">
                  <Label htmlFor="sucursalId">Sucursal</Label>
                  <Select
                    value={formData.sucursalId || undefined}
                    onValueChange={(value) => setFormData({ ...formData, sucursalId: value })}
                  >
                    <SelectTrigger id="sucursalId">
                      <SelectValue placeholder="Seleccionar sucursal (opcional)" />
                    </SelectTrigger>
                    <SelectContent>
                      {sucursales.map((sucursal) => (
                        <SelectItem key={sucursal.id} value={sucursal.id}>
                          {sucursal.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {formData.rol === 'SUPER_ADMIN' && (
                <div className="sm:col-span-2 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                  <p className="text-sm text-yellow-800 dark:text-yellow-200 flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    El Super Administrador no requiere sucursal ni empresa. Tiene acceso a todas las empresas del sistema.
                  </p>
                </div>
              )}
              <div className="sm:col-span-2">
                <Button type="submit" className="w-full">
                  {editingId ? 'Actualizar' : 'Crear'} Usuario
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {usuarios.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="py-12 text-center">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No hay usuarios registrados</p>
            </CardContent>
          </Card>
        ) : (
          usuarios.map((usuario) => (
            <Card key={usuario.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Shield className="h-5 w-5 text-primary" />
                      {usuario.nombre} {usuario.apellido}
                    </CardTitle>
                    <div className="mt-2">
                      <Badge className={getRolBadgeColor(usuario.rol)}>
                        {usuario.rol}
                      </Badge>
                      {!usuario.activo && (
                        <Badge variant="danger" className="ml-2">Inactivo</Badge>
                      )}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="h-4 w-4" />
                    <span className="truncate">{usuario.email}</span>
                  </div>
                  {usuario.telefono && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-4 w-4" />
                      <span>{usuario.telefono}</span>
                    </div>
                  )}
                  {usuario.sucursal && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Building2 className="h-4 w-4" />
                      <span>{usuario.sucursal.nombre}</span>
                    </div>
                  )}
                  <div className="pt-3 flex gap-2">
                    <Button
                      onClick={() => handleEdit(usuario)}
                      variant="outline"
                      size="sm"
                      className="flex-1"
                    >
                      <Pencil className="h-4 w-4 mr-1" />
                      Editar
                    </Button>
                    <Button
                      onClick={() => handleDelete(usuario.id)}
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
