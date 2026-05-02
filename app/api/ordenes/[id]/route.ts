import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const where: any = { id }
    if (session.empresaId) where.empresaId = session.empresaId

    const orden = await prisma.orden.findFirst({
      where,
      include: {
        cliente: true,
        vehiculo: true,
        mecanico: true,
        repuestos: { include: { autoParte: true } },
        servicios: { include: { servicio: true } },
        historial: { orderBy: { createdAt: 'desc' } },
        sucursal: { select: { id: true, nombre: true } },
      },
    })

    if (!orden) {
      return NextResponse.json({ error: 'Orden no encontrada' }, { status: 404 })
    }

    return NextResponse.json(orden)
  } catch (error) {
    return NextResponse.json({ error: 'Error al obtener la orden' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await request.json()
    const { estado, fechaCompletada, observaciones, diagnostico, mecanicoId, prioridad } = body

    const where: any = { id }
    if (session.empresaId) where.empresaId = session.empresaId

    const ordenActual = await prisma.orden.findFirst({ where })
    if (!ordenActual) {
      return NextResponse.json({ error: 'Orden no encontrada' }, { status: 404 })
    }

    const dataUpdate: any = {}
    if (estado !== undefined) dataUpdate.estado = estado
    if (fechaCompletada !== undefined) dataUpdate.fechaCompletada = fechaCompletada ? new Date(fechaCompletada) : null
    if (observaciones !== undefined) dataUpdate.observaciones = observaciones
    if (diagnostico !== undefined) dataUpdate.diagnostico = diagnostico
    if (mecanicoId !== undefined) dataUpdate.mecanicoId = mecanicoId || null
    if (prioridad !== undefined) dataUpdate.prioridad = prioridad

    // Si se pasa a ENTREGADO y antes no lo estaba, descontar inventario
    const pasandoAEntregado = estado === 'ENTREGADO' && ordenActual.estado !== 'ENTREGADO'

    let orden: any
    if (pasandoAEntregado) {
      // Obtener repuestos de la orden
      const ordenConRepuestos = await prisma.orden.findFirst({
        where,
        include: { repuestos: true },
      })

      orden = await prisma.$transaction(async (tx) => {
        const o = await tx.orden.update({
          where,
          data: { ...dataUpdate, fechaCompletada: dataUpdate.fechaCompletada ?? new Date() },
          include: {
            cliente: true, vehiculo: true,
            repuestos: { include: { autoParte: true } },
            servicios: { include: { servicio: true } },
          },
        })

        // Descontar stock de cada repuesto
        for (const rep of (ordenConRepuestos?.repuestos || [])) {
          const autoparte = await tx.autoParte.findUnique({ where: { id: rep.autoParteId } })
          if (!autoparte) continue
          const nuevaCantidad = Math.max(0, autoparte.cantidad - rep.cantidad)
          await tx.autoParte.update({
            where: { id: rep.autoParteId },
            data: { cantidad: nuevaCantidad },
          })
          await tx.movimientoInventario.create({
            data: {
              autoParteId: rep.autoParteId,
              empresaId: session.empresaId!,
              sucursalId: ordenActual.sucursalId ?? undefined,
              tipo: 'SALIDA',
              cantidad: rep.cantidad,
              cantidadAnterior: autoparte.cantidad,
              cantidadNueva: nuevaCantidad,
              motivo: `Entrega de orden ${ordenActual.numeroOrden}`,
              referencia: ordenActual.numeroOrden,
              tipoReferencia: 'ORDEN',
              usuario: `${session.nombre} ${session.apellido}`,
            },
          })
        }

        // Historial de estado
        await tx.historialOrden.create({
          data: {
            ordenId: id,
            estadoAnterior: ordenActual.estado,
            estadoNuevo: 'ENTREGADO',
            usuario: `${session.nombre} ${session.apellido}`,
          },
        })

        return o
      })
    } else {
      orden = await prisma.orden.update({
        where,
        data: dataUpdate,
        include: {
          cliente: true, vehiculo: true,
          repuestos: { include: { autoParte: true } },
          servicios: { include: { servicio: true } },
        },
      })

      // Registrar cambio en historial si hay cambio de estado
      if (estado && estado !== ordenActual.estado) {
        await prisma.historialOrden.create({
          data: {
            ordenId: id,
            estadoAnterior: ordenActual.estado,
            estadoNuevo: estado,
            usuario: `${session.nombre} ${session.apellido}`,
          },
        })
      }
    }

    return NextResponse.json(orden)
  } catch (error) {
    return NextResponse.json({ error: 'Error al actualizar la orden' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const where: any = { id }
    if (session.empresaId) where.empresaId = session.empresaId

    const orden = await prisma.orden.findFirst({ where })
    if (!orden) {
      return NextResponse.json({ error: 'Orden no encontrada' }, { status: 404 })
    }

    await prisma.orden.delete({ where: { id } })

    return NextResponse.json({ message: 'Orden eliminada correctamente' })
  } catch (error) {
    return NextResponse.json({ error: 'Error al eliminar la orden' }, { status: 500 })
  }
}
