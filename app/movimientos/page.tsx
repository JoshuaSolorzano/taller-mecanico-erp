'use client'

import { useEffect, useState } from 'react'
import { History, Plus, TrendingUp, TrendingDown, RefreshCw, Package, Calendar, User, FileText } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/components/ui/toast'
import { AuthGuard } from '@/components/auth/auth-guard'

interface Movimiento {
  id: string
  tipo: string
  cantidad: number
  cantidadAnterior: number
  cantidadNueva: number
  motivo?: string
  referencia?: string
  tipoReferencia?: string
  costo?: number
  usuario?: string
  createdAt: string
  autoParte: {
    id: string
    codigo: string
    nombre: string
    estadoParte: string
  }
}

interface AutoParte {
  id: string
  codigo: string
  nombre: string
  cantidad: number
}

export default function MovimientosPage() {
  const toast = useToast()
  const [movimientos, setMovimientos] = useState<Movimiento[]>([])
  const [autopartes, setAutopartes] = useState<AutoParte[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [filtroTipo, setFiltroTipo] = useState('')
  const [formData, setFormData] = useState({
    autoParteId: '',
    tipo: 'ENTRADA',
    cantidad: '',
    motivo: '',
    referencia: '',
    usuario: '',
  })

  useEffect(() => {
    fetchData()
  }, [filtroTipo])

  const fetchData = async () => {
    try {
      const url = filtroTipo && filtroTipo !== 'TODOS'
        ? `/api/movimientos?tipo=${filtroTipo}&limit=200`
        : '/api/movimientos?limit=200'

      const [movimientosRes, autopartesRes] = await Promise.all([
        fetch(url, { credentials: 'include' }),
        fetch('/api/autopartes?todos=true', { credentials: 'include' }),
      ])

      const [movimientosData, autopartesData] = await Promise.all([
        movimientosRes.json(),
        autopartesRes.json(),
      ])

      setMovimientos(movimientosData)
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
      const res = await fetch('/api/movimientos', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          cantidad: parseInt(formData.cantidad),
        }),
      })

      if (res.ok) {
        toast.success('Movimiento registrado')
        resetForm()
        fetchData()
      } else {
        const error = await res.json()
        toast.error(error.error || 'Error al crear movimiento')
      }
    } catch (error) {
      console.error('Error:', error)
      toast.error('Error al crear movimiento')
    }
  }

  const resetForm = () => {
    setFormData({
      autoParteId: '',
      tipo: 'ENTRADA',
      cantidad: '',
      motivo: '',
      referencia: '',
      usuario: '',
    })
    setShowForm(false)
  }

  const getTipoIcon = (tipo: string) => {
    switch (tipo) {
      case 'ENTRADA':
        return <TrendingUp className="h-4 w-4" />
      case 'SALIDA':
        return <TrendingDown className="h-4 w-4" />
      case 'AJUSTE':
        return <RefreshCw className="h-4 w-4" />
      case 'DEVOLUCION':
        return <TrendingUp className="h-4 w-4" />
      default:
        return <History className="h-4 w-4" />
    }
  }

  const getTipoVariant = (tipo: string): "default" | "secondary" | "outline" | "danger" => {
    switch (tipo) {
      case 'ENTRADA':
        return 'default'
      case 'SALIDA':
        return 'danger'
      case 'AJUSTE':
        return 'outline'
      case 'DEVOLUCION':
        return 'secondary'
      default:
        return 'secondary'
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('es-PE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency: 'PEN',
    }).format(amount)
  }

  // Calcular estadísticas
  const stats = {
    entradas: movimientos.filter(m => m.tipo === 'ENTRADA').reduce((acc, m) => acc + m.cantidad, 0),
    salidas: movimientos.filter(m => m.tipo === 'SALIDA').reduce((acc, m) => acc + m.cantidad, 0),
    ajustes: movimientos.filter(m => m.tipo === 'AJUSTE').length,
    devoluciones: movimientos.filter(m => m.tipo === 'DEVOLUCION').reduce((acc, m) => acc + m.cantidad, 0),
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
              <History className="h-10 w-10 text-primary" />
              Movimientos de Inventario
            </h1>
            <p className="text-muted-foreground">Historial y ajustes de inventario</p>
          </div>
          <Button size="lg" onClick={() => setShowForm(!showForm)} variant={showForm ? "outline" : "default"}>
            <Plus className="h-5 w-5 mr-2" />
            {showForm ? 'Cancelar' : 'Nuevo Ajuste'}
          </Button>
        </div>

        {/* Estadísticas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Entradas</p>
                  <p className="text-2xl font-bold text-primary">{stats.entradas}</p>
                </div>
                <div className="p-3 bg-primary/10 rounded-full">
                  <TrendingUp className="h-6 w-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Salidas</p>
                  <p className="text-2xl font-bold text-destructive">{stats.salidas}</p>
                </div>
                <div className="p-3 bg-destructive/10 rounded-full">
                  <TrendingDown className="h-6 w-6 text-destructive" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Ajustes</p>
                  <p className="text-2xl font-bold text-foreground">{stats.ajustes}</p>
                </div>
                <div className="p-3 bg-muted rounded-full">
                  <RefreshCw className="h-6 w-6 text-foreground" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Devoluciones</p>
                  <p className="text-2xl font-bold text-secondary">{stats.devoluciones}</p>
                </div>
                <div className="p-3 bg-secondary/10 rounded-full">
                  <TrendingUp className="h-6 w-6 text-secondary" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {showForm && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" />
                Nuevo Ajuste de Inventario
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="autoParteId">Autoparte *</Label>
                    <Select
                      required
                      value={formData.autoParteId || undefined}
                      onValueChange={(value) => setFormData({ ...formData, autoParteId: value })}
                    >
                      <SelectTrigger id="autoParteId">
                        <SelectValue placeholder="Seleccionar autoparte" />
                      </SelectTrigger>
                      <SelectContent>
                        {autopartes.map((ap) => (
                          <SelectItem key={ap.id} value={ap.id}>
                            {ap.nombre} - Stock: {ap.cantidad}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="tipo">Tipo de Movimiento *</Label>
                    <Select
                      required
                      value={formData.tipo || undefined}
                      onValueChange={(value) => setFormData({ ...formData, tipo: value })}
                    >
                      <SelectTrigger id="tipo">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ENTRADA">Entrada</SelectItem>
                        <SelectItem value="AJUSTE">Ajuste</SelectItem>
                        <SelectItem value="DEVOLUCION">Devolución</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="cantidad">
                      Cantidad * {formData.tipo === 'AJUSTE' && '(+/- para ajustes)'}
                    </Label>
                    <Input
                      id="cantidad"
                      type="number"
                      required
                      value={formData.cantidad}
                      onChange={(e) => setFormData({ ...formData, cantidad: e.target.value })}
                      placeholder={formData.tipo === 'AJUSTE' ? 'Ej: -5 o +10' : '10'}
                    />
                  </div>
                  <div>
                    <Label htmlFor="referencia">Referencia</Label>
                    <Input
                      id="referencia"
                      type="text"
                      value={formData.referencia}
                      onChange={(e) => setFormData({ ...formData, referencia: e.target.value })}
                      placeholder="Ej: Nota-001, Factura-123"
                    />
                  </div>
                  <div>
                    <Label htmlFor="usuario">Usuario/Responsable</Label>
                    <Input
                      id="usuario"
                      type="text"
                      value={formData.usuario}
                      onChange={(e) => setFormData({ ...formData, usuario: e.target.value })}
                      placeholder="Nombre del responsable"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="motivo">Motivo *</Label>
                  <Textarea
                    id="motivo"
                    required
                    value={formData.motivo}
                    onChange={(e) => setFormData({ ...formData, motivo: e.target.value })}
                    rows={3}
                    placeholder="Describe el motivo del movimiento"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <Button type="submit" variant="default" className="flex-1">
                    <Plus className="mr-2 h-4 w-4" />
                    Registrar Movimiento
                  </Button>
                  <Button type="button" onClick={resetForm} variant="outline">
                    Cancelar
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Filtros */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex gap-4">
              <div className="flex-1">
                <Label htmlFor="filtroTipo">Filtrar por Tipo</Label>
                <Select
                  value={filtroTipo || undefined}
                  onValueChange={setFiltroTipo}
                >
                  <SelectTrigger id="filtroTipo">
                    <SelectValue placeholder="Todos los tipos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TODOS">Todos</SelectItem>
                    <SelectItem value="ENTRADA">Entradas</SelectItem>
                    <SelectItem value="SALIDA">Salidas</SelectItem>
                    <SelectItem value="AJUSTE">Ajustes</SelectItem>
                    <SelectItem value="DEVOLUCION">Devoluciones</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Lista de movimientos */}
        <div className="space-y-3">
          {movimientos.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <History className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No hay movimientos registrados</h3>
                <p className="text-muted-foreground">
                  Los movimientos se registran automáticamente al recibir órdenes de compra o al realizar ventas
                </p>
              </CardContent>
            </Card>
          ) : (
            movimientos.map((movimiento) => (
              <Card key={movimiento.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge variant={getTipoVariant(movimiento.tipo)} className="flex items-center gap-1">
                          {getTipoIcon(movimiento.tipo)}
                          {movimiento.tipo}
                        </Badge>
                        <div className="flex items-center gap-2">
                          <Package className="h-4 w-4 text-muted-foreground" />
                          <span className="font-semibold text-foreground">{movimiento.autoParte.nombre}</span>
                          <Badge variant="outline" className="text-xs">
                            {movimiento.autoParte.codigo}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3 w-3" />
                          {formatDate(movimiento.createdAt)}
                        </div>
                        {movimiento.usuario && (
                          <div className="flex items-center gap-1.5">
                            <User className="h-3 w-3" />
                            {movimiento.usuario}
                          </div>
                        )}
                        {movimiento.referencia && (
                          <div className="flex items-center gap-1.5">
                            <FileText className="h-3 w-3" />
                            {movimiento.referencia}
                          </div>
                        )}
                      </div>
                      {movimiento.motivo && (
                        <p className="text-sm text-muted-foreground mt-2 italic">{movimiento.motivo}</p>
                      )}
                    </div>
                    <div className="text-left sm:text-right">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm text-muted-foreground">Cantidad:</span>
                        <span className={`text-xl font-bold ${
                          movimiento.tipo === 'ENTRADA' || movimiento.tipo === 'DEVOLUCION'
                            ? 'text-primary'
                            : movimiento.tipo === 'SALIDA'
                            ? 'text-destructive'
                            : 'text-foreground'
                        }`}>
                          {movimiento.tipo === 'ENTRADA' || movimiento.tipo === 'DEVOLUCION' ? '+' : movimiento.tipo === 'SALIDA' ? '-' : ''}
                          {movimiento.cantidad}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {movimiento.cantidadAnterior} → {movimiento.cantidadNueva}
                      </div>
                      {movimiento.costo && (
                        <div className="text-xs text-muted-foreground mt-1">
                          Costo: {formatCurrency(movimiento.costo)}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
    </AuthGuard>
  )
}
