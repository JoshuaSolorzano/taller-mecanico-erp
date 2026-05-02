import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)

    // Parámetros de filtro
    const sucursalId = searchParams.get('sucursalId')
    const clienteId = searchParams.get('clienteId')
    const fechaInicio = searchParams.get('fechaInicio')
    const fechaFin = searchParams.get('fechaFin')
    const agruparPor = searchParams.get('agruparPor') || 'dia' // dia, semana, mes, cliente, sucursal

    // Construir filtro base
    const where: any = {
      estado: 'ACTIVA',
    }

    if (session.empresaId) where.empresaId = session.empresaId

    if (sucursalId) {
      where.sucursalId = sucursalId
    }

    if (clienteId) {
      where.clienteId = clienteId
    }

    if (fechaInicio || fechaFin) {
      where.fecha = {}
      if (fechaInicio) {
        where.fecha.gte = new Date(fechaInicio)
      }
      if (fechaFin) {
        const fin = new Date(fechaFin)
        fin.setHours(23, 59, 59, 999)
        where.fecha.lte = fin
      }
    }

    // Obtener ventas con detalles
    const ventas = await prisma.venta.findMany({
      where,
      include: {
        cliente: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
          },
        },
        sucursal: {
          select: {
            id: true,
            codigo: true,
            nombre: true,
          },
        },
        productos: {
          include: {
            producto: {
              select: {
                codigo: true,
                nombre: true,
                categoria: true,
              },
            },
          },
        },
      },
      orderBy: {
        fecha: 'desc',
      },
    })

    // Estadísticas generales
    const totales = await prisma.venta.aggregate({
      where,
      _sum: {
        subtotal: true,
        impuesto: true,
        total: true,
      },
      _count: true,
      _avg: {
        total: true,
      },
    })

    // Agrupar datos según el parámetro
    let datosAgrupados: any[] = []

    if (agruparPor === 'dia') {
      // Agrupar por día
      const ventasPorDia = ventas.reduce((acc: any, venta) => {
        const fecha = venta.fecha.toISOString().split('T')[0]
        if (!acc[fecha]) {
          acc[fecha] = {
            fecha,
            ventas: [],
            total: 0,
            cantidad: 0,
            subtotal: 0,
            impuesto: 0,
          }
        }
        acc[fecha].ventas.push(venta)
        acc[fecha].total += venta.total
        acc[fecha].subtotal += venta.subtotal
        acc[fecha].impuesto += venta.impuesto
        acc[fecha].cantidad += 1
        return acc
      }, {})
      datosAgrupados = Object.values(ventasPorDia)
    } else if (agruparPor === 'mes') {
      // Agrupar por mes
      const ventasPorMes = ventas.reduce((acc: any, venta) => {
        const mes = `${venta.fecha.getFullYear()}-${String(venta.fecha.getMonth() + 1).padStart(2, '0')}`
        if (!acc[mes]) {
          acc[mes] = {
            periodo: mes,
            ventas: [],
            total: 0,
            cantidad: 0,
            subtotal: 0,
            impuesto: 0,
          }
        }
        acc[mes].ventas.push(venta)
        acc[mes].total += venta.total
        acc[mes].subtotal += venta.subtotal
        acc[mes].impuesto += venta.impuesto
        acc[mes].cantidad += 1
        return acc
      }, {})
      datosAgrupados = Object.values(ventasPorMes)
    } else if (agruparPor === 'cliente') {
      // Agrupar por cliente
      const ventasPorCliente = ventas.reduce((acc: any, venta) => {
        const clienteId = venta.clienteId || 'sin-cliente'
        if (!acc[clienteId]) {
          acc[clienteId] = {
            cliente: venta.cliente ? {
              id: venta.cliente.id,
              nombre: `${venta.cliente.nombre} ${venta.cliente.apellido || ''}`.trim(),
            } : null,
            ventas: [],
            total: 0,
            cantidad: 0,
            subtotal: 0,
            impuesto: 0,
          }
        }
        acc[clienteId].ventas.push(venta)
        acc[clienteId].total += venta.total
        acc[clienteId].subtotal += venta.subtotal
        acc[clienteId].impuesto += venta.impuesto
        acc[clienteId].cantidad += 1
        return acc
      }, {})
      datosAgrupados = Object.values(ventasPorCliente).sort((a: any, b: any) => b.total - a.total)
    } else if (agruparPor === 'sucursal') {
      // Agrupar por sucursal
      const ventasPorSucursal = ventas.reduce((acc: any, venta) => {
        const sucursalId = venta.sucursalId || 'sin-sucursal'
        if (!acc[sucursalId]) {
          acc[sucursalId] = {
            sucursal: venta.sucursal || null,
            ventas: [],
            total: 0,
            cantidad: 0,
            subtotal: 0,
            impuesto: 0,
          }
        }
        acc[sucursalId].ventas.push(venta)
        acc[sucursalId].total += venta.total
        acc[sucursalId].subtotal += venta.subtotal
        acc[sucursalId].impuesto += venta.impuesto
        acc[sucursalId].cantidad += 1
        return acc
      }, {})
      datosAgrupados = Object.values(ventasPorSucursal).sort((a: any, b: any) => b.total - a.total)
    }

    // Top productos vendidos
    const topProductos = await prisma.ventaProducto.groupBy({
      by: ['productoId'],
      where: {
        venta: where,
      },
      _sum: {
        cantidad: true,
        subtotal: true,
      },
      orderBy: {
        _sum: {
          cantidad: 'desc',
        },
      },
      take: 10,
    })

    const topProductosConDetalles = await Promise.all(
      topProductos.map(async (item) => {
        const producto = await prisma.autoParte.findUnique({
          where: { id: item.productoId },
          select: {
            codigo: true,
            nombre: true,
            categoria: true,
            precioVenta: true,
            precioCompra: true,
          },
        })
        return {
          ...producto,
          cantidadVendida: item._sum.cantidad || 0,
          totalVentas: item._sum.subtotal || 0,
          margen: producto ? ((producto.precioVenta - producto.precioCompra) / producto.precioVenta * 100) : 0,
        }
      })
    )

    return NextResponse.json({
      totales: {
        subtotal: totales._sum?.subtotal || 0,
        impuesto: totales._sum?.impuesto || 0,
        total: totales._sum?.total || 0,
        cantidad: totales._count,
        promedio: totales._avg?.total || 0,
      },
      ventas,
      datosAgrupados,
      topProductos: topProductosConDetalles,
      filtros: {
        sucursalId,
        clienteId,
        fechaInicio,
        fechaFin,
        agruparPor,
      },
    })
  } catch (error) {
    console.error('Error al generar reporte de ventas:', error)
    return NextResponse.json(
      { error: 'Error al generar reporte de ventas' },
      { status: 500 }
    )
  }
}
