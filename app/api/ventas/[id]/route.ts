import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    const { id } = await params

    const venta = await prisma.venta.findFirst({
      where: { id, empresaId: session.empresaId! },
      include: {
        cliente: true,
        vehiculo: { select: { id: true, marca: true, modelo: true, placa: true } },
        productos: { include: { producto: { select: { codigo: true, nombre: true, categoria: true } } } },
        servicios: { include: { servicio: { select: { codigo: true, nombre: true, categoria: true } } } },
        sucursal: { select: { id: true, nombre: true } },
      },
    })

    if (!venta) return NextResponse.json({ error: 'Venta no encontrada' }, { status: 404 })
    return NextResponse.json(venta)
  } catch (error) {
    console.error('Error al obtener venta:', error)
    return NextResponse.json({ error: 'Error al obtener venta' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    const { id } = await params

    const existing = await prisma.venta.findFirst({ where: { id, empresaId: session.empresaId! } })
    if (!existing) return NextResponse.json({ error: 'Venta no encontrada' }, { status: 404 })

    const body = await request.json()
    const { estado, estadoPago, metodoPago, observaciones, montoPagado } = body

    // Validar transiciones de estado permitidas
    if (estado && (existing.estado === 'ANULADA' || existing.estado === 'DEVUELTA')) {
      return NextResponse.json({ error: 'No se puede modificar una venta anulada o devuelta' }, { status: 400 })
    }

    // Helper: restaurar inventario (para anulación y devolución)
    const restaurarInventario = async (tx: any, nuevoEstado: string, motivo: string, tipoRef: string) => {
      const ventaProductos = await tx.ventaProducto.findMany({ where: { ventaId: id } })
      for (const vp of ventaProductos) {
        const autoparte = await tx.autoParte.findUnique({ where: { id: vp.productoId } })
        if (autoparte) {
          await tx.autoParte.update({
            where: { id: vp.productoId },
            data: { cantidad: { increment: vp.cantidad } },
          })
          await tx.movimientoInventario.create({
            data: {
              autoParteId: vp.productoId,
              empresaId: session.empresaId!,
              sucursalId: existing.sucursalId,
              tipo: 'DEVOLUCION',
              cantidad: vp.cantidad,
              cantidadAnterior: autoparte.cantidad,
              cantidadNueva: autoparte.cantidad + vp.cantidad,
              motivo,
              referencia: existing.numeroVenta,
              tipoReferencia: tipoRef,
              usuario: `${session.nombre} ${session.apellido}`,
            },
          })
        }
      }
      await tx.venta.update({
        where: { id },
        data: {
          estado: nuevoEstado,
          estadoPago: 'PENDIENTE',
          observaciones: observaciones ?? existing.observaciones,
        },
      })
    }

    // Si se anula la venta, restaurar inventario
    if (estado === 'ANULADA' && existing.estado === 'ACTIVA') {
      await prisma.$transaction(tx =>
        restaurarInventario(tx, 'ANULADA', `Anulación de venta ${existing.numeroVenta}`, 'ANULACION')
      )
      const ventaActualizada = await prisma.venta.findUnique({ where: { id } })
      return NextResponse.json(ventaActualizada)
    }

    // Si se devuelve la venta, restaurar inventario
    if (estado === 'DEVUELTA' && existing.estado === 'ACTIVA') {
      await prisma.$transaction(tx =>
        restaurarInventario(tx, 'DEVUELTA', `Devolución de venta ${existing.numeroVenta}`, 'DEVOLUCION')
      )
      const ventaActualizada = await prisma.venta.findUnique({ where: { id } })
      return NextResponse.json(ventaActualizada)
    }

    // Actualizar estadoPago (gestión de crédito)
    const updateData: any = {}
    if (estado) updateData.estado = estado
    if (estadoPago) {
      updateData.estadoPago = estadoPago
      if (estadoPago === 'PAGADO') updateData.fechaPago = new Date()
    }
    if (metodoPago) updateData.metodoPago = metodoPago
    if (observaciones !== undefined) updateData.observaciones = observaciones

    const venta = await prisma.venta.update({ where: { id }, data: updateData })
    return NextResponse.json(venta)
  } catch (error) {
    console.error('Error al actualizar venta:', error)
    return NextResponse.json({ error: 'Error al actualizar venta' }, { status: 500 })
  }
}
