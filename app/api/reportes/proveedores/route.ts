import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)

    // Parámetros de filtro
    const proveedorId = searchParams.get('proveedorId')
    const sucursalId = searchParams.get('sucursalId')
    const fechaInicio = searchParams.get('fechaInicio')
    const fechaFin = searchParams.get('fechaFin')

    // Construir filtro base para órdenes de compra
    const whereOrdenes: any = {}

    if (session.empresaId) whereOrdenes.empresaId = session.empresaId

    if (proveedorId) {
      whereOrdenes.proveedorId = proveedorId
    }

    if (sucursalId) {
      whereOrdenes.sucursalId = sucursalId
    }

    if (fechaInicio || fechaFin) {
      whereOrdenes.fecha = {}
      if (fechaInicio) {
        whereOrdenes.fecha.gte = new Date(fechaInicio)
      }
      if (fechaFin) {
        const fin = new Date(fechaFin)
        fin.setHours(23, 59, 59, 999)
        whereOrdenes.fecha.lte = fin
      }
    }

    // Obtener órdenes de compra
    const ordenesCompra = await prisma.ordenCompra.findMany({
      where: whereOrdenes,
      include: {
        proveedor: {
          select: {
            id: true,
            codigo: true,
            nombre: true,
            telefono: true,
            email: true,
            ciudad: true,
            condicionesPago: true,
            tiempoEntrega: true,
          },
        },
        sucursal: {
          select: {
            codigo: true,
            nombre: true,
          },
        },
        items: {
          include: {
            autoParte: {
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

    // Análisis por proveedor
    const analisisPorProveedor = ordenesCompra.reduce((acc: any, orden) => {
      const provId = orden.proveedorId
      if (!acc[provId]) {
        acc[provId] = {
          proveedor: orden.proveedor,
          ordenes: [],
          totalOrdenes: 0,
          totalCompras: 0,
          ordenesRecibidas: 0,
          ordenesPendientes: 0,
          ordenesCanceladas: 0,
          tiempoPromedioEntrega: 0,
          productosComprados: new Set(),
        }
      }

      acc[provId].ordenes.push(orden)
      acc[provId].totalOrdenes += 1
      acc[provId].totalCompras += orden.total

      if (orden.estado === 'RECIBIDA') {
        acc[provId].ordenesRecibidas += 1
        // Calcular tiempo de entrega si hay fechas
        if (orden.fechaRecibida && orden.fecha) {
          const dias = Math.ceil(
            (orden.fechaRecibida.getTime() - orden.fecha.getTime()) / (1000 * 60 * 60 * 24)
          )
          acc[provId].tiempoPromedioEntrega += dias
        }
      } else if (orden.estado === 'CANCELADA') {
        acc[provId].ordenesCanceladas += 1
      } else {
        acc[provId].ordenesPendientes += 1
      }

      // Contar productos únicos
      orden.items.forEach((item) => {
        acc[provId].productosComprados.add(item.autoParteId)
      })

      return acc
    }, {})

    // Calcular promedios y ordenar
    const proveedoresAnalisis = Object.values(analisisPorProveedor).map((item: any) => {
      const tiempoPromedio =
        item.ordenesRecibidas > 0
          ? Math.round(item.tiempoPromedioEntrega / item.ordenesRecibidas)
          : 0

      const tasaCumplimiento =
        item.totalOrdenes > 0
          ? parseFloat(((item.ordenesRecibidas / item.totalOrdenes) * 100).toFixed(1))
          : 0

      const compraPromedio =
        item.totalOrdenes > 0 ? item.totalCompras / item.totalOrdenes : 0

      return {
        ...item,
        productosComprados: item.productosComprados.size,
        tiempoPromedioEntrega: tiempoPromedio,
        tasaCumplimiento,
        compraPromedio,
      }
    }).sort((a: any, b: any) => b.totalCompras - a.totalCompras)

    // Top proveedores por volumen de compra
    const topProveedores = proveedoresAnalisis.slice(0, 10)

    // Proveedores con mejor tiempo de entrega
    const mejorTiempoEntrega = [...proveedoresAnalisis]
      .filter((p: any) => p.ordenesRecibidas > 0)
      .sort((a: any, b: any) => a.tiempoPromedioEntrega - b.tiempoPromedioEntrega)
      .slice(0, 5)

    // Proveedores con mejor tasa de cumplimiento
    const mejorCumplimiento = [...proveedoresAnalisis]
      .sort((a: any, b: any) => b.tasaCumplimiento - a.tasaCumplimiento)
      .slice(0, 5)

    // Análisis de productos por proveedor
    const productosPorProveedor = await prisma.autoParte.groupBy({
      by: ['proveedorId'],
      where: {
        activo: true,
        proveedorId: { not: null },
      },
      _count: {
        id: true,
      },
      _sum: {
        cantidad: true,
      },
    })

    const productosConDetalles = await Promise.all(
      productosPorProveedor.map(async (item) => {
        if (!item.proveedorId) return null

        const proveedor = await prisma.proveedor.findUnique({
          where: { id: item.proveedorId },
          select: {
            id: true,
            codigo: true,
            nombre: true,
          },
        })

        return {
          proveedor,
          totalProductos: item._count.id,
          stockTotal: item._sum.cantidad || 0,
        }
      })
    )

    // Totales generales
    const totales = {
      totalProveedores: proveedoresAnalisis.length,
      totalOrdenes: ordenesCompra.length,
      totalCompras: ordenesCompra.reduce((sum, orden) => sum + orden.total, 0),
      ordenesRecibidas: ordenesCompra.filter((o) => o.estado === 'RECIBIDA').length,
      ordenesPendientes: ordenesCompra.filter((o) =>
        ['PENDIENTE', 'CONFIRMADA', 'EN_TRANSITO'].includes(o.estado)
      ).length,
      ordenesCanceladas: ordenesCompra.filter((o) => o.estado === 'CANCELADA').length,
    }

    // Análisis de precios por producto (comparación entre proveedores)
    const productosMultiplesProveedores = await prisma.autoParte.groupBy({
      by: ['nombre'],
      where: {
        activo: true,
      },
      _count: {
        id: true,
      },
      having: {
        id: {
          _count: {
            gt: 1,
          },
        },
      },
    })

    const comparacionPrecios = await Promise.all(
      productosMultiplesProveedores.slice(0, 10).map(async (item) => {
        const productos = await prisma.autoParte.findMany({
          where: {
            nombre: item.nombre,
            activo: true,
          },
          include: {
            proveedor: {
              select: {
                codigo: true,
                nombre: true,
              },
            },
          },
        })

        return {
          producto: item.nombre,
          proveedores: productos.map((p) => ({
            proveedor: p.proveedor,
            precioCompra: p.precioCompra,
            precioVenta: p.precioVenta,
            cantidad: p.cantidad,
          })),
          precioMin: Math.min(...productos.map((p) => p.precioCompra)),
          precioMax: Math.max(...productos.map((p) => p.precioCompra)),
          diferenciaPrecio: Math.max(...productos.map((p) => p.precioCompra)) -
            Math.min(...productos.map((p) => p.precioCompra)),
        }
      })
    )

    return NextResponse.json({
      totales,
      proveedoresAnalisis,
      topProveedores,
      mejorTiempoEntrega,
      mejorCumplimiento,
      productosConDetalles: productosConDetalles.filter((p) => p !== null),
      comparacionPrecios,
      filtros: {
        proveedorId,
        sucursalId,
        fechaInicio,
        fechaFin,
      },
    })
  } catch (error) {
    console.error('Error al generar análisis de proveedores:', error)
    return NextResponse.json(
      { error: 'Error al generar análisis de proveedores' },
      { status: 500 }
    )
  }
}
