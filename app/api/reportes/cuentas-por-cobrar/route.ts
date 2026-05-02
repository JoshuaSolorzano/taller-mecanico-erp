import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'
import { EstadoPago } from '@prisma/client'

// GET: cuentas por cobrar — facturas y ventas con estadoPago PENDIENTE, PARCIAL o VENCIDO
export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const solo = searchParams.get('solo') // 'facturas' | 'ventas' | null (ambas)
    const hoy = new Date()

    const estadosPendientes: EstadoPago[] = ['PENDIENTE', 'PARCIAL', 'VENCIDO']

    // ── Facturas pendientes ───────────────────────────────────────────────────
    let facturas: any[] = []
    if (solo !== 'ventas') {
      facturas = await prisma.factura.findMany({
        where: {
          empresaId: session.empresaId!,
          estadoPago: { in: estadosPendientes },
        },
        include: {
          cliente: { select: { id: true, nombre: true, apellido: true, telefono: true } },
          orden: { select: { id: true, numeroOrden: true } },
        },
        orderBy: { fecha: 'asc' },
      })
    }

    // ── Ventas pendientes ─────────────────────────────────────────────────────
    let ventas: any[] = []
    if (solo !== 'facturas') {
      ventas = await prisma.venta.findMany({
        where: {
          empresaId: session.empresaId!,
          estado: 'ACTIVA',
          estadoPago: { in: estadosPendientes },
        },
        include: {
          cliente: { select: { id: true, nombre: true, apellido: true, telefono: true } },
        },
        orderBy: { fecha: 'asc' },
      })
    }

    // ── Resumen ───────────────────────────────────────────────────────────────
    const totalFacturas = facturas.reduce((s, f) => s + f.total, 0)
    const totalVentas = ventas.reduce((s, v) => s + v.total, 0)

    const porEstado = {
      facturas: {
        PENDIENTE: facturas.filter(f => f.estadoPago === 'PENDIENTE').length,
        PARCIAL: facturas.filter(f => f.estadoPago === 'PARCIAL').length,
        VENCIDO: facturas.filter(f => f.estadoPago === 'VENCIDO').length,
      },
      ventas: {
        PENDIENTE: ventas.filter(v => v.estadoPago === 'PENDIENTE').length,
        PARCIAL: ventas.filter(v => v.estadoPago === 'PARCIAL').length,
        VENCIDO: ventas.filter(v => v.estadoPago === 'VENCIDO').length,
      },
    }

    // Agrupar por cliente
    const mapCliente: Record<string, { nombre: string; telefono?: string; totalDeuda: number; items: number }> = {}
    for (const f of facturas) {
      if (f.cliente) {
        const key = f.clienteId
        if (!mapCliente[key]) mapCliente[key] = { nombre: `${f.cliente.nombre} ${f.cliente.apellido}`, telefono: f.cliente.telefono, totalDeuda: 0, items: 0 }
        mapCliente[key].totalDeuda += f.total
        mapCliente[key].items += 1
      }
    }
    for (const v of ventas) {
      if (v.cliente) {
        const key = v.clienteId
        if (!mapCliente[key]) mapCliente[key] = { nombre: `${v.cliente.nombre} ${v.cliente.apellido}`, telefono: v.cliente.telefono, totalDeuda: 0, items: 0 }
        mapCliente[key].totalDeuda += v.total
        mapCliente[key].items += 1
      }
    }

    const porCliente = Object.entries(mapCliente)
      .map(([clienteId, d]) => ({ clienteId, ...d }))
      .sort((a, b) => b.totalDeuda - a.totalDeuda)

    return NextResponse.json({
      resumen: {
        totalGeneral: totalFacturas + totalVentas,
        totalFacturas,
        totalVentas,
        cantidadFacturas: facturas.length,
        cantidadVentas: ventas.length,
        porEstado,
        fechaCorte: hoy.toISOString(),
      },
      facturas,
      ventas,
      porCliente,
    })
  } catch (error) {
    console.error('Error al obtener cuentas por cobrar:', error)
    return NextResponse.json({ error: 'Error al obtener cuentas por cobrar' }, { status: 500 })
  }
}
