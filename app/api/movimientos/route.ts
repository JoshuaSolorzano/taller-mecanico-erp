import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const searchParams = request.nextUrl.searchParams
    const autoParteId = searchParams.get('autoParteId')
    const tipo = searchParams.get('tipo')
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 100

    const where: any = {}
    if (session.empresaId) where.empresaId = session.empresaId
    if (autoParteId) where.autoParteId = autoParteId
    if (tipo) where.tipo = tipo

    const movimientos = await prisma.movimientoInventario.findMany({
      where,
      include: {
        autoParte: {
          select: { id: true, codigo: true, nombre: true, estadoParte: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    })

    return NextResponse.json(movimientos)
  } catch (error) {
    console.error('Error al obtener movimientos:', error)
    return NextResponse.json({ error: 'Error al obtener movimientos' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session || !session.empresaId) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const { autoParteId, tipo, cantidad, motivo, referencia, sucursalId } = body

    if (!autoParteId || !tipo || !cantidad) {
      return NextResponse.json({ error: 'AutoParte, tipo y cantidad son requeridos' }, { status: 400 })
    }

    if (!['AJUSTE', 'ENTRADA', 'DEVOLUCION'].includes(tipo)) {
      return NextResponse.json({ error: 'Solo se permiten ajustes, entradas o devoluciones manuales' }, { status: 400 })
    }

    const resultado = await prisma.$transaction(async (tx) => {
      const autoparte = await tx.autoParte.findFirst({
        where: { id: autoParteId, empresaId: session.empresaId! },
      })

      if (!autoparte) throw new Error('Autoparte no encontrada')

      let nuevaCantidad = autoparte.cantidad
      if (tipo === 'ENTRADA' || tipo === 'DEVOLUCION') {
        nuevaCantidad += cantidad
      } else if (tipo === 'AJUSTE') {
        nuevaCantidad += cantidad
      }

      if (nuevaCantidad < 0) throw new Error('La cantidad no puede ser negativa')

      await tx.autoParte.update({
        where: { id: autoParteId },
        data: { cantidad: nuevaCantidad },
      })

      const movimiento = await tx.movimientoInventario.create({
        data: {
          autoParteId,
          empresaId: session.empresaId!,
          sucursalId: sucursalId || session.sucursalId || null,
          tipo,
          cantidad: Math.abs(cantidad),
          cantidadAnterior: autoparte.cantidad,
          cantidadNueva: nuevaCantidad,
          motivo,
          referencia,
          tipoReferencia: tipo,
          usuario: `${session.nombre} ${session.apellido}`,
        },
        include: { autoParte: true },
      })

      return movimiento
    })

    return NextResponse.json(resultado, { status: 201 })
  } catch (error: any) {
    console.error('Error al crear movimiento:', error)
    return NextResponse.json({ error: error.message || 'Error al crear movimiento' }, { status: 500 })
  }
}
