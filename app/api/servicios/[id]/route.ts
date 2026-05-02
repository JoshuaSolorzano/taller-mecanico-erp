import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { id } = await params
    const servicio = await prisma.servicio.findFirst({
      where: { id, empresaId: session.empresaId! },
    })

    if (!servicio) return NextResponse.json({ error: 'Servicio no encontrado' }, { status: 404 })
    return NextResponse.json(servicio)
  } catch (error) {
    console.error('Error al obtener servicio:', error)
    return NextResponse.json({ error: 'Error al obtener servicio' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { id } = await params
    const existing = await prisma.servicio.findFirst({
      where: { id, empresaId: session.empresaId! },
    })
    if (!existing) return NextResponse.json({ error: 'Servicio no encontrado' }, { status: 404 })

    const body = await request.json()
    const { codigo, nombre, descripcion, categoria, precio, duracionEstimada, activo } = body

    const servicio = await prisma.servicio.update({
      where: { id, empresaId: session.empresaId! },
      data: {
        codigo: codigo ?? existing.codigo,
        nombre: nombre ?? existing.nombre,
        descripcion: descripcion !== undefined ? descripcion || null : existing.descripcion,
        categoria: categoria ?? existing.categoria,
        precio: precio !== undefined ? parseFloat(precio) : existing.precio,
        duracionEstimada: duracionEstimada !== undefined
          ? (duracionEstimada ? parseInt(duracionEstimada) : null)
          : existing.duracionEstimada,
        activo: activo !== undefined ? activo : existing.activo,
      },
    })

    return NextResponse.json(servicio)
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'El código ya está en uso' }, { status: 409 })
    }
    console.error('Error al actualizar servicio:', error)
    return NextResponse.json({ error: 'Error al actualizar servicio' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { id } = await params
    const existing = await prisma.servicio.findFirst({
      where: { id, empresaId: session.empresaId! },
    })
    if (!existing) return NextResponse.json({ error: 'Servicio no encontrado' }, { status: 404 })

    const servicio = await prisma.servicio.update({
      where: { id, empresaId: session.empresaId! },
      data: { activo: false },
    })

    return NextResponse.json(servicio)
  } catch (error) {
    console.error('Error al desactivar servicio:', error)
    return NextResponse.json({ error: 'Error al desactivar servicio' }, { status: 500 })
  }
}
