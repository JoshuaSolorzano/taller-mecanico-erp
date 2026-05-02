import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const sucursalId = searchParams.get('sucursalId')

    const empresaFilter: any = {}
    if (session.empresaId) empresaFilter.empresaId = session.empresaId

    const sucursalFilter = sucursalId ? { sucursalId } : {}
    const baseFilter = { ...empresaFilter, ...sucursalFilter }

    // 1. Estadísticas de Ventas
    const ventasHoy = await prisma.venta.aggregate({
      where: {
        ...baseFilter,
        fecha: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
        estado: 'ACTIVA',
      },
      _sum: { total: true },
      _count: true,
    })

    const ventasMes = await prisma.venta.aggregate({
      where: {
        ...baseFilter,
        fecha: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) },
        estado: 'ACTIVA',
      },
      _sum: { total: true },
      _count: true,
    })

    // 2. Estadísticas de Órdenes
    const ordenesPendientes = await prisma.orden.count({
      where: {
        ...baseFilter,
        estado: {
          in: ['RECEPCIONADO', 'EN_DIAGNOSTICO', 'PRESUPUESTADO', 'APROBADO', 'EN_PROCESO', 'EN_ESPERA_REPUESTOS'],
        },
      },
    })

    const ordenesCompletadas = await prisma.orden.count({
      where: {
        ...baseFilter,
        estado: 'COMPLETADO',
        fechaCompletada: {
          gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        },
      },
    })

    // 3. Inventario Bajo Stock
    const autopartesFilter: any = { activo: true, ...empresaFilter }
    if (sucursalId) autopartesFilter.sucursalId = sucursalId

    const allAutopartes = await prisma.autoParte.findMany({
      where: autopartesFilter,
      select: {
        id: true, codigo: true, nombre: true, cantidad: true, stockMinimo: true, categoria: true,
        sucursal: { select: { nombre: true } },
      },
    })

    const inventarioBajoStock = allAutopartes
      .filter(a => a.cantidad <= a.stockMinimo)
      .sort((a, b) => a.cantidad - b.cantidad)
      .slice(0, 10)

    // 4. Top 5 Autopartes Más Vendidas
    const fechaInicio = new Date(new Date().getFullYear(), new Date().getMonth(), 1)

    const topAutopartes = await prisma.ventaProducto.groupBy({
      by: ['productoId'],
      where: {
        venta: { ...baseFilter, fecha: { gte: fechaInicio }, estado: 'ACTIVA' },
      },
      _sum: { cantidad: true, subtotal: true },
      orderBy: { _sum: { cantidad: 'desc' } },
      take: 5,
    })

    const topAutopartesConDetalles = await Promise.all(
      topAutopartes.map(async (item) => {
        const autoparte = await prisma.autoParte.findUnique({
          where: { id: item.productoId },
          select: { codigo: true, nombre: true, categoria: true },
        })
        return {
          ...autoparte,
          cantidadVendida: item._sum.cantidad || 0,
          totalVentas: item._sum.subtotal || 0,
        }
      })
    )

    // 5. Ventas por Día (últimos 7 días)
    const ultimosDias = Array.from({ length: 7 }, (_, i) => {
      const fecha = new Date()
      fecha.setDate(fecha.getDate() - (6 - i))
      fecha.setHours(0, 0, 0, 0)
      return fecha
    })

    const ventasPorDia = await Promise.all(
      ultimosDias.map(async (fecha) => {
        const siguienteDia = new Date(fecha)
        siguienteDia.setDate(siguienteDia.getDate() + 1)

        const ventas = await prisma.venta.aggregate({
          where: {
            ...baseFilter,
            fecha: { gte: fecha, lt: siguienteDia },
            estado: 'ACTIVA',
          },
          _sum: { total: true },
          _count: true,
        })

        return {
          fecha: fecha.toISOString().split('T')[0],
          total: ventas._sum.total || 0,
          cantidad: ventas._count,
        }
      })
    )

    // 6. Comparación entre Sucursales (solo si no hay filtro de sucursal)
    let ventasPorSucursal: any[] = []
    if (!sucursalId) {
      const sucursales = await prisma.sucursal.findMany({
        where: { activo: true, ...empresaFilter },
        select: { id: true, nombre: true, codigo: true },
      })

      ventasPorSucursal = await Promise.all(
        sucursales.map(async (sucursal) => {
          const ventas = await prisma.venta.aggregate({
            where: {
              ...empresaFilter,
              sucursalId: sucursal.id,
              fecha: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) },
              estado: 'ACTIVA',
            },
            _sum: { total: true },
            _count: true,
          })
          return { sucursal: sucursal.nombre, total: ventas._sum.total || 0, cantidad: ventas._count }
        })
      )
    }

    // 7. Órdenes de Compra Pendientes
    const ordenesCompraPendientes = await prisma.ordenCompra.count({
      where: {
        ...baseFilter,
        estado: { in: ['PENDIENTE', 'CONFIRMADA', 'EN_TRANSITO'] },
      },
    })

    // 8. Total de Clientes
    const totalClientes = await prisma.cliente.count({
      where: { activo: true, ...empresaFilter },
    })

    // 9. Inventario Total
    const inventarioTotal = await prisma.autoParte.aggregate({
      where: autopartesFilter,
      _sum: { cantidad: true },
    })

    const autopartesParaValor = await prisma.autoParte.findMany({
      where: autopartesFilter,
      select: { cantidad: true, precioCompra: true },
    })
    const valorInventario = autopartesParaValor.reduce(
      (sum, ap) => sum + ap.cantidad * ap.precioCompra,
      0
    )

    return NextResponse.json({
      ventas: {
        hoy: { total: ventasHoy._sum.total || 0, cantidad: ventasHoy._count },
        mes: { total: ventasMes._sum.total || 0, cantidad: ventasMes._count },
        porDia: ventasPorDia,
      },
      ordenes: {
        pendientes: ordenesPendientes,
        completadas: ordenesCompletadas,
      },
      inventario: {
        bajoStock: inventarioBajoStock,
        total: inventarioTotal._sum.cantidad || 0,
        valorTotal: valorInventario,
      },
      topAutopartes: topAutopartesConDetalles,
      ventasPorSucursal,
      ordenesCompraPendientes,
      totalClientes,
    })
  } catch (error) {
    console.error('Error al obtener estadísticas del dashboard:', error)
    return NextResponse.json({ error: 'Error al obtener estadísticas del dashboard' }, { status: 500 })
  }
}
