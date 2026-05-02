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
    if (session.empresaId) where.empresaId = session.empresaId

    const proveedor = await prisma.proveedor.findFirst({
      where,
      include: {
        autopartes: {
          where: { activo: true },
          select: {
            id: true,
            codigo: true,
            nombre: true,
            cantidad: true,
            precioCompra: true,
          },
        },
        ordenesCompra: {
          orderBy: { fecha: 'desc' },
          take: 10,
        },
        _count: {
          select: {
            autopartes: true,
            ordenesCompra: true,
          },
        },
      },
    })

    if (!proveedor) {
      return NextResponse.json(
        { error: 'Proveedor no encontrado' },
        { status: 404 }
      )
    }

    return NextResponse.json(proveedor)
  } catch (error) {
    console.error('Error al obtener proveedor:', error)
    return NextResponse.json(
      { error: 'Error al obtener proveedor' },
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
      nombreContacto,
      telefono,
      email,
      direccion,
      ciudad,
      pais,
      ruc,
      condicionesPago,
      tiempoEntrega,
      notas,
      activo,
    } = body

    const where: any = { id }
    if (session.empresaId) where.empresaId = session.empresaId

    const existe = await prisma.proveedor.findFirst({ where })
    if (!existe) return NextResponse.json({ error: 'Proveedor no encontrado' }, { status: 404 })

    const proveedor = await prisma.proveedor.update({
      where,
      data: {
        codigo,
        nombre,
        nombreContacto,
        telefono,
        email,
        direccion,
        ciudad,
        pais,
        ruc,
        condicionesPago,
        tiempoEntrega,
        notas,
        activo,
      },
    })

    return NextResponse.json(proveedor)
  } catch (error: any) {
    console.error('Error al actualizar proveedor:', error)

    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Proveedor no encontrado' },
        { status: 404 }
      )
    }

    if (error.code === 'P2002') {
      const field = error.meta?.target?.[0]
      return NextResponse.json(
        { error: `Ya existe un proveedor con este ${field}` },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: 'Error al actualizar proveedor' },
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
    if (session.empresaId) where.empresaId = session.empresaId

    const existe = await prisma.proveedor.findFirst({ where })
    if (!existe) return NextResponse.json({ error: 'Proveedor no encontrado' }, { status: 404 })

    const proveedor = await prisma.proveedor.update({
      where,
      data: { activo: false },
    })

    return NextResponse.json(proveedor)
  } catch (error: any) {
    console.error('Error al eliminar proveedor:', error)

    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Proveedor no encontrado' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: 'Error al eliminar proveedor' },
      { status: 500 }
    )
  }
}
