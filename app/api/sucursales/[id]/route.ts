import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const where: any = { id }
    if (session.rol !== 'SUPER_ADMIN' && session.empresaId) where.empresaId = session.empresaId

    const sucursal = await prisma.sucursal.findFirst({
      where,
      include: {
        _count: {
          select: {
            autopartes: true,
            ordenes: true,
            ventas: true,
            ordenesCompra: true,
            movimientos: true,
          },
        },
      },
    })

    if (!sucursal) {
      return NextResponse.json(
        { error: 'Sucursal no encontrada' },
        { status: 404 }
      )
    }

    return NextResponse.json(sucursal)
  } catch (error) {
    console.error('Error al obtener sucursal:', error)
    return NextResponse.json(
      { error: 'Error al obtener la sucursal' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await request.json()
    const {
      codigo,
      nombre,
      direccion,
      ciudad,
      pais,
      telefono,
      email,
      esPrincipal,
      activo,
    } = body

    const where: any = { id }
    if (session.rol !== 'SUPER_ADMIN' && session.empresaId) where.empresaId = session.empresaId

    const existe = await prisma.sucursal.findFirst({ where })
    if (!existe) return NextResponse.json({ error: 'Sucursal no encontrada' }, { status: 404 })

    const sucursal = await prisma.sucursal.update({
      where,
      data: {
        codigo,
        nombre,
        direccion,
        ciudad,
        pais,
        telefono,
        email,
        esPrincipal,
        activo,
      },
    })

    return NextResponse.json(sucursal)
  } catch (error: any) {
    console.error('Error al actualizar sucursal:', error)

    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Ya existe una sucursal con este código' },
        { status: 409 }
      )
    }

    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Sucursal no encontrada' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: 'Error al actualizar la sucursal' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const where: any = { id }
    if (session.rol !== 'SUPER_ADMIN' && session.empresaId) where.empresaId = session.empresaId

    const existe = await prisma.sucursal.findFirst({ where })
    if (!existe) return NextResponse.json({ error: 'Sucursal no encontrada' }, { status: 404 })

    const sucursal = await prisma.sucursal.update({
      where,
      data: { activo: false },
    })

    return NextResponse.json(sucursal)
  } catch (error: any) {
    console.error('Error al eliminar sucursal:', error)

    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Sucursal no encontrada' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: 'Error al eliminar la sucursal' },
      { status: 500 }
    )
  }
}
