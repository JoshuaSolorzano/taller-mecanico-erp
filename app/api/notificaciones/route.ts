import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

// GET - Obtener notificaciones del usuario actual
export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const soloNoLeidas = searchParams.get('noLeidas') === 'true'
    const limit = parseInt(searchParams.get('limit') || '20')

    const where: any = { usuarioId: session.usuarioId }
    if (soloNoLeidas) where.leida = false

    const [notificaciones, totalNoLeidas] = await Promise.all([
      prisma.notificacion.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: Math.min(limit, 50),
      }),
      prisma.notificacion.count({
        where: { usuarioId: session.usuarioId, leida: false },
      }),
    ])

    return NextResponse.json({ notificaciones, totalNoLeidas })
  } catch (error) {
    console.error('Error al obtener notificaciones:', error)
    return NextResponse.json({ error: 'Error al obtener notificaciones' }, { status: 500 })
  }
}

// POST - Crear notificación manual (solo ADMINISTRADOR+)
export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    if (!['SUPER_ADMIN', 'ADMINISTRADOR', 'GERENTE'].includes(session.rol)) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
    }

    const { usuarioId, tipo, titulo, mensaje, url, entidad, entidadId } = await request.json()

    if (!usuarioId || !tipo || !titulo || !mensaje) {
      return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 })
    }

    const notificacion = await prisma.notificacion.create({
      data: {
        empresaId: session.empresaId!,
        usuarioId,
        tipo,
        titulo,
        mensaje,
        url: url || null,
        entidad: entidad || null,
        entidadId: entidadId || null,
      },
    })

    return NextResponse.json(notificacion, { status: 201 })
  } catch (error) {
    console.error('Error al crear notificación:', error)
    return NextResponse.json({ error: 'Error al crear notificación' }, { status: 500 })
  }
}

// PATCH - Marcar todas como leídas
export async function PATCH(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    await prisma.notificacion.updateMany({
      where: { usuarioId: session.usuarioId, leida: false },
      data: { leida: true },
    })

    return NextResponse.json({ message: 'Notificaciones marcadas como leídas' })
  } catch (error) {
    console.error('Error al marcar notificaciones:', error)
    return NextResponse.json({ error: 'Error al actualizar notificaciones' }, { status: 500 })
  }
}
