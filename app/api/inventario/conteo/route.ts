import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

// POST /api/inventario/conteo
// Body: { items: [{ autoParteId, cantidadContada }], motivo?, sucursalId? }
// Aplica ajustes masivos de inventario basados en un conteo físico

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session || !session.empresaId) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const { items, motivo, sucursalId } = body

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'Se requiere al menos un item' }, { status: 400 })
    }

    const referencia = `CONTEO-${Date.now()}`
    const usuario = `${session.nombre} ${session.apellido}`
    const motivoFinal = motivo || 'Conteo físico de inventario'

    const resultados = await prisma.$transaction(async (tx) => {
      const ajustes = []

      for (const item of items) {
        const { autoParteId, cantidadContada } = item

        if (!autoParteId || cantidadContada === undefined || cantidadContada === null) continue
        if (cantidadContada < 0) continue

        const autoparte = await tx.autoParte.findFirst({
          where: { id: autoParteId, empresaId: session.empresaId! },
        })

        if (!autoparte) continue

        const diferencia = cantidadContada - autoparte.cantidad
        if (diferencia === 0) continue // Sin cambio, no registrar

        await tx.autoParte.update({
          where: { id: autoParteId },
          data: { cantidad: cantidadContada },
        })

        const movimiento = await tx.movimientoInventario.create({
          data: {
            autoParteId,
            empresaId: session.empresaId!,
            sucursalId: sucursalId || autoparte.sucursalId || null,
            tipo: 'AJUSTE',
            cantidad: Math.abs(diferencia),
            cantidadAnterior: autoparte.cantidad,
            cantidadNueva: cantidadContada,
            motivo: motivoFinal,
            referencia,
            tipoReferencia: 'AJUSTE',
            usuario,
          },
        })

        ajustes.push({
          autoParteId,
          codigo: autoparte.codigo,
          nombre: autoparte.nombre,
          cantidadAnterior: autoparte.cantidad,
          cantidadNueva: cantidadContada,
          diferencia,
          movimientoId: movimiento.id,
        })
      }

      return ajustes
    })

    return NextResponse.json({
      mensaje: `Conteo aplicado: ${resultados.length} ajuste(s) realizados`,
      referencia,
      ajustes: resultados,
    }, { status: 201 })
  } catch (error: any) {
    console.error('Error al aplicar conteo físico:', error)
    return NextResponse.json({ error: error.message || 'Error al aplicar conteo' }, { status: 500 })
  }
}
