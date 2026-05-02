'use client'

import { useEffect, useState } from 'react'
import { Package, Plus, Trash2, Hash, Tag, MapPin, DollarSign, AlertTriangle, Pencil, Truck, Barcode, FileDown } from 'lucide-react'
import { exportToExcel, EXCEL_COLUMNS } from '@/lib/exportExcel'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/toast'
import { AuthGuard } from '@/components/auth/auth-guard'

interface AutoParte {
  id: string
  codigo: string
  nombre: string
  descripcion?: string
  categoria: string
  marca?: string
  modelo?: string
  estadoParte: string
  cantidad: number
  stockMinimo: number
  precioCompra: number
  precioVenta: number
  ubicacion?: string
  codigoBarras?: string
  proveedor?: {
    id: string
    codigo: string
    nombre: string
  }
  _count?: {
    movimientos: number
  }
}

interface Proveedor {
  id: string
  nombre: string
}

export default function AutopartesPage() {
  const toast = useToast()
  const [autopartes, setAutopartes] = useState<AutoParte[]>([])
  const [proveedores, setProveedores] = useState<Proveedor[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    codigo: '',
    nombre: '',
    descripcion: '',
    categoria: '',
    marca: '',
    modelo: '',
    estadoParte: 'NUEVO',
    cantidad: '',
    stockMinimo: '5',
    precioCompra: '',
    precioVenta: '',
    ubicacion: '',
    codigoBarras: '',
    proveedorId: '',
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [autopartesRes, proveedoresRes] = await Promise.all([
        fetch('/api/autopartes?todos=true', { credentials: 'include' }),
        fetch('/api/proveedores', { credentials: 'include' }),
      ])

      if (!autopartesRes.ok) {
        throw new Error(`Error del servidor: ${autopartesRes.status}`)
      }

      const [autopartesData, proveedoresData] = await Promise.all([
        autopartesRes.json(),
        proveedoresRes.json(),
      ])

      setAutopartes(Array.isArray(autopartesData) ? autopartesData : (autopartesData?.data || []))
      setProveedores(Array.isArray(proveedoresData) ? proveedoresData : (proveedoresData?.data || []))
      setError(null)
    } catch (error) {
      console.error('Error al cargar datos:', error)
      setError('No se pudo conectar con la base de datos. Verifica la configuración en el archivo .env')
      setAutopartes([])
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const url = editingId ? `/api/autopartes/${editingId}` : '/api/autopartes'
      const method = editingId ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (res.ok) {
        toast.success(editingId ? 'Autoparte actualizada' : 'Autoparte creada')
        resetForm()
        fetchData()
      } else {
        const errorData = await res.json()
        toast.error(errorData.error || 'Error al guardar')
      }
    } catch (error) {
      console.error('Error:', error)
      toast.error('Error de conexión')
    }
  }

  const handleEdit = (autoparte: AutoParte) => {
    setFormData({
      codigo: autoparte.codigo,
      nombre: autoparte.nombre,
      descripcion: autoparte.descripcion || '',
      categoria: autoparte.categoria,
      marca: autoparte.marca || '',
      modelo: autoparte.modelo || '',
      estadoParte: autoparte.estadoParte,
      cantidad: autoparte.cantidad.toString(),
      stockMinimo: autoparte.stockMinimo.toString(),
      precioCompra: autoparte.precioCompra.toString(),
      precioVenta: autoparte.precioVenta.toString(),
      ubicacion: autoparte.ubicacion || '',
      codigoBarras: autoparte.codigoBarras || '',
      proveedorId: autoparte.proveedor?.id || '',
    })
    setEditingId(autoparte.id)
    setShowForm(true)
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }, 100)
  }

  const handleCancelEdit = () => {
    resetForm()
  }

  const resetForm = () => {
    setFormData({
      codigo: '',
      nombre: '',
      descripcion: '',
      categoria: '',
      marca: '',
      modelo: '',
      estadoParte: 'NUEVO',
      cantidad: '',
      stockMinimo: '5',
      precioCompra: '',
      precioVenta: '',
      ubicacion: '',
      codigoBarras: '',
      proveedorId: '',
    })
    setEditingId(null)
    setShowForm(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar esta autoparte?')) return

    try {
      await fetch(`/api/autopartes/${id}`, { method: 'DELETE', credentials: 'include' })
      fetchData()
    } catch (error) {
      console.error('Error:', error)
    }
  }

  if (loading) {
    return (
      <AuthGuard>
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="text-xl sm:text-2xl text-muted-foreground">Cargando...</div>
        </div>
      </AuthGuard>
    )
  }

  return (
    <AuthGuard>
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
            Inventario de Autopartes
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Gestiona el inventario de repuestos nuevos y usados
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => exportToExcel(autopartes, EXCEL_COLUMNS.autopartes, 'autopartes')}>
            <FileDown className="mr-2 h-4 w-4" />
            Excel
          </Button>
          <Button onClick={() => editingId ? handleCancelEdit() : setShowForm(!showForm)} variant={showForm ? "outline" : "default"}>
            <Plus className="mr-2 h-4 w-4" />
            {showForm ? 'Cancelar' : 'Nueva Autoparte'}
          </Button>
        </div>
      </div>

      {error && (
        <Card className="mb-6 border-destructive bg-destructive/10">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-destructive mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold text-destructive">Error de conexión</p>
                <p className="text-sm text-destructive/90 mt-1">{error}</p>
                <p className="text-xs text-destructive/80 mt-2">
                  Asegúrate de que PostgreSQL esté ejecutándose y que hayas configurado correctamente el archivo .env
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {showForm && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {editingId ? <Pencil className="h-5 w-5 text-primary" /> : <Package className="h-5 w-5 text-primary" />}
              {editingId ? 'Editar Autoparte' : 'Agregar Nueva Autoparte'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="codigo" className="flex items-center gap-2">
                  <Hash className="h-4 w-4 text-muted-foreground" />
                  Código *
                </Label>
                <Input
                  id="codigo"
                  type="text"
                  required
                  value={formData.codigo}
                  onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                  placeholder="Ej: FRN-001"
                />
              </div>
              <div>
                <Label htmlFor="nombre" className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-muted-foreground" />
                  Nombre *
                </Label>
                <Input
                  id="nombre"
                  type="text"
                  required
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  placeholder="Ej: Frenos de disco"
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="descripcion">Descripción</Label>
                <Textarea
                  id="descripcion"
                  value={formData.descripcion}
                  onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                  rows={2}
                  placeholder="Descripción detallada del producto"
                />
              </div>
              <div>
                <Label htmlFor="categoria" className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-muted-foreground" />
                  Categoría *
                </Label>
                <Select
                  required
                  value={formData.categoria || undefined}
                  onValueChange={(value) => setFormData({ ...formData, categoria: value })}
                >
                  <SelectTrigger id="categoria">
                    <SelectValue placeholder="Selecciona una categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MOTOR">Motor</SelectItem>
                    <SelectItem value="TRANSMISION">Transmisión</SelectItem>
                    <SelectItem value="FRENOS">Frenos</SelectItem>
                    <SelectItem value="SUSPENSION">Suspensión</SelectItem>
                    <SelectItem value="ELECTRICO">Sistema Eléctrico</SelectItem>
                    <SelectItem value="CARROCERIA">Carrocería</SelectItem>
                    <SelectItem value="NEUMATICOS">Neumáticos</SelectItem>
                    <SelectItem value="ACEITES_LUBRICANTES">Aceites y Lubricantes</SelectItem>
                    <SelectItem value="FILTROS">Filtros</SelectItem>
                    <SelectItem value="ILUMINACION">Iluminación</SelectItem>
                    <SelectItem value="ESCAPE">Sistema de Escape</SelectItem>
                    <SelectItem value="CLIMATIZACION">Climatización</SelectItem>
                    <SelectItem value="OTROS">Otros</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="estadoParte">Estado *</Label>
                <Select
                  required
                  value={formData.estadoParte || undefined}
                  onValueChange={(value) => setFormData({ ...formData, estadoParte: value })}
                >
                  <SelectTrigger id="estadoParte">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NUEVO">Nuevo</SelectItem>
                    <SelectItem value="USADO">Usado/Reconstruido</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="marca">Marca</Label>
                <Input
                  id="marca"
                  type="text"
                  value={formData.marca}
                  onChange={(e) => setFormData({ ...formData, marca: e.target.value })}
                  placeholder="Ej: Bosch, Denso"
                />
              </div>
              <div>
                <Label htmlFor="modelo">Compatible con Modelo</Label>
                <Input
                  id="modelo"
                  type="text"
                  value={formData.modelo}
                  onChange={(e) => setFormData({ ...formData, modelo: e.target.value })}
                  placeholder="Ej: Toyota Corolla 2020"
                />
              </div>
              <div>
                <Label htmlFor="cantidad" className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-muted-foreground" />
                  Cantidad *
                </Label>
                <Input
                  id="cantidad"
                  type="number"
                  required
                  value={formData.cantidad}
                  onChange={(e) => setFormData({ ...formData, cantidad: e.target.value })}
                  placeholder="0"
                />
              </div>
              <div>
                <Label htmlFor="stockMinimo">Stock Mínimo</Label>
                <Input
                  id="stockMinimo"
                  type="number"
                  value={formData.stockMinimo}
                  onChange={(e) => setFormData({ ...formData, stockMinimo: e.target.value })}
                  placeholder="5"
                />
              </div>
              <div>
                <Label htmlFor="precioCompra" className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                  Precio Compra *
                </Label>
                <Input
                  id="precioCompra"
                  type="number"
                  step="0.01"
                  required
                  value={formData.precioCompra}
                  onChange={(e) => setFormData({ ...formData, precioCompra: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label htmlFor="precioVenta" className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                  Precio Venta *
                </Label>
                <Input
                  id="precioVenta"
                  type="number"
                  step="0.01"
                  required
                  value={formData.precioVenta}
                  onChange={(e) => setFormData({ ...formData, precioVenta: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label htmlFor="ubicacion" className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  Ubicación
                </Label>
                <Input
                  id="ubicacion"
                  type="text"
                  value={formData.ubicacion}
                  onChange={(e) => setFormData({ ...formData, ubicacion: e.target.value })}
                  placeholder="Ej: Estante A-1"
                />
              </div>
              <div>
                <Label htmlFor="codigoBarras" className="flex items-center gap-2">
                  <Barcode className="h-4 w-4 text-muted-foreground" />
                  Código de Barras
                </Label>
                <Input
                  id="codigoBarras"
                  type="text"
                  value={formData.codigoBarras}
                  onChange={(e) => setFormData({ ...formData, codigoBarras: e.target.value })}
                  placeholder="Código de barras"
                />
              </div>
              <div>
                <Label htmlFor="proveedorId" className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-muted-foreground" />
                  Proveedor
                </Label>
                <Select
                  value={formData.proveedorId || undefined}
                  onValueChange={(value) => setFormData({ ...formData, proveedorId: value })}
                >
                  <SelectTrigger id="proveedorId">
                    <SelectValue placeholder="Seleccionar proveedor" />
                  </SelectTrigger>
                  <SelectContent>
                    {proveedores.map((proveedor) => (
                      <SelectItem key={proveedor.id} value={proveedor.id}>
                        {proveedor.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" variant="default" className="w-full">
                  {editingId ? <Pencil className="mr-2 h-4 w-4" /> : <Package className="mr-2 h-4 w-4" />}
                  {editingId ? 'Actualizar Autoparte' : 'Guardar Autoparte'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted border-b">
                <tr>
                  <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                    Código
                  </th>
                  <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                    Nombre
                  </th>
                  <th className="hidden sm:table-cell px-4 sm:px-6 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                    Categoría
                  </th>
                  <th className="hidden md:table-cell px-4 sm:px-6 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                    Estado
                  </th>
                  <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                    Stock
                  </th>
                  <th className="hidden md:table-cell px-4 sm:px-6 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                    Precio Venta
                  </th>
                  <th className="hidden lg:table-cell px-4 sm:px-6 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                    Proveedor
                  </th>
                  <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="bg-background divide-y divide-border">
                {autopartes.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center">
                      <Package className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                      <p className="text-muted-foreground">
                        No hay autopartes registradas. Agrega la primera.
                      </p>
                    </td>
                  </tr>
                ) : (
                  autopartes.map((autoparte) => (
                    <tr key={autoparte.id} className="hover:bg-muted/50 transition-colors">
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Hash className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium text-foreground">
                            {autoparte.codigo}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 sm:px-6 py-4">
                        <div className="text-sm font-medium text-foreground">
                          {autoparte.nombre}
                        </div>
                        {autoparte.marca && (
                          <div className="text-xs text-muted-foreground mt-1">
                            {autoparte.marca}
                          </div>
                        )}
                      </td>
                      <td className="hidden sm:table-cell px-4 sm:px-6 py-4 whitespace-nowrap">
                        <Badge variant="secondary" className="flex items-center gap-1 w-fit">
                          <Tag className="h-3 w-3" />
                          {autoparte.categoria}
                        </Badge>
                      </td>
                      <td className="hidden md:table-cell px-4 sm:px-6 py-4 whitespace-nowrap">
                        <Badge variant={autoparte.estadoParte === 'NUEVO' ? 'default' : 'outline'}>
                          {autoparte.estadoParte}
                        </Badge>
                      </td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                        <Badge variant={autoparte.cantidad < autoparte.stockMinimo ? "danger" : "default"} className="flex items-center gap-1 w-fit">
                          <Package className="h-3 w-3" />
                          {autoparte.cantidad}
                          {autoparte.cantidad < autoparte.stockMinimo && <AlertTriangle className="h-3 w-3 ml-1" />}
                        </Badge>
                      </td>
                      <td className="hidden md:table-cell px-4 sm:px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1 text-sm text-foreground">
                          <DollarSign className="h-4 w-4 text-muted-foreground" />
                          {autoparte.precioVenta.toFixed(2)}
                        </div>
                      </td>
                      <td className="hidden lg:table-cell px-4 sm:px-6 py-4 whitespace-nowrap">
                        {autoparte.proveedor ? (
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Truck className="h-4 w-4" />
                            {autoparte.proveedor.nombre}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex items-center gap-2">
                          <Button
                            onClick={() => handleEdit(autoparte)}
                            variant="default"
                            size="sm"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            onClick={() => handleDelete(autoparte.id)}
                            variant="danger"
                            size="sm"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
    </AuthGuard>
  )
}
