import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { id } = await params

    // Verificar que el registro pertenece a un vehículo de la empresa
    const entrada = await prisma.historialMantenimiento.findFirst({
      where: { id },
      include: { vehiculo: { select: { empresaId: true } } },
    })
    if (!entrada || entrada.vehiculo.empresaId !== session.empresaId) {
      return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
    }

    await prisma.historialMantenimiento.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Error al eliminar historial:', error)
    return NextResponse.json({ error: 'Error al eliminar' }, { status: 500 })
  }
}
