import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const activo = searchParams.get('activo')
    const categoria = searchParams.get('categoria')
    const search = searchParams.get('search')

    const where: any = {
      empresaId: session.empresaId,
    }

    if (activo !== null) {
      where.activo = activo === 'true'
    }

    if (categoria) {
      where.categoria = categoria
    }

    if (search) {
      where.OR = [
        { nombre: { contains: search, mode: 'insensitive' } },
        { codigo: { contains: search, mode: 'insensitive' } },
        { descripcion: { contains: search, mode: 'insensitive' } },
      ]
    }

    const servicios = await prisma.servicio.findMany({
      where,
      orderBy: { nombre: 'asc' },
    })

    return NextResponse.json(servicios)
  } catch (error) {
    console.error('Error al obtener servicios:', error)
    return NextResponse.json({ error: 'Error al obtener servicios' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session || !session.empresaId) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await request.json()
    const { codigo, nombre, descripcion, categoria, precio, duracionEstimada, activo } = body

    if (!codigo || !nombre || !categoria || precio === undefined) {
      return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 })
    }

    const servicio = await prisma.servicio.create({
      data: {
        codigo,
        nombre,
        descripcion,
        categoria,
        precio: parseFloat(precio),
        duracionEstimada: duracionEstimada ? parseInt(duracionEstimada) : null,
        activo: activo !== false,
        empresaId: session.empresaId!,
      },
    })

    return NextResponse.json(servicio, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Ya existe un servicio con ese código' }, { status: 409 })
    }
    console.error('Error al crear servicio:', error)
    return NextResponse.json({ error: 'Error al crear servicio' }, { status: 500 })
  }
}
