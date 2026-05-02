'use client'

import { useEffect, useState } from 'react'
import {
  DollarSign, CreditCard, Banknote, ArrowLeftRight,
  Printer, RefreshCw, Calendar, ShoppingCart, CheckCircle,
  TrendingDown, Receipt
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { AuthGuard } from '@/components/auth/auth-guard'
import { useToast } from '@/components/ui/toast'

const fmt = (n: number) => n.toLocaleString('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const METODO_LABELS: Record<string, string> = {
  EFECTIVO: 'Efectivo',
  TARJETA: 'Tarjeta',
  TRANSFERENCIA: 'Transferencia',
  NO_ESPECIFICADO: 'Sin especificar',
}

const METODO_ICONS: Record<string, typeof DollarSign> = {
  EFECTIVO: Banknote,
  TARJETA: CreditCard,
  TRANSFERENCIA: ArrowLeftRight,
  NO_ESPECIFICADO: DollarSign,
}

const METODO_COLORS: Record<string, string> = {
  EFECTIVO: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20',
  TARJETA: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20',
  TRANSFERENCIA: 'text-purple-600 bg-purple-50 dark:bg-purple-900/20',
  NO_ESPECIFICADO: 'text-gray-600 bg-gray-50 dark:bg-gray-800',
}

export default function CajaPage() {
  const toast = useToast()
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<any>(null)
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0])

  useEffect(() => {
    fetchArqueo()
  }, [fecha])

  const fetchArqueo = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/caja?fecha=${fecha}`, { credentials: 'include' })
      if (res.ok) {
        const json = await res.json()
        setData(json)
      } else {
        toast.error('Error al cargar el arqueo de caja')
      }
    } catch {
      toast.error('Error de conexión')
    } finally {
      setLoading(false)
    }
  }

  const imprimirArqueo = () => {
    if (!data) return
    const fechaFmt = new Date(fecha + 'T12:00:00').toLocaleDateString('es', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
    const metodos = (data.porMetodoPago || []).map((m: any) =>
      `<tr><td>${METODO_LABELS[m.metodoPago] || m.metodoPago}</td><td style="text-align:right">${m.cantidad}</td><td style="text-align:right">$${fmt(m.total)}</td></tr>`
    ).join('')
    const ventasList = (data.ventas || []).slice(0, 15).map((v: any) =>
      `<tr><td>${v.numeroVenta}</td><td>${v.cliente ? `${v.cliente.nombre} ${v.cliente.apellido || ''}` : 'Consumidor final'}</td><td style="text-align:right">$${fmt(v.total)}</td></tr>`
    ).join('')

    const w = window.open('', '_blank', 'width=700,height=800')
    if (!w) return
    w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Arqueo de Caja ${fecha}</title>
    <style>
      * { margin:0; padding:0; box-sizing:border-box; }
      body { font-family:Arial,sans-serif; font-size:12px; padding:24px; color:#111; }
      h1 { font-size:18px; margin-bottom:2px; }
      .sub { color:#555; font-size:11px; margin-bottom:20px; }
      .kpis { display:grid; grid-template-columns:repeat(2,1fr); gap:12px; margin-bottom:20px; }
      .kpi { border:1px solid #ddd; border-radius:8px; padding:12px; }
      .kpi .label { font-size:10px; color:#888; text-transform:uppercase; }
      .kpi .val { font-size:20px; font-weight:bold; margin-top:4px; }
      table { width:100%; border-collapse:collapse; margin-bottom:20px; }
      th { background:#f0f0f0; padding:6px 8px; text-align:left; font-size:11px; border-bottom:1px solid #ccc; }
      td { padding:5px 8px; border-bottom:1px solid #eee; font-size:11px; }
      h2 { font-size:13px; margin:16px 0 8px; border-bottom:1px solid #eee; padding-bottom:4px; }
      @media print { body { padding:12px; } }
    </style></head><body>
    <h1>Arqueo de Caja</h1>
    <p class="sub">${fechaFmt}</p>
    <div class="kpis">
      <div class="kpi"><div class="label">Total ingresos</div><div class="val">$${fmt(data.totalVentas)}</div></div>
      <div class="kpi"><div class="label">Cantidad ventas</div><div class="val">${data.cantidadVentas}</div></div>
      <div class="kpi"><div class="label">Descuentos otorgados</div><div class="val">$${fmt(data.descuento)}</div></div>
      <div class="kpi"><div class="label">Órdenes completadas</div><div class="val">${data.ordenesCompletadas}</div></div>
    </div>
    <h2>Desglose por método de pago</h2>
    <table><thead><tr><th>Método</th><th style="text-align:right">Cant.</th><th style="text-align:right">Total</th></tr></thead>
    <tbody>${metodos}</tbody></table>
    <h2>Últimas ventas del día</h2>
    <table><thead><tr><th>N° Venta</th><th>Cliente</th><th style="text-align:right">Total</th></tr></thead>
    <tbody>${ventasList}</tbody></table>
    <p style="margin-top:24px; font-size:10px; color:#aaa; text-align:center">Generado el ${new Date().toLocaleString('es')}</p>
    </body></html>`)
    w.document.close()
    w.focus()
    setTimeout(() => { w.print(); w.close() }, 400)
  }

  const isHoy = fecha === new Date().toISOString().split('T')[0]

  return (
    <AuthGuard>
      <div className="p-6 lg:p-8 space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <DollarSign className="h-7 w-7 text-primary" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Caja</h1>
              <p className="text-sm text-muted-foreground">Arqueo y resumen de operaciones</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2">
              <Calendar className="h-4 w-4 text-gray-400" />
              <Input
                type="date"
                value={fecha}
                onChange={e => setFecha(e.target.value)}
                className="border-0 p-0 h-auto text-sm focus-visible:ring-0 bg-transparent"
              />
            </div>
            <Button variant="outline" onClick={fetchArqueo} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Actualizar
            </Button>
            {data && (
              <Button variant="outline" onClick={imprimirArqueo}>
                <Printer className="h-4 w-4 mr-2" />
                Imprimir arqueo
              </Button>
            )}
          </div>
        </div>

        {isHoy && (
          <div className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg px-4 py-2.5">
            <CheckCircle className="h-4 w-4 text-emerald-600" />
            <span className="text-sm text-emerald-700 dark:text-emerald-400 font-medium">Mostrando datos en tiempo real del día de hoy</span>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
          </div>
        ) : data ? (
          <>
            {/* KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <DollarSign className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Total ingresos</p>
                      <p className="text-xl font-bold text-gray-900 dark:text-white">${fmt(data.totalVentas)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <ShoppingCart className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Ventas realizadas</p>
                      <p className="text-xl font-bold text-gray-900 dark:text-white">{data.cantidadVentas}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-red-50 dark:bg-red-900/20 rounded-lg">
                      <TrendingDown className="h-5 w-5 text-red-500" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Descuentos</p>
                      <p className="text-xl font-bold text-gray-900 dark:text-white">${fmt(data.descuento)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
                      <CheckCircle className="h-5 w-5 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Órdenes completadas</p>
                      <p className="text-xl font-bold text-gray-900 dark:text-white">{data.ordenesCompletadas}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Desglose por método de pago */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Desglose por método de pago</CardTitle>
                </CardHeader>
                <CardContent>
                  {data.porMetodoPago.length === 0 ? (
                    <p className="text-center text-muted-foreground py-6 text-sm">Sin ventas en este período</p>
                  ) : (
                    <div className="space-y-3">
                      {data.porMetodoPago.map((m: any) => {
                        const Icon = METODO_ICONS[m.metodoPago] || DollarSign
                        const colorClass = METODO_COLORS[m.metodoPago] || METODO_COLORS.NO_ESPECIFICADO
                        const pct = data.totalVentas > 0 ? Math.round((m.total / data.totalVentas) * 100) : 0
                        return (
                          <div key={m.metodoPago} className="flex items-center gap-4">
                            <div className={`p-2 rounded-lg ${colorClass}`}>
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="flex-1">
                              <div className="flex justify-between text-sm mb-1">
                                <span className="font-medium text-gray-900 dark:text-white">{METODO_LABELS[m.metodoPago] || m.metodoPago}</span>
                                <span className="font-bold text-gray-900 dark:text-white">${fmt(m.total)}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <div className="flex-1 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full">
                                  <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                                </div>
                                <span className="text-xs text-muted-foreground w-16 text-right">{m.cantidad} vtas · {pct}%</span>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                      <div className="border-t border-gray-200 dark:border-gray-700 pt-3 flex justify-between font-bold text-gray-900 dark:text-white">
                        <span>Total</span>
                        <span>${fmt(data.totalVentas)}</span>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Detalle fiscal */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Detalle fiscal del día</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal bruto</span>
                      <span className="font-medium">${fmt(data.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-sm text-red-500">
                      <span>Descuentos otorgados</span>
                      <span>-${fmt(data.descuento)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal neto</span>
                      <span className="font-medium">${fmt((data.subtotal || 0) - (data.descuento || 0))}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">IVA / Impuesto</span>
                      <span className="font-medium">${fmt(data.impuesto)}</span>
                    </div>
                    <div className="border-t border-gray-200 dark:border-gray-700 pt-3 flex justify-between font-bold text-gray-900 dark:text-white text-base">
                      <span>Total cobrado</span>
                      <span className="text-primary">${fmt(data.totalVentas)}</span>
                    </div>
                    {data.ventasAnuladas?.cantidad > 0 && (
                      <div className="mt-3 bg-red-50 dark:bg-red-900/20 rounded-lg px-3 py-2 flex justify-between text-sm text-red-600">
                        <span>Ventas anuladas ({data.ventasAnuladas.cantidad})</span>
                        <span>-${fmt(data.ventasAnuladas.total)}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Últimas ventas del día */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Receipt className="h-4 w-4 text-primary" />
                  Últimas ventas del día
                  <Badge variant="secondary" className="ml-1">{data.ventas?.length || 0}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!data.ventas?.length ? (
                  <p className="text-center text-muted-foreground py-6 text-sm">Sin ventas en este período</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-700">
                          <th className="text-left py-2 text-xs text-muted-foreground font-medium">N° Venta</th>
                          <th className="text-left py-2 text-xs text-muted-foreground font-medium">Cliente</th>
                          <th className="text-left py-2 text-xs text-muted-foreground font-medium">Método</th>
                          <th className="text-right py-2 text-xs text-muted-foreground font-medium">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.ventas.map((v: any) => (
                          <tr key={v.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                            <td className="py-2.5 font-mono text-xs">{v.numeroVenta}</td>
                            <td className="py-2.5 text-gray-700 dark:text-gray-300">
                              {v.cliente ? `${v.cliente.nombre} ${v.cliente.apellido || ''}` : <span className="text-muted-foreground">Consumidor final</span>}
                            </td>
                            <td className="py-2.5">
                              <span className="text-xs text-muted-foreground">{METODO_LABELS[v.metodoPago] || v.metodoPago || '–'}</span>
                            </td>
                            <td className="py-2.5 text-right font-bold text-gray-900 dark:text-white">${fmt(v.total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          <Card>
            <CardContent className="py-16 text-center text-muted-foreground">
              No se pudo cargar el arqueo de caja
            </CardContent>
          </Card>
        )}
      </div>
    </AuthGuard>
  )
}
