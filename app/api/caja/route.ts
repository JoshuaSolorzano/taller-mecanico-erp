import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

// GET: resumen del día actual para arqueo de caja
export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const fecha = searchParams.get('fecha') || new Date().toISOString().split('T')[0]
    const sucursalId = searchParams.get('sucursalId')

    const empresaFilter: any = {}
    if (session.empresaId) empresaFilter.empresaId = session.empresaId

    const inicioDia = new Date(`${fecha}T00:00:00.000Z`)
    const finDia = new Date(`${fecha}T23:59:59.999Z`)

    const ventasWhere: any = {
      ...empresaFilter,
      fecha: { gte: inicioDia, lte: finDia },
      estado: 'ACTIVA',
      ...(sucursalId ? { sucursalId } : {}),
    }

    // Ventas del día agrupadas por método de pago
    const ventasPorMetodo = await prisma.venta.groupBy({
      by: ['metodoPago'],
      where: ventasWhere,
      _sum: { total: true },
      _count: true,
    })

    // Total ventas
    const totalVentas = await prisma.venta.aggregate({
      where: ventasWhere,
      _sum: { total: true, subtotal: true, impuesto: true, descuento: true },
      _count: true,
    })

    // Ventas anuladas del día
    const ventasAnuladas = await prisma.venta.aggregate({
      where: { ...empresaFilter, fecha: { gte: inicioDia, lte: finDia }, estado: 'ANULADA', ...(sucursalId ? { sucursalId } : {}) },
      _sum: { total: true },
      _count: true,
    })

    // Últimas 20 ventas del día
    const ventas = await prisma.venta.findMany({
      where: ventasWhere,
      orderBy: { fecha: 'desc' },
      take: 20,
      include: {
        cliente: { select: { nombre: true, apellido: true } },
      },
    })

    // Órdenes completadas en el día
    const ordenesCompletadas = await prisma.orden.count({
      where: {
        ...empresaFilter,
        fechaCompletada: { gte: inicioDia, lte: finDia },
        estado: { in: ['COMPLETADO', 'ENTREGADO'] },
        ...(sucursalId ? { sucursalId } : {}),
      },
    })

    const resumen = {
      fecha,
      totalVentas: totalVentas._sum.total || 0,
      subtotal: totalVentas._sum.subtotal || 0,
      impuesto: totalVentas._sum.impuesto || 0,
      descuento: totalVentas._sum.descuento || 0,
      cantidadVentas: totalVentas._count,
      ventasAnuladas: {
        total: ventasAnuladas._sum.total || 0,
        cantidad: ventasAnuladas._count,
      },
      porMetodoPago: ventasPorMetodo.map(v => ({
        metodoPago: v.metodoPago || 'NO_ESPECIFICADO',
        total: v._sum.total || 0,
        cantidad: v._count,
      })),
      ordenesCompletadas,
      ventas,
    }

    return NextResponse.json(resumen)
  } catch (error) {
    console.error('Error al obtener arqueo de caja:', error)
    return NextResponse.json({ error: 'Error al obtener arqueo de caja' }, { status: 500 })
  }
}
