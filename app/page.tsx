'use client'

import { useEffect, useState } from 'react'
import {
  TrendingUp,
  DollarSign,
  Package,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Users,
  ShoppingBag,
  FileText,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AuthGuard } from '@/components/auth/auth-guard'

interface DashboardStats {
  ventas: {
    hoy: { total: number; cantidad: number }
    mes: { total: number; cantidad: number }
    porDia: Array<{ fecha: string; total: number; cantidad: number }>
  }
  ordenes: {
    pendientes: number
    completadas: number
  }
  inventario: {
    bajoStock: Array<{
      id: string
      codigo: string
      nombre: string
      cantidad: number
      stockMinimo: number
      categoria: string
      sucursal?: { nombre: string }
    }>
    total: number
    valorTotal: number
  }
  topAutopartes: Array<{
    codigo: string
    nombre: string
    categoria: string
    cantidadVendida: number
    totalVentas: number
  }>
  ventasPorSucursal: Array<{
    sucursal: string
    total: number
    cantidad: number
  }>
  ordenesCompraPendientes: number
  totalClientes: number
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [sucursalId, setSucursalId] = useState<string | null>(null)

  useEffect(() => {
    const savedBranch = localStorage.getItem('selectedBranch')
    setSucursalId(savedBranch)

    const handleBranchChange = (e: CustomEvent) => {
      setSucursalId(e.detail)
    }

    window.addEventListener('branchChanged', handleBranchChange as EventListener)

    return () => {
      window.removeEventListener('branchChanged', handleBranchChange as EventListener)
    }
  }, [])

  useEffect(() => {
    fetchStats()
  }, [sucursalId])

  const fetchStats = async () => {
    try {
      const url = sucursalId
        ? `/api/dashboard?sucursalId=${sucursalId}`
        : '/api/dashboard'
      const res = await fetch(url, { credentials: 'include' })
      const data = await res.json()
      setStats(data)
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <AuthGuard>
        <div className="p-6 lg:p-8 flex items-center justify-center py-24 text-gray-400">
          Cargando...
        </div>
      </AuthGuard>
    )
  }

  if (!stats) {
    return (
      <AuthGuard>
        <div className="p-6 lg:p-8 text-center text-gray-400">
          No se pudieron cargar las estadísticas
        </div>
      </AuthGuard>
    )
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency: 'PEN',
    }).format(value)
  }

  // Datos para gráfica de órdenes por estado
  const ordenesEstados = [
    { label: 'Pendientes', value: stats.ordenes.pendientes, color: 'bg-amber-400' },
    { label: 'Completadas', value: stats.ordenes.completadas, color: 'bg-green-500' },
  ]
  const maxOrdenes = Math.max(...ordenesEstados.map(e => e.value), 1)

  return (
    <AuthGuard>
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
          Dashboard
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground">
          Resumen de estadísticas y métricas del sistema
        </p>
      </div>

      {/* Tarjetas de Estadísticas Principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Ventas Hoy
            </CardTitle>
            <DollarSign className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {formatCurrency(stats.ventas.hoy.total)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.ventas.hoy.cantidad} transacciones
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Ventas del Mes
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {formatCurrency(stats.ventas.mes.total)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.ventas.mes.cantidad} transacciones
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Órdenes Pendientes
            </CardTitle>
            <Clock className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {stats.ordenes.pendientes}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.ordenes.completadas} completadas este mes
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Inventario
            </CardTitle>
            <Package className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {stats.inventario.total}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Valor: {formatCurrency(stats.inventario.valorTotal)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico de Ventas por Día */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Ventas de los Últimos 7 Días</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {stats.ventas.porDia.map((dia, index) => {
              const maxTotal = Math.max(...stats.ventas.porDia.map((d) => d.total))
              const percentage = maxTotal > 0 ? (dia.total / maxTotal) * 100 : 0

              return (
                <div key={index} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">
                      {new Date(dia.fecha).toLocaleDateString('es-PE', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                      })}
                    </span>
                    <span className="font-medium">{formatCurrency(dia.total)}</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-primary h-2 rounded-full transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Alertas de Stock Bajo */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              Stock Bajo ({stats.inventario.bajoStock.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats.inventario.bajoStock.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle2 className="h-12 w-12 mx-auto mb-2 text-green-500" />
                <p>No hay productos con stock bajo</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[400px] overflow-y-auto">
                {stats.inventario.bajoStock.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800"
                  >
                    <div className="flex-1">
                      <div className="font-medium text-sm">{item.nombre}</div>
                      <div className="text-xs text-muted-foreground">
                        {item.codigo} • {item.categoria}
                      </div>
                      {item.sucursal && (
                        <div className="text-xs text-muted-foreground mt-1">
                          📍 {item.sucursal.nombre}
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <Badge variant="danger" className="text-xs">
                        {item.cantidad} / {item.stockMinimo}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top 5 Autopartes Más Vendidas */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-600" />
              Top 5 Más Vendidas
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats.topAutopartes.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Package className="h-12 w-12 mx-auto mb-2" />
                <p>No hay datos de ventas este mes</p>
              </div>
            ) : (
              <div className="space-y-3">
                {stats.topAutopartes.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-green-600 text-white font-bold text-sm">
                        {index + 1}
                      </div>
                      <div>
                        <div className="font-medium text-sm">{item.nombre}</div>
                        <div className="text-xs text-muted-foreground">
                          {item.codigo} • {item.categoria}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-sm">
                        {item.cantidadVendida} uds
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatCurrency(item.totalVentas)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Comparación entre Sucursales */}
      {stats.ventasPorSucursal.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Ventas por Sucursal (Este Mes)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.ventasPorSucursal.map((sucursal, index) => {
                const maxTotal = Math.max(...stats.ventasPorSucursal.map((s) => s.total))
                const percentage = maxTotal > 0 ? (sucursal.total / maxTotal) * 100 : 0

                return (
                  <div key={index} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{sucursal.sucursal}</span>
                      <div className="text-right">
                        <div className="font-bold">{formatCurrency(sucursal.total)}</div>
                        <div className="text-xs text-muted-foreground">
                          {sucursal.cantidad} ventas
                        </div>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-purple-600 h-3 rounded-full transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Gráfica de Órdenes por Estado */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Órdenes — Estado actual
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {ordenesEstados.map((e, i) => (
              <div key={i} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground font-medium">{e.label}</span>
                  <span className="font-bold text-foreground">{e.value}</span>
                </div>
                <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-3 overflow-hidden">
                  <div
                    className={`${e.color} h-3 rounded-full transition-all duration-500`}
                    style={{ width: `${(e.value / maxOrdenes) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Estadísticas Adicionales */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Clientes Registrados
            </CardTitle>
            <Users className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {stats.totalClientes}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Órdenes de Compra Pendientes
            </CardTitle>
            <ShoppingBag className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {stats.ordenesCompraPendientes}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Órdenes Completadas
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {stats.ordenes.completadas}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Este mes</p>
          </CardContent>
        </Card>
      </div>
    </div>
    </AuthGuard>
  )
}
