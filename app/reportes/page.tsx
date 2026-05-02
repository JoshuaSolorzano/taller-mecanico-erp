'use client'

import { useEffect, useState } from 'react'
import { FileText, TrendingUp, Package, DollarSign, Users, Download, Calendar, Filter, Wrench, AlertCircle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/toast'

type TipoReporte = 'ventas' | 'inventario' | 'rentabilidad' | 'kardex' | 'proveedores' | 'mecanicos' | 'cuentas-por-cobrar'

export default function ReportesPage() {
  const toast = useToast()
  const [tipoReporte, setTipoReporte] = useState<TipoReporte>('ventas')
  const [loading, setLoading] = useState(false)
  const [reporteData, setReporteData] = useState<any>(null)
  const [sucursalId, setSucursalId] = useState<string>('')
  const [sucursales, setSucursales] = useState<any[]>([])
  const [filtros, setFiltros] = useState({
    fechaInicio: '',
    fechaFin: '',
    clienteId: '',
    proveedorId: '',
    productoId: '',
    categoria: '',
    agruparPor: 'dia',
    soloStockBajo: false,
    tipoMovimiento: '',
  })

  useEffect(() => {
    fetchSucursales()
    const savedBranch = localStorage.getItem('selectedBranch')
    if (savedBranch) {
      setSucursalId(savedBranch)
    }
  }, [])

  const fetchSucursales = async () => {
    try {
      const res = await fetch('/api/sucursales', { credentials: 'include' })
      const data = await res.json()
      setSucursales(data)
    } catch (error) {
      console.error('Error fetching sucursales:', error)
    }
  }

  const generarReporte = async () => {
    setLoading(true)
    setReporteData(null)

    try {
      let url = `/api/reportes/${tipoReporte}?`
      const params = new URLSearchParams()

      if (sucursalId) params.append('sucursalId', sucursalId)
      if (filtros.fechaInicio) params.append('fechaInicio', filtros.fechaInicio)
      if (filtros.fechaFin) params.append('fechaFin', filtros.fechaFin)

      if (tipoReporte === 'ventas') {
        if (filtros.clienteId) params.append('clienteId', filtros.clienteId)
        params.append('agruparPor', filtros.agruparPor)
      } else if (tipoReporte === 'inventario') {
        if (filtros.categoria) params.append('categoria', filtros.categoria)
        if (filtros.proveedorId) params.append('proveedorId', filtros.proveedorId)
        params.append('soloStockBajo', String(filtros.soloStockBajo))
        params.append('agruparPor', filtros.agruparPor)
      } else if (tipoReporte === 'rentabilidad') {
        params.append('agruparPor', filtros.agruparPor)
      } else if (tipoReporte === 'kardex') {
        if (!filtros.productoId) {
          toast.error('Debes seleccionar un producto para el Kardex')
          setLoading(false)
          return
        }
        params.append('productoId', filtros.productoId)
        if (filtros.tipoMovimiento) params.append('tipoMovimiento', filtros.tipoMovimiento)
      } else if (tipoReporte === 'proveedores') {
        if (filtros.proveedorId) params.append('proveedorId', filtros.proveedorId)
      } else if (tipoReporte === 'mecanicos') {
        params.set('fechaDesde', filtros.fechaInicio)
        params.set('fechaHasta', filtros.fechaFin)
      } else if (tipoReporte === 'cuentas-por-cobrar') {
        // Sin filtros adicionales — carga todo lo pendiente
      }

      url += params.toString()

      const res = await fetch(url, { credentials: 'include' })
      const data = await res.json()
      setReporteData(data)
    } catch (error) {
      console.error('Error generating report:', error)
    } finally {
      setLoading(false)
    }
  }

  const exportarPDF = () => {
    if (!reporteData) return
    const titulo = tiposReporte.find(t => t.value === tipoReporte)?.label || tipoReporte
    const fecha = new Date().toLocaleDateString('es', { day: '2-digit', month: '2-digit', year: 'numeric' })

    // Construir tabla HTML según tipo
    let tablaHtml = ''
    if (tipoReporte === 'ventas' && reporteData.datosAgrupados) {
      tablaHtml = `<table><thead><tr><th>Período</th><th>Ventas</th><th>Total</th></tr></thead><tbody>
        ${reporteData.datosAgrupados.map((r: any) => `<tr><td>${r.fecha || r.periodo || r.cliente?.nombre || 'N/A'}</td><td>${r.cantidad}</td><td>$${(r.total||0).toFixed(2)}</td></tr>`).join('')}
      </tbody></table>`
    } else if (tipoReporte === 'inventario' && reporteData.productos) {
      tablaHtml = `<table><thead><tr><th>Código</th><th>Nombre</th><th>Categoría</th><th>Stock</th><th>P.Venta</th></tr></thead><tbody>
        ${reporteData.productos.map((r: any) => `<tr><td>${r.codigo}</td><td>${r.nombre}</td><td>${r.categoria}</td><td>${r.cantidad}</td><td>$${(r.precioVenta||0).toFixed(2)}</td></tr>`).join('')}
      </tbody></table>`
    } else if (tipoReporte === 'rentabilidad' && reporteData.productos) {
      tablaHtml = `<table><thead><tr><th>Producto</th><th>Categoría</th><th>Vendido</th><th>Costo</th><th>Utilidad</th><th>Margen</th></tr></thead><tbody>
        ${reporteData.productos.map((r: any) => `<tr><td>${r.nombre}</td><td>${r.categoria}</td><td>$${(r.totalVendido||0).toFixed(2)}</td><td>$${(r.costoTotal||0).toFixed(2)}</td><td>$${(r.utilidad||0).toFixed(2)}</td><td>${(r.margen||0).toFixed(1)}%</td></tr>`).join('')}
      </tbody></table>`
    } else if (tipoReporte === 'kardex' && reporteData.movimientos) {
      tablaHtml = `<table><thead><tr><th>Fecha</th><th>Tipo</th><th>Cantidad</th><th>Saldo</th></tr></thead><tbody>
        ${reporteData.movimientos.map((r: any) => `<tr><td>${new Date(r.fecha||r.createdAt).toLocaleDateString('es')}</td><td>${r.tipo}</td><td>${r.cantidad}</td><td>${r.saldoFinal||'–'}</td></tr>`).join('')}
      </tbody></table>`
    } else if (tipoReporte === 'proveedores' && reporteData.proveedores) {
      tablaHtml = `<table><thead><tr><th>Proveedor</th><th>Órdenes</th><th>Total Compras</th></tr></thead><tbody>
        ${reporteData.proveedores.map((r: any) => `<tr><td>${r.nombre}</td><td>${r.totalOrdenes}</td><td>$${(r.totalCompras||0).toFixed(2)}</td></tr>`).join('')}
      </tbody></table>`
    } else if (tipoReporte === 'mecanicos' && Array.isArray(reporteData)) {
      tablaHtml = `<table><thead><tr><th>Mecánico</th><th>Especialidad</th><th>Total órdenes</th><th>Completadas</th><th>Tasa %</th><th>Total facturado</th><th>T.promedio (días)</th></tr></thead><tbody>
        ${reporteData.map((r: any) => `<tr><td>${r.nombre} ${r.apellido}</td><td>${r.especialidad||'–'}</td><td>${r.totalOrdenes}</td><td>${r.ordenesCompletadas}</td><td>${r.tasaCompletado}%</td><td>$${(r.totalFacturado||0).toFixed(2)}</td><td>${r.tiempoPromedioCompletado}</td></tr>`).join('')}
      </tbody></table>`
    }

    const w = window.open('', '_blank', 'width=900,height=700')
    if (!w) return
    w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Reporte ${titulo}</title>
      <style>
        * { margin:0; padding:0; box-sizing:border-box; }
        body { font-family:Arial,sans-serif; font-size:12px; padding:24px; color:#111; }
        h1 { font-size:18px; margin-bottom:4px; }
        .sub { color:#555; font-size:11px; margin-bottom:20px; }
        table { width:100%; border-collapse:collapse; margin-top:12px; }
        th { background:#f0f0f0; padding:7px 10px; text-align:left; font-size:11px; text-transform:uppercase; border-bottom:2px solid #ccc; }
        td { padding:6px 10px; border-bottom:1px solid #eee; }
        tr:nth-child(even) { background:#fafafa; }
        @media print { body { padding:12px; } }
      </style></head><body>
      <h1>Reporte de ${titulo}</h1>
      <p class="sub">Generado el ${fecha}</p>
      ${tablaHtml}
      </body></html>`)
    w.document.close()
    w.focus()
    setTimeout(() => { w.print(); w.close() }, 400)
  }

  const exportarCSV = () => {
    if (!reporteData) return
    const titulo = tiposReporte.find(t => t.value === tipoReporte)?.label || tipoReporte
    let rows: string[][] = []

    if (tipoReporte === 'ventas' && reporteData.datosAgrupados) {
      rows = [['Período', 'Cantidad ventas', 'Total'],
        ...reporteData.datosAgrupados.map((r: any) => [
          r.fecha || r.periodo || r.cliente?.nombre || 'N/A',
          String(r.cantidad || 0),
          (r.total || 0).toFixed(2),
        ])]
    } else if (tipoReporte === 'inventario' && reporteData.productos) {
      rows = [['Código', 'Nombre', 'Categoría', 'Cantidad', 'Stock mínimo', 'P.Compra', 'P.Venta'],
        ...reporteData.productos.map((r: any) => [
          r.codigo, r.nombre, r.categoria,
          String(r.cantidad), String(r.stockMinimo),
          (r.precioCompra||0).toFixed(2), (r.precioVenta||0).toFixed(2),
        ])]
    } else if (tipoReporte === 'rentabilidad' && reporteData.productos) {
      rows = [['Nombre', 'Categoría', 'Total vendido', 'Costo total', 'Utilidad', 'Margen %'],
        ...reporteData.productos.map((r: any) => [
          r.nombre, r.categoria,
          (r.totalVendido||0).toFixed(2), (r.costoTotal||0).toFixed(2),
          (r.utilidad||0).toFixed(2), (r.margen||0).toFixed(2),
        ])]
    } else if (tipoReporte === 'kardex' && reporteData.movimientos) {
      rows = [['Fecha', 'Tipo', 'Cantidad', 'Costo', 'Descripción'],
        ...reporteData.movimientos.map((r: any) => [
          new Date(r.fecha||r.createdAt).toLocaleDateString('es'),
          r.tipo, String(r.cantidad),
          (r.costo||0).toFixed(2), r.descripcion || '',
        ])]
    } else if (tipoReporte === 'proveedores' && reporteData.proveedores) {
      rows = [['Proveedor', 'Total órdenes', 'Total compras', 'Órdenes completadas'],
        ...reporteData.proveedores.map((r: any) => [
          r.nombre, String(r.totalOrdenes),
          (r.totalCompras||0).toFixed(2), String(r.ordenesCompletadas||0),
        ])]
    } else if (tipoReporte === 'mecanicos' && Array.isArray(reporteData)) {
      rows = [['Mecánico', 'Especialidad', 'Total órdenes', 'Completadas', 'En proceso', 'Tasa %', 'Total facturado', 'Promedio orden', 'T.promedio (días)'],
        ...reporteData.map((r: any) => [
          `${r.nombre} ${r.apellido}`, r.especialidad || '',
          String(r.totalOrdenes), String(r.ordenesCompletadas), String(r.ordenesEnProceso),
          String(r.tasaCompletado), (r.totalFacturado||0).toFixed(2),
          (r.promedioOrden||0).toFixed(2), String(r.tiempoPromedioCompletado),
        ])]
    } else if (tipoReporte === 'cuentas-por-cobrar' && reporteData?.porCliente) {
      rows = [['Cliente', 'Total deuda', 'Documentos pendientes'],
        ...reporteData.porCliente.map((r: any) => [
          r.nombre,
          (r.totalDeuda || 0).toFixed(2),
          String(r.items),
        ])]
    }

    if (rows.length === 0) return
    const csv = rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `reporte-${titulo.toLowerCase()}-${new Date().toISOString().slice(0,10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency: 'PEN',
    }).format(value)
  }

  const tiposReporte = [
    { value: 'ventas', label: 'Ventas', icon: TrendingUp, color: 'text-green-600' },
    { value: 'inventario', label: 'Inventario', icon: Package, color: 'text-blue-600' },
    { value: 'rentabilidad', label: 'Rentabilidad', icon: DollarSign, color: 'text-purple-600' },
    { value: 'kardex', label: 'Kardex', icon: FileText, color: 'text-orange-600' },
    { value: 'proveedores', label: 'Proveedores', icon: Users, color: 'text-indigo-600' },
    { value: 'mecanicos', label: 'Mecánicos', icon: Wrench, color: 'text-teal-600' },
    { value: 'cuentas-por-cobrar', label: 'Por Cobrar', icon: AlertCircle, color: 'text-red-600' },
  ]

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2 flex items-center gap-3">
          <FileText className="h-8 w-8 text-primary" />
          Sistema de Reportes
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground">
          Genera reportes detallados y análisis de tu negocio
        </p>
      </div>

      {/* Selector de Tipo de Reporte */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {tiposReporte.map((tipo) => {
          const Icon = tipo.icon
          return (
            <button
              key={tipo.value}
              onClick={() => {
                setTipoReporte(tipo.value as TipoReporte)
                setReporteData(null)
              }}
              className={`p-4 rounded-lg border-2 transition-all ${
                tipoReporte === tipo.value
                  ? 'border-primary bg-primary/5'
                  : 'border-gray-200 dark:border-gray-700 hover:border-primary/50'
              }`}
            >
              <Icon className={`h-6 w-6 mx-auto mb-2 ${tipo.color}`} />
              <p className="text-sm font-medium text-center">{tipo.label}</p>
            </button>
          )
        })}
      </div>

      {/* Filtros */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-primary" />
            Filtros de Búsqueda
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Sucursal */}
            <div>
              <Label htmlFor="sucursal">Sucursal</Label>
              <select
                id="sucursal"
                value={sucursalId}
                onChange={(e) => setSucursalId(e.target.value)}
                className="w-full mt-1 px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="">Todas las sucursales</option>
                {sucursales.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </div>

            {/* Fecha Inicio */}
            <div>
              <Label htmlFor="fechaInicio">Fecha Inicio</Label>
              <Input
                id="fechaInicio"
                type="date"
                value={filtros.fechaInicio}
                onChange={(e) => setFiltros({ ...filtros, fechaInicio: e.target.value })}
              />
            </div>

            {/* Fecha Fin */}
            <div>
              <Label htmlFor="fechaFin">Fecha Fin</Label>
              <Input
                id="fechaFin"
                type="date"
                value={filtros.fechaFin}
                onChange={(e) => setFiltros({ ...filtros, fechaFin: e.target.value })}
              />
            </div>

            {/* Filtros específicos por tipo de reporte */}
            {tipoReporte === 'ventas' && (
              <div>
                <Label htmlFor="agruparPorVentas">Agrupar Por</Label>
                <select
                  id="agruparPorVentas"
                  value={filtros.agruparPor}
                  onChange={(e) => setFiltros({ ...filtros, agruparPor: e.target.value })}
                  className="w-full mt-1 px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="dia">Día</option>
                  <option value="mes">Mes</option>
                  <option value="cliente">Cliente</option>
                  <option value="sucursal">Sucursal</option>
                </select>
              </div>
            )}

            {tipoReporte === 'inventario' && (
              <>
                <div>
                  <Label htmlFor="categoria">Categoría</Label>
                  <Input
                    id="categoria"
                    type="text"
                    placeholder="Filtrar por categoría"
                    value={filtros.categoria}
                    onChange={(e) => setFiltros({ ...filtros, categoria: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="agruparPorInventario">Agrupar Por</Label>
                  <select
                    id="agruparPorInventario"
                    value={filtros.agruparPor}
                    onChange={(e) => setFiltros({ ...filtros, agruparPor: e.target.value })}
                    className="w-full mt-1 px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="producto">Producto</option>
                    <option value="categoria">Categoría</option>
                    <option value="sucursal">Sucursal</option>
                    <option value="proveedor">Proveedor</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <div className="flex items-center space-x-2">
                    <input
                      id="soloStockBajo"
                      type="checkbox"
                      checked={filtros.soloStockBajo}
                      onChange={(e) => setFiltros({ ...filtros, soloStockBajo: e.target.checked })}
                      className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                    />
                    <Label htmlFor="soloStockBajo" className="cursor-pointer">
                      Solo stock bajo
                    </Label>
                  </div>
                </div>
              </>
            )}

            {tipoReporte === 'rentabilidad' && (
              <div>
                <Label htmlFor="agruparPorRentabilidad">Agrupar Por</Label>
                <select
                  id="agruparPorRentabilidad"
                  value={filtros.agruparPor}
                  onChange={(e) => setFiltros({ ...filtros, agruparPor: e.target.value })}
                  className="w-full mt-1 px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="producto">Producto</option>
                  <option value="categoria">Categoría</option>
                  <option value="sucursal">Sucursal</option>
                  <option value="periodo">Período</option>
                </select>
              </div>
            )}

            {tipoReporte === 'kardex' && (
              <>
                <div>
                  <Label htmlFor="productoId">ID del Producto *</Label>
                  <Input
                    id="productoId"
                    type="text"
                    placeholder="ID del producto"
                    value={filtros.productoId}
                    onChange={(e) => setFiltros({ ...filtros, productoId: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="tipoMovimiento">Tipo de Movimiento</Label>
                  <select
                    id="tipoMovimiento"
                    value={filtros.tipoMovimiento}
                    onChange={(e) => setFiltros({ ...filtros, tipoMovimiento: e.target.value })}
                    className="w-full mt-1 px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="">Todos</option>
                    <option value="ENTRADA">Entrada</option>
                    <option value="SALIDA">Salida</option>
                    <option value="AJUSTE">Ajuste</option>
                    <option value="TRANSFERENCIA">Transferencia</option>
                  </select>
                </div>
              </>
            )}
          </div>

          <div className="flex gap-3 mt-4">
            <Button onClick={generarReporte} disabled={loading} className="flex-1 sm:flex-none">
              {loading ? 'Generando...' : 'Generar Reporte'}
            </Button>
            {reporteData && (
              <>
                <Button onClick={exportarPDF} variant="outline">
                  <Download className="h-4 w-4 mr-2" /> PDF
                </Button>
                <Button onClick={exportarCSV} variant="outline">
                  <Download className="h-4 w-4 mr-2" /> CSV
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Resultados del Reporte */}
      {loading && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Generando reporte...</p>
          </CardContent>
        </Card>
      )}

      {!loading && reporteData && (
        <div className="space-y-6">
          {/* Reporte de Ventas */}
          {tipoReporte === 'ventas' && (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Total Ventas</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{formatCurrency(reporteData.totales.total)}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {reporteData.totales.cantidad} transacciones
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Subtotal</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{formatCurrency(reporteData.totales.subtotal)}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">IGV</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{formatCurrency(reporteData.totales.igv)}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Promedio</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{formatCurrency(reporteData.totales.promedio)}</p>
                  </CardContent>
                </Card>
              </div>

              {reporteData.datosAgrupados && reporteData.datosAgrupados.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Datos Agrupados</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 max-h-[400px] overflow-y-auto">
                      {reporteData.datosAgrupados.map((item: any, index: number) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                          <div>
                            <p className="font-medium">
                              {item.fecha || item.periodo || item.cliente?.nombre || item.sucursal?.nombre || 'N/A'}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {item.cantidad} ventas
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold">{formatCurrency(item.total)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {reporteData.topProductos && reporteData.topProductos.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Top Productos Vendidos</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {reporteData.topProductos.map((item: any, index: number) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-green-600 text-white flex items-center justify-center font-bold text-sm">
                              {index + 1}
                            </div>
                            <div>
                              <p className="font-medium">{item.nombre}</p>
                              <p className="text-xs text-muted-foreground">{item.codigo}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-bold">{item.cantidadVendida} uds</p>
                            <p className="text-xs text-muted-foreground">
                              {formatCurrency(item.totalVentas)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}

          {/* Reporte de Inventario */}
          {tipoReporte === 'inventario' && (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Total Productos</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{reporteData.totales.totalProductos}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Cantidad Total</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{reporteData.totales.cantidadTotal}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Valor Compra</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{formatCurrency(reporteData.totales.valorCompraTotal)}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Valor Venta</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{formatCurrency(reporteData.totales.valorVentaTotal)}</p>
                  </CardContent>
                </Card>
              </div>

              {reporteData.alertasStock && reporteData.alertasStock.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Package className="h-5 w-5 text-red-600" />
                      Alertas de Stock Bajo ({reporteData.alertasStock.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 max-h-[300px] overflow-y-auto">
                      {reporteData.alertasStock.map((item: any, index: number) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                          <div>
                            <p className="font-medium">{item.nombre}</p>
                            <p className="text-xs text-muted-foreground">{item.codigo}</p>
                          </div>
                          <Badge variant="danger">
                            {item.cantidad} / {item.stockMinimo}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}

          {/* Reporte de Rentabilidad */}
          {tipoReporte === 'rentabilidad' && (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Total Ventas</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{formatCurrency(reporteData.totales.totalVentas)}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Total Costos</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{formatCurrency(reporteData.totales.totalCostos)}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Utilidad</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-green-600">
                      {formatCurrency(reporteData.totales.utilidadTotal)}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Margen Promedio</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{reporteData.totales.margenPromedio.toFixed(1)}%</p>
                  </CardContent>
                </Card>
              </div>

              {reporteData.topRentables && reporteData.topRentables.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Productos Más Rentables</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {reporteData.topRentables.map((item: any, index: number) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                          <div>
                            <p className="font-medium">{item.producto?.nombre || item.categoria || item.sucursal?.nombre}</p>
                            <p className="text-xs text-muted-foreground">
                              Margen: {item.margenPorcentaje.toFixed(1)}%
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-green-600">{formatCurrency(item.utilidad)}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatCurrency(item.ventaTotal)} ventas
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}

          {/* Reporte Kardex */}
          {tipoReporte === 'kardex' && reporteData.producto && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Información del Producto</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Código</p>
                      <p className="font-medium">{reporteData.producto.codigo}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Nombre</p>
                      <p className="font-medium">{reporteData.producto.nombre}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Stock Actual</p>
                      <p className="font-medium">{reporteData.producto.cantidad}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Stock Mínimo</p>
                      <p className="font-medium">{reporteData.producto.stockMinimo}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="grid sm:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Total Movimientos</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{reporteData.estadisticas.totalMovimientos}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Entradas</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-green-600">{reporteData.estadisticas.entradas}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Salidas</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-red-600">{reporteData.estadisticas.salidas}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Saldo Final</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{reporteData.estadisticas.saldoFinal}</p>
                  </CardContent>
                </Card>
              </div>

              {reporteData.kardex && reporteData.kardex.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Movimientos de Inventario</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-100 dark:bg-gray-800">
                          <tr>
                            <th className="p-2 text-left">Fecha</th>
                            <th className="p-2 text-left">Tipo</th>
                            <th className="p-2 text-right">Cantidad</th>
                            <th className="p-2 text-right">Precio</th>
                            <th className="p-2 text-right">Saldo</th>
                            <th className="p-2 text-left">Motivo</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reporteData.kardex.map((mov: any, index: number) => (
                            <tr key={index} className="border-b dark:border-gray-700">
                              <td className="p-2">{new Date(mov.fecha).toLocaleDateString('es-PE')}</td>
                              <td className="p-2">
                                <Badge variant={mov.tipo.includes('ENTRADA') ? 'default' : 'secondary'}>
                                  {mov.tipo}
                                </Badge>
                              </td>
                              <td className={`p-2 text-right font-medium ${mov.cantidadMovimiento > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {mov.cantidadMovimiento > 0 ? '+' : ''}{mov.cantidadMovimiento}
                              </td>
                              <td className="p-2 text-right">{formatCurrency(mov.precioUnitario)}</td>
                              <td className="p-2 text-right font-bold">{mov.saldo}</td>
                              <td className="p-2 text-xs text-muted-foreground">{mov.motivo || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}

          {/* Reporte de Mecánicos */}
          {tipoReporte === 'mecanicos' && Array.isArray(reporteData) && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wrench className="h-5 w-5 text-teal-600" />
                  Productividad de Mecánicos
                </CardTitle>
              </CardHeader>
              <CardContent>
                {reporteData.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No hay mecánicos activos</p>
                ) : (
                  <div className="space-y-3">
                    {reporteData.map((mec: any, idx: number) => (
                      <div key={mec.id} className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4">
                        <div className="flex items-start justify-between gap-4 flex-wrap">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-teal-100 dark:bg-teal-900/30 text-teal-700 flex items-center justify-center font-bold text-sm">
                              {idx + 1}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900 dark:text-white">{mec.nombre} {mec.apellido}</p>
                              {mec.especialidad && <p className="text-xs text-muted-foreground">{mec.especialidad}</p>}
                            </div>
                          </div>
                          <p className="text-lg font-bold text-teal-600">${(mec.totalFacturado||0).toLocaleString('es', { minimumFractionDigits: 2 })}</p>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                          <div className="text-center">
                            <p className="text-xl font-bold text-gray-900 dark:text-white">{mec.totalOrdenes}</p>
                            <p className="text-xs text-muted-foreground">Órdenes total</p>
                          </div>
                          <div className="text-center">
                            <p className="text-xl font-bold text-green-600">{mec.ordenesCompletadas}</p>
                            <p className="text-xs text-muted-foreground">Completadas</p>
                          </div>
                          <div className="text-center">
                            <p className="text-xl font-bold text-blue-600">{mec.tasaCompletado}%</p>
                            <p className="text-xs text-muted-foreground">Tasa completado</p>
                          </div>
                          <div className="text-center">
                            <p className="text-xl font-bold text-gray-900 dark:text-white">{mec.tiempoPromedioCompletado}d</p>
                            <p className="text-xs text-muted-foreground">T. promedio</p>
                          </div>
                        </div>
                        {/* Barra de progreso */}
                        <div className="mt-3">
                          <div className="flex justify-between text-xs text-muted-foreground mb-1">
                            <span>Tasa de completado</span>
                            <span>{mec.tasaCompletado}%</span>
                          </div>
                          <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-teal-500 rounded-full transition-all"
                              style={{ width: `${mec.tasaCompletado}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Reporte de Proveedores */}
          {tipoReporte === 'proveedores' && (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Total Proveedores</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{reporteData.totales.totalProveedores}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Total Órdenes</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{reporteData.totales.totalOrdenes}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Total Compras</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{formatCurrency(reporteData.totales.totalCompras)}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Órdenes Pendientes</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-orange-600">{reporteData.totales.ordenesPendientes}</p>
                  </CardContent>
                </Card>
              </div>

              {reporteData.topProveedores && reporteData.topProveedores.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Top Proveedores</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {reporteData.topProveedores.map((item: any, index: number) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg">
                          <div>
                            <p className="font-medium">{item.proveedor.nombre}</p>
                            <p className="text-xs text-muted-foreground">
                              {item.totalOrdenes} órdenes • {item.tasaCumplimiento}% cumplimiento
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold">{formatCurrency(item.totalCompras)}</p>
                            <p className="text-xs text-muted-foreground">
                              Entrega: {item.tiempoPromedioEntrega} días
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      )}

          {/* Reporte Cuentas por Cobrar */}
          {tipoReporte === 'cuentas-por-cobrar' && reporteData?.resumen && (
            <>
              {/* KPIs */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Total por Cobrar</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-red-600">{formatCurrency(reporteData.resumen.totalGeneral)}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Facturas pendientes</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{reporteData.resumen.cantidadFacturas}</p>
                    <p className="text-xs text-muted-foreground">{formatCurrency(reporteData.resumen.totalFacturas)}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Ventas pendientes</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{reporteData.resumen.cantidadVentas}</p>
                    <p className="text-xs text-muted-foreground">{formatCurrency(reporteData.resumen.totalVentas)}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-muted-foreground">Clientes con deuda</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{reporteData.porCliente?.length || 0}</p>
                  </CardContent>
                </Card>
              </div>

              {/* Top deudores */}
              {reporteData.porCliente && reporteData.porCliente.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <AlertCircle className="h-5 w-5 text-red-500" />
                      Deuda por Cliente
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {reporteData.porCliente.map((c: any, i: number) => (
                        <div key={i} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{c.nombre}</p>
                            {c.telefono && <p className="text-xs text-muted-foreground">{c.telefono}</p>}
                            <p className="text-xs text-muted-foreground">{c.items} documento(s) pendiente(s)</p>
                          </div>
                          <p className="font-bold text-red-600">{formatCurrency(c.totalDeuda)}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Detalle facturas */}
              {reporteData.facturas && reporteData.facturas.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Facturas Pendientes</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-50 dark:bg-gray-800">
                          <tr>
                            <th className="text-left px-3 py-2 font-medium text-gray-600 dark:text-gray-400">N° Factura</th>
                            <th className="text-left px-3 py-2 font-medium text-gray-600 dark:text-gray-400">Cliente</th>
                            <th className="text-left px-3 py-2 font-medium text-gray-600 dark:text-gray-400">Fecha</th>
                            <th className="text-left px-3 py-2 font-medium text-gray-600 dark:text-gray-400">Estado</th>
                            <th className="text-right px-3 py-2 font-medium text-gray-600 dark:text-gray-400">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                          {reporteData.facturas.map((f: any) => (
                            <tr key={f.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                              <td className="px-3 py-2 font-medium">{f.numeroFactura}</td>
                              <td className="px-3 py-2">{f.cliente ? `${f.cliente.nombre} ${f.cliente.apellido}` : '–'}</td>
                              <td className="px-3 py-2 text-muted-foreground">{new Date(f.fecha).toLocaleDateString('es')}</td>
                              <td className="px-3 py-2">
                                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${f.estadoPago === 'VENCIDO' ? 'bg-red-100 text-red-700' : f.estadoPago === 'PARCIAL' ? 'bg-yellow-100 text-yellow-700' : 'bg-orange-100 text-orange-700'}`}>
                                  {f.estadoPago}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-right font-bold">{formatCurrency(f.total)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}
    </div>
  )
}
