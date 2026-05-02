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

    const ordenCompra = await prisma.ordenCompra.findFirst({
      where,
      include: {
        proveedor: true,
        items: {
          include: {
            autoParte: true,
          },
        },
      },
    })

    if (!ordenCompra) {
      return NextResponse.json(
        { error: 'Orden de compra no encontrada' },
        { status: 404 }
      )
    }

    return NextResponse.json(ordenCompra)
  } catch (error) {
    console.error('Error al obtener orden de compra:', error)
    return NextResponse.json(
      { error: 'Error al obtener orden de compra' },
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
      estado,
      fechaRecibida,
      estadoPago,
      fechaPago,
      observaciones,
    } = body

    const where: any = { id }
    if (session.empresaId) where.empresaId = session.empresaId

    const existe = await prisma.ordenCompra.findFirst({ where })
    if (!existe) return NextResponse.json({ error: 'Orden de compra no encontrada' }, { status: 404 })

    const ordenCompra = await prisma.ordenCompra.update({
      where,
      data: {
        estado,
        fechaRecibida: fechaRecibida ? new Date(fechaRecibida) : undefined,
        estadoPago,
        fechaPago: fechaPago ? new Date(fechaPago) : undefined,
        observaciones,
      },
      include: {
        proveedor: true,
        items: {
          include: {
            autoParte: true,
          },
        },
      },
    })

    return NextResponse.json(ordenCompra)
  } catch (error: any) {
    console.error('Error al actualizar orden de compra:', error)

    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Orden de compra no encontrada' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: 'Error al actualizar orden de compra' },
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

    const existe = await prisma.ordenCompra.findFirst({ where })
    if (!existe) return NextResponse.json({ error: 'Orden de compra no encontrada' }, { status: 404 })

    const ordenCompra = await prisma.ordenCompra.update({
      where,
      data: { estado: 'CANCELADA' },
    })

    return NextResponse.json(ordenCompra)
  } catch (error: any) {
    console.error('Error al cancelar orden de compra:', error)

    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Orden de compra no encontrada' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: 'Error al cancelar orden de compra' },
      { status: 500 }
    )
  }
}
