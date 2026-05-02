import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    // Parámetros de filtro
    const sucursalId = searchParams.get('sucursalId')
    const categoria = searchParams.get('categoria')
    const proveedorId = searchParams.get('proveedorId')
    const soloStockBajo = searchParams.get('soloStockBajo') === 'true'
    const agruparPor = searchParams.get('agruparPor') || 'producto' // producto, categoria, sucursal, proveedor

    // Construir filtro base
    const where: any = {
      activo: true,
    }

    if (sucursalId) {
      where.sucursalId = sucursalId
    }

    if (categoria) {
      where.categoria = categoria
    }

    if (proveedorId) {
      where.proveedorId = proveedorId
    }

    if (soloStockBajo) {
      where.cantidad = {
        lte: prisma.autoParte.fields.stockMinimo,
      }
    }

    // Obtener inventario con detalles
    const inventario = await prisma.autoParte.findMany({
      where,
      include: {
        proveedor: {
          select: {
            id: true,
            codigo: true,
            nombre: true,
          },
        },
        sucursal: {
          select: {
            id: true,
            codigo: true,
            nombre: true,
          },
        },
      },
      orderBy: {
        nombre: 'asc',
      },
    })

    // Calcular valorización
    const valorizado = inventario.map((item) => ({
      ...item,
      valorCompra: item.cantidad * item.precioCompra,
      valorVenta: item.cantidad * item.precioVenta,
      margenUnitario: item.precioVenta - item.precioCompra,
      porcentajeMargen: ((item.precioVenta - item.precioCompra) / item.precioVenta) * 100,
      valorMargen: item.cantidad * (item.precioVenta - item.precioCompra),
      estadoStock: item.cantidad <= item.stockMinimo ? 'BAJO' : item.cantidad <= item.stockMinimo * 2 ? 'MEDIO' : 'NORMAL',
    }))

    // Totales generales
    const totales = {
      totalProductos: inventario.length,
      cantidadTotal: inventario.reduce((sum, item) => sum + item.cantidad, 0),
      valorCompraTotal: valorizado.reduce((sum, item) => sum + item.valorCompra, 0),
      valorVentaTotal: valorizado.reduce((sum, item) => sum + item.valorVenta, 0),
      margenTotal: valorizado.reduce((sum, item) => sum + item.valorMargen, 0),
      stockBajo: valorizado.filter((item) => item.estadoStock === 'BAJO').length,
    }

    // Datos agrupados
    let datosAgrupados: any[] = []

    if (agruparPor === 'categoria') {
      const porCategoria = valorizado.reduce((acc: any, item) => {
        const cat = item.categoria || 'Sin Categoría'
        if (!acc[cat]) {
          acc[cat] = {
            categoria: cat,
            productos: [],
            cantidad: 0,
            valorCompra: 0,
            valorVenta: 0,
            margen: 0,
          }
        }
        acc[cat].productos.push(item)
        acc[cat].cantidad += item.cantidad
        acc[cat].valorCompra += item.valorCompra
        acc[cat].valorVenta += item.valorVenta
        acc[cat].margen += item.valorMargen
        return acc
      }, {})
      datosAgrupados = Object.values(porCategoria).sort((a: any, b: any) => b.valorVenta - a.valorVenta)
    } else if (agruparPor === 'sucursal') {
      const porSucursal = valorizado.reduce((acc: any, item) => {
        const sucursalId = item.sucursalId || 'sin-sucursal'
        if (!acc[sucursalId]) {
          acc[sucursalId] = {
            sucursal: item.sucursal || null,
            productos: [],
            cantidad: 0,
            valorCompra: 0,
            valorVenta: 0,
            margen: 0,
          }
        }
        acc[sucursalId].productos.push(item)
        acc[sucursalId].cantidad += item.cantidad
        acc[sucursalId].valorCompra += item.valorCompra
        acc[sucursalId].valorVenta += item.valorVenta
        acc[sucursalId].margen += item.valorMargen
        return acc
      }, {})
      datosAgrupados = Object.values(porSucursal).sort((a: any, b: any) => b.valorVenta - a.valorVenta)
    } else if (agruparPor === 'proveedor') {
      const porProveedor = valorizado.reduce((acc: any, item) => {
        const proveedorId = item.proveedorId || 'sin-proveedor'
        if (!acc[proveedorId]) {
          acc[proveedorId] = {
            proveedor: item.proveedor || null,
            productos: [],
            cantidad: 0,
            valorCompra: 0,
            valorVenta: 0,
            margen: 0,
          }
        }
        acc[proveedorId].productos.push(item)
        acc[proveedorId].cantidad += item.cantidad
        acc[proveedorId].valorCompra += item.valorCompra
        acc[proveedorId].valorVenta += item.valorVenta
        acc[proveedorId].margen += item.valorMargen
        return acc
      }, {})
      datosAgrupados = Object.values(porProveedor).sort((a: any, b: any) => b.valorVenta - a.valorVenta)
    }

    // Alertas de stock
    const alertasStock = valorizado
      .filter((item) => item.estadoStock === 'BAJO')
      .sort((a, b) => a.cantidad - b.cantidad)
      .slice(0, 20)

    // Top productos por valor
    const topPorValor = valorizado
      .sort((a, b) => b.valorVenta - a.valorVenta)
      .slice(0, 10)

    return NextResponse.json({
      totales,
      inventario: valorizado,
      datosAgrupados,
      alertasStock,
      topPorValor,
      filtros: {
        sucursalId,
        categoria,
        proveedorId,
        soloStockBajo,
        agruparPor,
      },
    })
  } catch (error) {
    console.error('Error al generar reporte de inventario:', error)
    return NextResponse.json(
      { error: 'Error al generar reporte de inventario' },
      { status: 500 }
    )
  }
}
