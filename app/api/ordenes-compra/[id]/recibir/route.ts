import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await request.json()
    const { itemsRecibidos, fechaRecibida } = body
    const usuarioNombre = `${session.nombre} ${session.apellido}`

    if (!itemsRecibidos || itemsRecibidos.length === 0) {
      return NextResponse.json(
        { error: 'Debe especificar los items recibidos' },
        { status: 400 }
      )
    }

    const where: any = { id }
    if (session.empresaId) where.empresaId = session.empresaId

    const ordenCompra = await prisma.ordenCompra.findFirst({
      where,
      include: {
        items: {
          include: {
            autoParte: true,
          },
        },
      },
    })

    if (!ordenCompra) {
      return NextResponse.json(
        { error: 'Orden de compra no encontrada' },
        { status: 404 }
      )
    }

    const resultado = await prisma.$transaction(async (tx) => {
      for (const itemRecibido of itemsRecibidos) {
        const item = ordenCompra.items.find((i) => i.id === itemRecibido.itemId)

        if (!item) continue

        const cantidadARecibir = itemRecibido.cantidadRecibida
        const nuevaCantidadRecibida = item.cantidadRecibida + cantidadARecibir

        await tx.ordenCompraItem.update({
          where: { id: item.id },
          data: { cantidadRecibida: nuevaCantidadRecibida },
        })

        const autoparteActual = await tx.autoParte.findUnique({
          where: { id: item.autoParteId },
        })

        if (autoparteActual) {
          const nuevaCantidad = autoparteActual.cantidad + cantidadARecibir

          await tx.autoParte.update({
            where: { id: item.autoParteId },
            data: { cantidad: nuevaCantidad },
          })

          await tx.movimientoInventario.create({
            data: {
              autoParteId: item.autoParteId,
              empresaId: session.empresaId || ordenCompra.empresaId,
              sucursalId: session.sucursalId || undefined,
              tipo: 'ENTRADA',
              cantidad: cantidadARecibir,
              cantidadAnterior: autoparteActual.cantidad,
              cantidadNueva: nuevaCantidad,
              motivo: `Recepción de orden de compra ${ordenCompra.numeroOrden}`,
              referencia: ordenCompra.numeroOrden,
              tipoReferencia: 'ORDEN_COMPRA',
              costo: item.precioUnitario,
              usuario: usuarioNombre,
            },
          })
        }
      }

      const todosItemsRecibidos = await tx.ordenCompraItem.findMany({
        where: { ordenCompraId: id },
      })

      const recibidoCompleto = todosItemsRecibidos.every(
        (item) => item.cantidadRecibida >= item.cantidad
      )
      const recibidoParcial = todosItemsRecibidos.some(
        (item) => item.cantidadRecibida > 0
      )

      let nuevoEstado = ordenCompra.estado
      if (recibidoCompleto) {
        nuevoEstado = 'RECIBIDA'
      } else if (recibidoParcial) {
        nuevoEstado = 'RECIBIDA_PARCIAL'
      }

      return await tx.ordenCompra.update({
        where: { id },
        data: {
          estado: nuevoEstado,
          fechaRecibida: fechaRecibida ? new Date(fechaRecibida) : new Date(),
        },
        include: {
          proveedor: true,
          items: {
            include: {
              autoParte: true,
            },
          },
        },
      })
    })

    return NextResponse.json(resultado)
  } catch (error) {
    console.error('Error al recibir orden de compra:', error)
    return NextResponse.json(
      { error: 'Error al recibir orden de compra' },
      { status: 500 }
    )
  }
}
