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
    const fechaInicio = searchParams.get('fechaInicio')
    const fechaFin = searchParams.get('fechaFin')
    const agruparPor = searchParams.get('agruparPor') || 'producto' // producto, categoria, sucursal, periodo

    // Construir filtro de ventas
    const whereVentas: any = {
      estado: 'ACTIVA',
    }

    if (session.empresaId) whereVentas.empresaId = session.empresaId

    if (sucursalId) {
      whereVentas.sucursalId = sucursalId
    }

    if (fechaInicio || fechaFin) {
      whereVentas.fecha = {}
      if (fechaInicio) {
        whereVentas.fecha.gte = new Date(fechaInicio)
      }
      if (fechaFin) {
        const fin = new Date(fechaFin)
        fin.setHours(23, 59, 59, 999)
        whereVentas.fecha.lte = fin
      }
    }

    // Obtener productos vendidos con detalles de rentabilidad
    const productosVendidos = await prisma.ventaProducto.findMany({
      where: {
        venta: whereVentas,
      },
      include: {
        producto: {
          select: {
            id: true,
            codigo: true,
            nombre: true,
            categoria: true,
            precioCompra: true,
            precioVenta: true,
          },
        },
        venta: {
          select: {
            fecha: true,
            sucursal: {
              select: {
                id: true,
                codigo: true,
                nombre: true,
              },
            },
          },
        },
      },
    })

    // Calcular rentabilidad por producto vendido
    const rentabilidadDetallada = productosVendidos.map((item) => {
      const costoTotal = item.producto.precioCompra * item.cantidad
      const ventaTotal = item.subtotal
      const utilidad = ventaTotal - costoTotal
      const margenPorcentaje = ventaTotal > 0 ? (utilidad / ventaTotal) * 100 : 0

      return {
        productoId: item.productoId,
        producto: item.producto,
        cantidad: item.cantidad,
        precioVenta: item.precioUnitario,
        costoUnitario: item.producto.precioCompra,
        costoTotal,
        ventaTotal,
        utilidad,
        margenPorcentaje,
        fecha: item.venta.fecha,
        sucursal: item.venta.sucursal,
      }
    })

    // Totales generales
    const totalVentas = rentabilidadDetallada.reduce((sum, item) => sum + item.ventaTotal, 0)
    const totalCostos = rentabilidadDetallada.reduce((sum, item) => sum + item.costoTotal, 0)
    const utilidadTotal = rentabilidadDetallada.reduce((sum, item) => sum + item.utilidad, 0)
    const totales = {
      totalVentas,
      totalCostos,
      utilidadTotal,
      cantidadProductos: rentabilidadDetallada.length,
      margenPromedio: totalVentas > 0 ? (utilidadTotal / totalVentas) * 100 : 0,
    }

    // Datos agrupados
    let datosAgrupados: any[] = []

    if (agruparPor === 'producto') {
      const porProducto = rentabilidadDetallada.reduce((acc: any, item) => {
        const prodId = item.productoId
        if (!acc[prodId]) {
          acc[prodId] = {
            producto: item.producto,
            cantidadVendida: 0,
            ventaTotal: 0,
            costoTotal: 0,
            utilidad: 0,
            transacciones: 0,
          }
        }
        acc[prodId].cantidadVendida += item.cantidad
        acc[prodId].ventaTotal += item.ventaTotal
        acc[prodId].costoTotal += item.costoTotal
        acc[prodId].utilidad += item.utilidad
        acc[prodId].transacciones += 1
        return acc
      }, {})

      datosAgrupados = Object.values(porProducto).map((item: any) => ({
        ...item,
        margenPorcentaje: item.ventaTotal > 0 ? (item.utilidad / item.ventaTotal) * 100 : 0,
      })).sort((a: any, b: any) => b.utilidad - a.utilidad)

    } else if (agruparPor === 'categoria') {
      const porCategoria = rentabilidadDetallada.reduce((acc: any, item) => {
        const cat = item.producto.categoria || 'Sin Categoría'
        if (!acc[cat]) {
          acc[cat] = {
            categoria: cat,
            cantidadVendida: 0,
            ventaTotal: 0,
            costoTotal: 0,
            utilidad: 0,
            productos: new Set(),
          }
        }
        acc[cat].cantidadVendida += item.cantidad
        acc[cat].ventaTotal += item.ventaTotal
        acc[cat].costoTotal += item.costoTotal
        acc[cat].utilidad += item.utilidad
        acc[cat].productos.add(item.productoId)
        return acc
      }, {})

      datosAgrupados = Object.values(porCategoria).map((item: any) => ({
        ...item,
        productos: item.productos.size,
        margenPorcentaje: item.ventaTotal > 0 ? (item.utilidad / item.ventaTotal) * 100 : 0,
      })).sort((a: any, b: any) => b.utilidad - a.utilidad)

    } else if (agruparPor === 'sucursal') {
      const porSucursal = rentabilidadDetallada.reduce((acc: any, item) => {
        const sucId = item.sucursal?.id || 'sin-sucursal'
        if (!acc[sucId]) {
          acc[sucId] = {
            sucursal: item.sucursal || null,
            cantidadVendida: 0,
            ventaTotal: 0,
            costoTotal: 0,
            utilidad: 0,
            transacciones: 0,
          }
        }
        acc[sucId].cantidadVendida += item.cantidad
        acc[sucId].ventaTotal += item.ventaTotal
        acc[sucId].costoTotal += item.costoTotal
        acc[sucId].utilidad += item.utilidad
        acc[sucId].transacciones += 1
        return acc
      }, {})

      datosAgrupados = Object.values(porSucursal).map((item: any) => ({
        ...item,
        margenPorcentaje: item.ventaTotal > 0 ? (item.utilidad / item.ventaTotal) * 100 : 0,
      })).sort((a: any, b: any) => b.utilidad - a.utilidad)

    } else if (agruparPor === 'periodo') {
      const porPeriodo = rentabilidadDetallada.reduce((acc: any, item) => {
        const mes = `${item.fecha.getFullYear()}-${String(item.fecha.getMonth() + 1).padStart(2, '0')}`
        if (!acc[mes]) {
          acc[mes] = {
            periodo: mes,
            cantidadVendida: 0,
            ventaTotal: 0,
            costoTotal: 0,
            utilidad: 0,
            transacciones: 0,
          }
        }
        acc[mes].cantidadVendida += item.cantidad
        acc[mes].ventaTotal += item.ventaTotal
        acc[mes].costoTotal += item.costoTotal
        acc[mes].utilidad += item.utilidad
        acc[mes].transacciones += 1
        return acc
      }, {})

      datosAgrupados = Object.values(porPeriodo).map((item: any) => ({
        ...item,
        margenPorcentaje: item.ventaTotal > 0 ? (item.utilidad / item.ventaTotal) * 100 : 0,
      })).sort((a: any, b: any) => a.periodo.localeCompare(b.periodo))
    }

    // Top productos más rentables
    const topRentables = datosAgrupados
      .filter((item: any) => item.producto)
      .slice(0, 10)

    // Productos con margen bajo (menos del 10%)
    const margenBajo = datosAgrupados
      .filter((item: any) => item.producto && item.margenPorcentaje < 10)
      .slice(0, 10)

    return NextResponse.json({
      totales,
      rentabilidadDetallada,
      datosAgrupados,
      topRentables,
      margenBajo,
      filtros: {
        sucursalId,
        fechaInicio,
        fechaFin,
        agruparPor,
      },
    })
  } catch (error) {
    console.error('Error al generar reporte de rentabilidad:', error)
    return NextResponse.json(
      { error: 'Error al generar reporte de rentabilidad' },
      { status: 500 }
    )
  }
}
