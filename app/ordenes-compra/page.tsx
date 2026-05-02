'use client'

import { useEffect, useState } from 'react'
import { ShoppingBag, Plus, Calendar, Truck, Package, DollarSign, CheckCircle, XCircle, Clock, Search } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { AuthGuard } from '@/components/auth/auth-guard'
import { useToast } from '@/components/ui/toast'

interface OrdenCompra {
  id: string
  numeroOrden: string
  fecha: string
  fechaEsperada?: string
  fechaRecibida?: string
  estado: string
  subtotal: number
  descuento: number
  impuesto: number
  costoEnvio: number
  total: number
  metodoPago: string
  estadoPago: string
  observaciones?: string
  responsable?: string
  proveedor: {
    id: string
    codigo: string
    nombre: string
  }
  items: Array<{
    id: string
    cantidad: number
    cantidadRecibida: number
    precioUnitario: number
    descuento: number
    subtotal: number
    autoParte: {
      id: string
      codigo: string
      nombre: string
      estadoParte: string
    }
  }>
  _count?: {
    items: number
  }
}

interface Proveedor {
  id: string
  nombre: string
}

interface AutoParte {
  id: string
  codigo: string
  nombre: string
  estadoParte: string
  precioCompra: number
}

export default function OrdenesCompraPage() {
  const toast = useToast()
  const [ordenes, setOrdenes] = useState<OrdenCompra[]>([])
  const [proveedores, setProveedores] = useState<Proveedor[]>([])
  const [autopartes, setAutopartes] = useState<AutoParte[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [filtro, setFiltro] = useState('')
  const [formData, setFormData] = useState({
    numeroOrden: '',
    proveedorId: '',
    fechaEsperada: '',
    descuento: '0',
    impuesto: '0',
    costoEnvio: '0',
    metodoPago: 'TRANSFERENCIA',
    observaciones: '',
    responsable: '',
  })
  const [items, setItems] = useState<Array<{
    autoParteId: string
    cantidad: string
    precioUnitario: string
    descuento: string
  }>>([])

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [ordenesRes, proveedoresRes, autopartesRes] = await Promise.all([
        fetch('/api/ordenes-compra', { credentials: 'include' }),
        fetch('/api/proveedores', { credentials: 'include' }),
        fetch('/api/autopartes?todos=true', { credentials: 'include' }),
      ])

      const [ordenesData, proveedoresData, autopartesData] = await Promise.all([
        ordenesRes.json(),
        proveedoresRes.json(),
        autopartesRes.json(),
      ])

      setOrdenes(Array.isArray(ordenesData) ? ordenesData : (ordenesData?.data || []))
      setProveedores(Array.isArray(proveedoresData) ? proveedoresData : (proveedoresData?.data || []))
      setAutopartes(Array.isArray(autopartesData) ? autopartesData : (autopartesData?.data || []))
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch('/api/ordenes-compra', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          items: items.map(item => ({
            autoParteId: item.autoParteId,
            cantidad: parseInt(item.cantidad),
            precioUnitario: parseFloat(item.precioUnitario),
            descuento: parseFloat(item.descuento || '0'),
          })),
        }),
      })

      if (res.ok) {
        resetForm()
        fetchData()
      }
    } catch (error) {
      console.error('Error:', error)
    }
  }

  const addItem = () => {
    setItems([...items, { autoParteId: '', cantidad: '1', precioUnitario: '', descuento: '0' }])
  }

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index))
  }

  const updateItem = (index: number, field: string, value: string) => {
    const newItems = [...items]
    newItems[index] = { ...newItems[index], [field]: value }

    if (field === 'autoParteId') {
      const autoparte = autopartes.find(ap => ap.id === value)
      if (autoparte) {
        newItems[index].precioUnitario = autoparte.precioCompra.toString()
      }
    }

    setItems(newItems)
  }

  const resetForm = () => {
    setFormData({
      numeroOrden: '',
      proveedorId: '',
      fechaEsperada: '',
      descuento: '0',
      impuesto: '0',
      costoEnvio: '0',
      metodoPago: 'TRANSFERENCIA',
      observaciones: '',
      responsable: '',
    })
    setItems([])
    setShowForm(false)
  }

  const handleRecibir = async (ordenId: string, items: OrdenCompra['items']) => {
    const itemsRecibidos = items.map(item => ({
      itemId: item.id,
      cantidadRecibida: item.cantidad - item.cantidadRecibida,
    }))

    if (confirm('¿Confirmar recepción completa de esta orden?')) {
      try {
        await fetch(`/api/ordenes-compra/${ordenId}/recibir`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            itemsRecibidos,
            fechaRecibida: new Date().toISOString(),
            usuario: 'Sistema',
          }),
        })
        fetchData()
      } catch (error) {
        console.error('Error:', error)
      }
    }
  }

  const ordenesFiltradas = ordenes.filter((orden) =>
    orden.numeroOrden.toLowerCase().includes(filtro.toLowerCase()) ||
    orden.proveedor.nombre.toLowerCase().includes(filtro.toLowerCase())
  )

  const getEstadoVariant = (estado: string): "default" | "secondary" | "outline" | "danger" => {
    switch (estado) {
      case 'RECIBIDA': return 'default'
      case 'CONFIRMADA': return 'secondary'
      case 'EN_TRANSITO': return 'outline'
      case 'PENDIENTE': return 'secondary'
      case 'CANCELADA': return 'danger'
      default: return 'secondary'
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency: 'PEN',
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-PE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center text-muted-foreground">Cargando...</div>
        </div>
      </div>
    )
  }

  return (
    <AuthGuard>
    <div className="min-h-screen bg-background p-4 sm:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2 flex items-center gap-3">
              <ShoppingBag className="h-10 w-10 text-primary" />
              Órdenes de Compra
            </h1>
            <p className="text-muted-foreground">Gestiona las órdenes de compra a proveedores</p>
          </div>
          <Button size="lg" onClick={() => setShowForm(!showForm)} variant={showForm ? "outline" : "default"}>
            <Plus className="h-5 w-5 mr-2" />
            {showForm ? 'Cancelar' : 'Nueva Orden'}
          </Button>
        </div>

        {showForm && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-primary" />
                Nueva Orden de Compra
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="numeroOrden">Número de Orden *</Label>
                    <Input
                      id="numeroOrden"
                      type="text"
                      required
                      value={formData.numeroOrden}
                      onChange={(e) => setFormData({ ...formData, numeroOrden: e.target.value })}
                      placeholder="OC-001"
                    />
                  </div>
                  <div>
                    <Label htmlFor="proveedorId">Proveedor *</Label>
                    <Select
                      required
                      value={formData.proveedorId}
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
                  <div>
                    <Label htmlFor="fechaEsperada">Fecha Esperada</Label>
                    <Input
                      id="fechaEsperada"
                      type="date"
                      value={formData.fechaEsperada}
                      onChange={(e) => setFormData({ ...formData, fechaEsperada: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="responsable">Responsable</Label>
                    <Input
                      id="responsable"
                      type="text"
                      value={formData.responsable}
                      onChange={(e) => setFormData({ ...formData, responsable: e.target.value })}
                      placeholder="Nombre del responsable"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-3">
                    <Label>Items de la Orden *</Label>
                    <Button type="button" onClick={addItem} variant="secondary" size="sm">
                      <Plus className="mr-1 h-3 w-3" />
                      Agregar Item
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {items.map((item, index) => (
                      <div key={index} className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-5">
                          <Select
                            value={item.autoParteId}
                            onValueChange={(value) => updateItem(index, 'autoParteId', value)}
                            required
                          >
                            <SelectTrigger className="h-9">
                              <SelectValue placeholder="Seleccionar autoparte" />
                            </SelectTrigger>
                            <SelectContent>
                              {autopartes.map((ap) => (
                                <SelectItem key={ap.id} value={ap.id}>
                                  {ap.nombre} ({ap.estadoParte})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <Input
                          type="number"
                          placeholder="Cant."
                          value={item.cantidad}
                          onChange={(e) => updateItem(index, 'cantidad', e.target.value)}
                          className="col-span-2 h-9"
                          required
                          min="1"
                        />
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="Precio"
                          value={item.precioUnitario}
                          onChange={(e) => updateItem(index, 'precioUnitario', e.target.value)}
                          className="col-span-3 h-9"
                          required
                        />
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="Desc."
                          value={item.descuento}
                          onChange={(e) => updateItem(index, 'descuento', e.target.value)}
                          className="col-span-2 h-9"
                        />
                        <Button
                          type="button"
                          onClick={() => removeItem(index)}
                          variant="danger"
                          size="sm"
                          className="col-span-1 h-9"
                        >
                          <XCircle className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="descuento">Descuento General</Label>
                    <Input
                      id="descuento"
                      type="number"
                      step="0.01"
                      value={formData.descuento}
                      onChange={(e) => setFormData({ ...formData, descuento: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="impuesto">Impuesto (IGV)</Label>
                    <Input
                      id="impuesto"
                      type="number"
                      step="0.01"
                      value={formData.impuesto}
                      onChange={(e) => setFormData({ ...formData, impuesto: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="costoEnvio">Costo de Envío</Label>
                    <Input
                      id="costoEnvio"
                      type="number"
                      step="0.01"
                      value={formData.costoEnvio}
                      onChange={(e) => setFormData({ ...formData, costoEnvio: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="observaciones">Observaciones</Label>
                  <Textarea
                    id="observaciones"
                    value={formData.observaciones}
                    onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
                    rows={2}
                    placeholder="Notas adicionales sobre la orden"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <Button type="submit" variant="default" className="flex-1">
                    <ShoppingBag className="mr-2 h-4 w-4" />
                    Crear Orden de Compra
                  </Button>
                  <Button type="button" onClick={resetForm} variant="outline">
                    Cancelar
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Buscar por número de orden o proveedor..."
                value={filtro}
                onChange={(e) => setFiltro(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6">
          {ordenesFiltradas.map((orden) => (
            <Card key={orden.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="border-b">
                <div className="flex flex-col lg:flex-row justify-between items-start gap-4">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-3 mb-3">
                      <CardTitle className="text-xl flex items-center gap-2">
                        <ShoppingBag className="h-5 w-5 text-primary" />
                        {orden.numeroOrden}
                      </CardTitle>
                      <Badge variant={getEstadoVariant(orden.estado)}>
                        {orden.estado}
                      </Badge>
                      <Badge variant={orden.estadoPago === 'PAGADO' ? 'default' : 'secondary'}>
                        {orden.estadoPago}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-4 w-4" />
                        {formatDate(orden.fecha)}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Truck className="h-4 w-4" />
                        {orden.proveedor.nombre}
                      </div>
                      {orden.fechaEsperada && (
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-4 w-4" />
                          Esp: {formatDate(orden.fechaEsperada)}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-left lg:text-right">
                    <div className="text-3xl font-bold text-primary mb-1">{formatCurrency(orden.total)}</div>
                    <div className="text-sm font-medium text-muted-foreground">{orden.metodoPago}</div>
                    {orden.estado === 'CONFIRMADA' && (
                      <Button
                        size="sm"
                        className="mt-2"
                        onClick={() => handleRecibir(orden.id, orden.items)}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Recibir Orden
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-6 space-y-6">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Package className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold text-foreground">Items ({orden.items.length})</h3>
                  </div>
                  <div className="space-y-2">
                    {orden.items.map((item, index) => (
                      <div key={index} className="flex justify-between items-center bg-muted/50 rounded-lg p-3 hover:bg-muted transition-colors">
                        <div className="flex-1">
                          <div className="font-medium text-foreground">{item.autoParte.nombre}</div>
                          <div className="text-sm text-muted-foreground">
                            Código: {item.autoParte.codigo} • {item.autoParte.estadoParte}
                          </div>
                          {item.cantidadRecibida > 0 && (
                            <div className="text-sm text-primary mt-1">
                              Recibido: {item.cantidadRecibida} de {item.cantidad}
                            </div>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="font-medium text-foreground">
                            {item.cantidad} x {formatCurrency(item.precioUnitario)}
                          </div>
                          <div className="text-sm font-semibold text-primary">{formatCurrency(item.subtotal)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between text-foreground">
                    <span className="text-muted-foreground">Subtotal:</span>
                    <span className="font-medium">{formatCurrency(orden.subtotal)}</span>
                  </div>
                  {orden.descuento > 0 && (
                    <div className="flex justify-between text-foreground">
                      <span className="text-muted-foreground">Descuento:</span>
                      <span className="font-medium">-{formatCurrency(orden.descuento)}</span>
                    </div>
                  )}
                  {orden.impuesto > 0 && (
                    <div className="flex justify-between text-foreground">
                      <span className="text-muted-foreground">Impuesto:</span>
                      <span className="font-medium">{formatCurrency(orden.impuesto)}</span>
                    </div>
                  )}
                  {orden.costoEnvio > 0 && (
                    <div className="flex justify-between text-foreground">
                      <span className="text-muted-foreground">Costo Envío:</span>
                      <span className="font-medium">{formatCurrency(orden.costoEnvio)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-bold border-t pt-2">
                    <span>Total:</span>
                    <span className="text-primary">{formatCurrency(orden.total)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {ordenesFiltradas.length === 0 && (
            <Card>
              <CardContent className="p-12 text-center">
                <ShoppingBag className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No se encontraron órdenes</h3>
                <p className="text-muted-foreground">
                  {filtro ? 'Intenta con otro término de búsqueda' : 'Comienza creando tu primera orden de compra'}
                </p>
                {!filtro && (
                  <Button className="mt-6" size="lg" onClick={() => setShowForm(true)}>
                    <Plus className="h-5 w-5 mr-2" />
                    Crear primera orden
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
    </AuthGuard>
  )
}
