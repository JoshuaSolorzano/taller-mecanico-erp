import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

// PATCH - Marcar una notificación como leída
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { id } = await params

    const notificacion = await prisma.notificacion.findUnique({ where: { id } })
    if (!notificacion || notificacion.usuarioId !== session.usuarioId) {
      return NextResponse.json({ error: 'No encontrada' }, { status: 404 })
    }

    const updated = await prisma.notificacion.update({
      where: { id },
      data: { leida: true },
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Error al marcar notificación:', error)
    return NextResponse.json({ error: 'Error al actualizar notificación' }, { status: 500 })
  }
}

// DELETE - Eliminar una notificación
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { id } = await params

    const notificacion = await prisma.notificacion.findUnique({ where: { id } })
    if (!notificacion || notificacion.usuarioId !== session.usuarioId) {
      return NextResponse.json({ error: 'No encontrada' }, { status: 404 })
    }

    await prisma.notificacion.delete({ where: { id } })
    return NextResponse.json({ message: 'Notificación eliminada' })
  } catch (error) {
    console.error('Error al eliminar notificación:', error)
    return NextResponse.json({ error: 'Error al eliminar notificación' }, { status: 500 })
  }
}
