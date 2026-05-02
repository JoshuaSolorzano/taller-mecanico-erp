'use client'

import { useRef } from 'react'
import { Printer, X } from 'lucide-react'
import { Button } from './button'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ReciboOrden {
  tipo: 'orden'
  numeroOrden: string
  fechaIngreso: string
  fechaEstimada?: string
  estado: string
  cliente: { nombre: string; apellido: string; telefono?: string }
  vehiculo: { marca: string; modelo: string; placa: string; anio?: number }
  mecanico?: { nombre: string; apellido: string }
  motivoIngreso: string
  observaciones?: string
  repuestos: Array<{ autoParte: { nombre: string }; cantidad: number; precioUnitario: number }>
  servicios: Array<{ servicio: { nombre: string }; cantidad: number; precioUnitario: number }>
  subtotalRepuestos: number
  subtotalServicios: number
  descuento?: number
  impuesto?: number
  total: number
  empresa?: { nombre: string; telefono?: string; direccion?: string }
}

export interface ReciboVenta {
  tipo: 'venta'
  numeroVenta: string
  fecha: string
  metodoPago: string
  estadoPago: string
  cliente?: { nombre: string; apellido: string }
  productos: Array<{ producto: { nombre: string; codigo: string }; cantidad: number; precioUnitario: number; descuento: number; subtotal: number }>
  servicios: Array<{ servicio: { nombre: string }; cantidad: number; precioUnitario: number; descuento: number; subtotal: number }>
  subtotal: number
  descuento: number
  impuesto: number
  total: number
  empresa?: { nombre: string; telefono?: string; direccion?: string }
}

type ReciboData = ReciboOrden | ReciboVenta

interface ReciboModalProps {
  data: ReciboData
  onClose: () => void
}

// ── Component ─────────────────────────────────────────────────────────────────

export function ReciboModal({ data, onClose }: ReciboModalProps) {
  const printRef = useRef<HTMLDivElement>(null)

  const handlePrint = () => {
    const content = printRef.current
    if (!content) return
    const w = window.open('', '_blank', 'width=800,height=900')
    if (!w) return
    w.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>${data.tipo === 'orden' ? `Orden #${data.numeroOrden}` : `Venta #${data.numeroVenta}`}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: Arial, sans-serif; font-size: 12px; color: #1a1a1a; padding: 24px; }
          .header { text-align: center; border-bottom: 2px solid #1a1a1a; padding-bottom: 12px; margin-bottom: 16px; }
          .header h1 { font-size: 20px; font-weight: bold; }
          .header .sub { font-size: 13px; color: #555; margin-top: 4px; }
          .doc-title { font-size: 16px; font-weight: bold; margin-bottom: 4px; }
          .section { margin-bottom: 14px; }
          .section-title { font-size: 11px; font-weight: bold; text-transform: uppercase; color: #555; border-bottom: 1px solid #ddd; padding-bottom: 3px; margin-bottom: 8px; }
          .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
          .field label { font-size: 10px; color: #777; display: block; }
          .field span { font-size: 12px; font-weight: 600; }
          table { width: 100%; border-collapse: collapse; font-size: 11px; }
          th { background: #f5f5f5; text-align: left; padding: 5px 8px; font-size: 10px; text-transform: uppercase; }
          td { padding: 5px 8px; border-bottom: 1px solid #f0f0f0; }
          .text-right { text-align: right; }
          .totals { margin-left: auto; width: 220px; margin-top: 10px; }
          .totals-row { display: flex; justify-content: space-between; padding: 3px 0; font-size: 12px; }
          .totals-row.total { border-top: 2px solid #1a1a1a; margin-top: 4px; padding-top: 6px; font-weight: bold; font-size: 14px; }
          .footer { margin-top: 24px; text-align: center; font-size: 10px; color: #888; border-top: 1px solid #ddd; padding-top: 12px; }
          @media print { body { padding: 12px; } }
        </style>
      </head>
      <body>${content.innerHTML}</body>
      </html>
    `)
    w.document.close()
    w.focus()
    setTimeout(() => { w.print(); w.close() }, 400)
  }

  const fmt = (n: number) => `$${n.toLocaleString('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const fmtDate = (s: string) => new Date(s).toLocaleDateString('es', { day: '2-digit', month: '2-digit', year: 'numeric' })

  return (
    <div className="fixed inset-0 bg-black/50 z-[60] flex items-start justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-2xl my-4">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            Vista previa del recibo
          </h2>
          <div className="flex items-center gap-2">
            <Button onClick={handlePrint} size="sm">
              <Printer className="h-4 w-4 mr-2" /> Imprimir / PDF
            </Button>
            <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-600">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Preview */}
        <div className="p-6 overflow-y-auto max-h-[70vh]">
          <div ref={printRef} className="text-gray-900 font-sans text-sm">

            {/* Header empresa */}
            <div className="text-center border-b-2 border-gray-900 pb-3 mb-4">
              <h1 className="text-xl font-bold">{data.empresa?.nombre || 'Taller Mecánico'}</h1>
              {data.empresa?.telefono && <p className="text-xs text-gray-500">Tel: {data.empresa.telefono}</p>}
              {data.empresa?.direccion && <p className="text-xs text-gray-500">{data.empresa.direccion}</p>}
              <p className="text-base font-bold mt-2">
                {data.tipo === 'orden' ? `ORDEN DE TRABAJO #${data.numeroOrden}` : `COMPROBANTE DE VENTA #${data.numeroVenta}`}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">
                Fecha: {fmtDate(data.tipo === 'orden' ? data.fechaIngreso : data.fecha)}
              </p>
            </div>

            {/* Datos específicos por tipo */}
            {data.tipo === 'orden' ? (
              <>
                {/* Cliente / Vehículo / Mecánico */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-gray-500 border-b border-gray-200 pb-0.5 mb-1.5">Cliente</p>
                    <p className="font-semibold">{data.cliente.nombre} {data.cliente.apellido}</p>
                    {data.cliente.telefono && <p className="text-xs text-gray-500">{data.cliente.telefono}</p>}
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-gray-500 border-b border-gray-200 pb-0.5 mb-1.5">Vehículo</p>
                    <p className="font-semibold">{data.vehiculo.marca} {data.vehiculo.modelo} {data.vehiculo.anio || ''}</p>
                    <p className="text-xs text-gray-500">Placa: {data.vehiculo.placa}</p>
                  </div>
                </div>

                {data.mecanico && (
                  <div className="mb-4">
                    <p className="text-[10px] font-bold uppercase text-gray-500 border-b border-gray-200 pb-0.5 mb-1.5">Mecánico asignado</p>
                    <p className="font-semibold">{data.mecanico.nombre} {data.mecanico.apellido}</p>
                  </div>
                )}

                {/* Motivo */}
                <div className="mb-4">
                  <p className="text-[10px] font-bold uppercase text-gray-500 border-b border-gray-200 pb-0.5 mb-1.5">Motivo de ingreso</p>
                  <p className="text-sm">{data.motivoIngreso}</p>
                  {data.observaciones && <p className="text-xs text-gray-500 mt-1">Obs: {data.observaciones}</p>}
                </div>

                {/* Repuestos */}
                {data.repuestos.length > 0 && (
                  <div className="mb-4">
                    <p className="text-[10px] font-bold uppercase text-gray-500 border-b border-gray-200 pb-0.5 mb-1.5">Repuestos</p>
                    <table className="w-full text-xs">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="text-left px-2 py-1.5">Descripción</th>
                          <th className="text-center px-2 py-1.5">Cant</th>
                          <th className="text-right px-2 py-1.5">P. Unit</th>
                          <th className="text-right px-2 py-1.5">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.repuestos.map((r, i) => (
                          <tr key={i} className="border-b border-gray-100">
                            <td className="px-2 py-1">{r.autoParte.nombre}</td>
                            <td className="px-2 py-1 text-center">{r.cantidad}</td>
                            <td className="px-2 py-1 text-right">{fmt(r.precioUnitario)}</td>
                            <td className="px-2 py-1 text-right">{fmt(r.precioUnitario * r.cantidad)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Servicios */}
                {data.servicios.length > 0 && (
                  <div className="mb-4">
                    <p className="text-[10px] font-bold uppercase text-gray-500 border-b border-gray-200 pb-0.5 mb-1.5">Servicios</p>
                    <table className="w-full text-xs">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="text-left px-2 py-1.5">Descripción</th>
                          <th className="text-center px-2 py-1.5">Cant</th>
                          <th className="text-right px-2 py-1.5">P. Unit</th>
                          <th className="text-right px-2 py-1.5">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.servicios.map((s, i) => (
                          <tr key={i} className="border-b border-gray-100">
                            <td className="px-2 py-1">{s.servicio.nombre}</td>
                            <td className="px-2 py-1 text-center">{s.cantidad}</td>
                            <td className="px-2 py-1 text-right">{fmt(s.precioUnitario)}</td>
                            <td className="px-2 py-1 text-right">{fmt(s.precioUnitario * s.cantidad)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Totales orden */}
                <div className="flex justify-end">
                  <div className="w-52 space-y-1">
                    {data.subtotalRepuestos > 0 && (
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>Subtotal repuestos</span><span>{fmt(data.subtotalRepuestos)}</span>
                      </div>
                    )}
                    {data.subtotalServicios > 0 && (
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>Subtotal servicios</span><span>{fmt(data.subtotalServicios)}</span>
                      </div>
                    )}
                    {(data.descuento || 0) > 0 && (
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>Descuento</span><span>-{fmt(data.descuento || 0)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-base border-t border-gray-300 pt-1 mt-1">
                      <span>TOTAL</span><span>{fmt(data.total)}</span>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Cliente venta */}
                <div className="mb-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-gray-500 border-b border-gray-200 pb-0.5 mb-1.5">Cliente</p>
                      <p className="font-semibold">{data.cliente ? `${data.cliente.nombre} ${data.cliente.apellido}` : 'Consumidor final'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-gray-500 border-b border-gray-200 pb-0.5 mb-1.5">Pago</p>
                      <p className="font-semibold">{data.metodoPago}</p>
                      <p className="text-xs text-gray-500">{data.estadoPago}</p>
                    </div>
                  </div>
                </div>

                {/* Productos */}
                {data.productos.length > 0 && (
                  <div className="mb-4">
                    <p className="text-[10px] font-bold uppercase text-gray-500 border-b border-gray-200 pb-0.5 mb-1.5">Productos</p>
                    <table className="w-full text-xs">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="text-left px-2 py-1.5">Descripción</th>
                          <th className="text-center px-2 py-1.5">Cant</th>
                          <th className="text-right px-2 py-1.5">P. Unit</th>
                          <th className="text-right px-2 py-1.5">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.productos.map((p, i) => (
                          <tr key={i} className="border-b border-gray-100">
                            <td className="px-2 py-1">{p.producto.nombre}</td>
                            <td className="px-2 py-1 text-center">{p.cantidad}</td>
                            <td className="px-2 py-1 text-right">{fmt(p.precioUnitario)}</td>
                            <td className="px-2 py-1 text-right">{fmt(p.subtotal)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Servicios venta */}
                {data.servicios.length > 0 && (
                  <div className="mb-4">
                    <p className="text-[10px] font-bold uppercase text-gray-500 border-b border-gray-200 pb-0.5 mb-1.5">Servicios</p>
                    <table className="w-full text-xs">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="text-left px-2 py-1.5">Descripción</th>
                          <th className="text-center px-2 py-1.5">Cant</th>
                          <th className="text-right px-2 py-1.5">P. Unit</th>
                          <th className="text-right px-2 py-1.5">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.servicios.map((s, i) => (
                          <tr key={i} className="border-b border-gray-100">
                            <td className="px-2 py-1">{s.servicio.nombre}</td>
                            <td className="px-2 py-1 text-center">{s.cantidad}</td>
                            <td className="px-2 py-1 text-right">{fmt(s.precioUnitario)}</td>
                            <td className="px-2 py-1 text-right">{fmt(s.subtotal)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Totales venta */}
                <div className="flex justify-end">
                  <div className="w-52 space-y-1">
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>Subtotal</span><span>{fmt(data.subtotal)}</span>
                    </div>
                    {data.descuento > 0 && (
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>Descuento</span><span>-{fmt(data.descuento)}</span>
                      </div>
                    )}
                    {data.impuesto > 0 && (
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>Impuesto</span><span>+{fmt(data.impuesto)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-base border-t border-gray-300 pt-1 mt-1">
                      <span>TOTAL</span><span>{fmt(data.total)}</span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Pie de página */}
            <div className="mt-6 text-center text-xs text-gray-400 border-t border-gray-200 pt-3">
              <p>Gracias por su preferencia</p>
              {data.tipo === 'orden' && (
                <p className="mt-1">Estado: {data.estado} · Emitido: {fmtDate(data.fechaIngreso)}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
