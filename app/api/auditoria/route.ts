import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session || !session.empresaId) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    if (!['SUPER_ADMIN', 'ADMINISTRADOR', 'GERENTE'].includes(session.rol)) {
      return NextResponse.json({ error: 'Sin permisos para ver auditoría' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const entidad = searchParams.get('entidad')
    const accion = searchParams.get('accion')
    const usuarioId = searchParams.get('usuarioId')
    const desde = searchParams.get('desde')
    const hasta = searchParams.get('hasta')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')

    const where: any = {}

    // SUPER_ADMIN puede ver logs de cualquier empresa; otros solo los suyos
    if (session.rol !== 'SUPER_ADMIN') {
      where.empresaId = session.empresaId
    }

    if (entidad) where.entidad = entidad
    if (accion) where.accion = accion
    if (usuarioId) where.usuarioId = usuarioId
    if (desde || hasta) {
      where.createdAt = {}
      if (desde) where.createdAt.gte = new Date(desde)
      if (hasta) {
        const hastaDate = new Date(hasta)
        hastaDate.setHours(23, 59, 59, 999)
        where.createdAt.lte = hastaDate
      }
    }

    const [logs, total] = await Promise.all([
      prisma.auditoriaLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.auditoriaLog.count({ where }),
    ])

    return NextResponse.json({
      logs,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    })
  } catch (error) {
    console.error('Error al obtener auditoría:', error)
    return NextResponse.json({ error: 'Error al obtener logs de auditoría' }, { status: 500 })
  }
}
