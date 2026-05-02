import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)

    const productoId = searchParams.get('productoId')
    const sucursalId = searchParams.get('sucursalId')
    const fechaInicio = searchParams.get('fechaInicio')
    const fechaFin = searchParams.get('fechaFin')
    const tipoMovimiento = searchParams.get('tipoMovimiento')

    if (!productoId) {
      return NextResponse.json(
        { error: 'El ID del producto es requerido para el kardex' },
        { status: 400 }
      )
    }

    const productoWhere: any = { id: productoId }
    if (session.empresaId) productoWhere.empresaId = session.empresaId

    const producto = await prisma.autoParte.findFirst({
      where: productoWhere,
      include: {
        proveedor: {
          select: {
            codigo: true,
            nombre: true,
          },
        },
        sucursal: {
          select: {
            codigo: true,
            nombre: true,
          },
        },
      },
    })

    if (!producto) {
      return NextResponse.json(
        { error: 'Producto no encontrado' },
        { status: 404 }
      )
    }

    const where: any = {
      autoParteId: productoId,
    }

    if (session.empresaId) where.empresaId = session.empresaId

    if (sucursalId) {
      where.sucursalId = sucursalId
    }

    if (tipoMovimiento) {
      where.tipo = tipoMovimiento
    }

    if (fechaInicio || fechaFin) {
      where.createdAt = {}
      if (fechaInicio) {
        where.createdAt.gte = new Date(fechaInicio)
      }
      if (fechaFin) {
        const fin = new Date(fechaFin)
        fin.setHours(23, 59, 59, 999)
        where.createdAt.lte = fin
      }
    }

    const movimientos = await prisma.movimientoInventario.findMany({
      where,
      include: {
        sucursal: {
          select: {
            codigo: true,
            nombre: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    })

    let saldoAcumulado = 0
    const kardex = movimientos.map((movimiento) => {
      let cantidadMovimiento = 0
      if (movimiento.tipo === 'ENTRADA' || movimiento.tipo === 'DEVOLUCION') {
        cantidadMovimiento = movimiento.cantidad
        saldoAcumulado += movimiento.cantidad
      } else if (movimiento.tipo === 'SALIDA') {
        cantidadMovimiento = -movimiento.cantidad
        saldoAcumulado -= movimiento.cantidad
      } else if (movimiento.tipo === 'AJUSTE') {
        cantidadMovimiento = movimiento.cantidadNueva - movimiento.cantidadAnterior
        saldoAcumulado += cantidadMovimiento
      }

      return {
        id: movimiento.id,
        fecha: movimiento.createdAt,
        tipo: movimiento.tipo,
        cantidad: movimiento.cantidad,
        cantidadMovimiento,
        precioUnitario: movimiento.costo ?? 0,
        valorTotal: movimiento.cantidad * (movimiento.costo ?? 0),
        saldo: saldoAcumulado,
        motivo: movimiento.motivo,
        referencia: movimiento.referencia,
        sucursal: movimiento.sucursal,
      }
    })

    const estadisticas = {
      totalMovimientos: movimientos.length,
      entradas: movimientos.filter((m) => m.tipo === 'ENTRADA' || m.tipo === 'DEVOLUCION').reduce((sum, m) => sum + m.cantidad, 0),
      salidas: movimientos.filter((m) => m.tipo === 'SALIDA').reduce((sum, m) => sum + m.cantidad, 0),
      ajustes: movimientos.filter((m) => m.tipo === 'AJUSTE').length,
      devoluciones: movimientos.filter((m) => m.tipo === 'DEVOLUCION').length,
      saldoFinal: saldoAcumulado,
      saldoActual: producto.cantidad,
    }

    const resumenPorTipo = movimientos.reduce((acc: any, mov) => {
      if (!acc[mov.tipo]) {
        acc[mov.tipo] = {
          tipo: mov.tipo,
          cantidad: 0,
          valorTotal: 0,
          movimientos: 0,
        }
      }
      acc[mov.tipo].cantidad += mov.cantidad
      acc[mov.tipo].valorTotal += mov.cantidad * (mov.costo ?? 0)
      acc[mov.tipo].movimientos += 1
      return acc
    }, {})

    const resumenPorPeriodo = movimientos.reduce((acc: any, mov) => {
      const mes = `${mov.createdAt.getFullYear()}-${String(mov.createdAt.getMonth() + 1).padStart(2, '0')}`
      if (!acc[mes]) {
        acc[mes] = {
          periodo: mes,
          entradas: 0,
          salidas: 0,
          valorTotal: 0,
          movimientos: 0,
        }
      }
      if (mov.tipo === 'ENTRADA' || mov.tipo === 'DEVOLUCION') {
        acc[mes].entradas += mov.cantidad
      } else if (mov.tipo === 'SALIDA') {
        acc[mes].salidas += mov.cantidad
      }
      acc[mes].valorTotal += mov.cantidad * (mov.costo ?? 0)
      acc[mes].movimientos += 1
      return acc
    }, {})

    return NextResponse.json({
      producto: {
        id: producto.id,
        codigo: producto.codigo,
        nombre: producto.nombre,
        categoria: producto.categoria,
        cantidad: producto.cantidad,
        stockMinimo: producto.stockMinimo,
        precioCompra: producto.precioCompra,
        precioVenta: producto.precioVenta,
        proveedor: producto.proveedor,
        sucursal: producto.sucursal,
      },
      kardex,
      estadisticas,
      resumenPorTipo: Object.values(resumenPorTipo),
      resumenPorPeriodo: Object.values(resumenPorPeriodo).sort((a: any, b: any) => a.periodo.localeCompare(b.periodo)),
      filtros: {
        productoId,
        sucursalId,
        fechaInicio,
        fechaFin,
        tipoMovimiento,
      },
    })
  } catch (error) {
    console.error('Error al generar kardex:', error)
    return NextResponse.json(
      { error: 'Error al generar kardex' },
      { status: 500 }
    )
  }
}
