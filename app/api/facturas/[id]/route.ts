import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { id } = await params
    const factura = await prisma.factura.findFirst({
      where: { id, empresaId: session.empresaId! },
      include: {
        cliente: true,
        orden: {
          include: {
            repuestos: { include: { autoParte: { select: { codigo: true, nombre: true } } } },
            servicios: { include: { servicio: { select: { codigo: true, nombre: true } } } },
            mecanico: { select: { nombre: true, apellido: true } },
          },
        },
      },
    })

    if (!factura) return NextResponse.json({ error: 'Factura no encontrada' }, { status: 404 })
    return NextResponse.json(factura)
  } catch (error) {
    console.error('Error al obtener factura:', error)
    return NextResponse.json({ error: 'Error al obtener factura' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { id } = await params
    const existing = await prisma.factura.findFirst({
      where: { id, empresaId: session.empresaId! },
    })
    if (!existing) return NextResponse.json({ error: 'Factura no encontrada' }, { status: 404 })

    const body = await request.json()
    const { estadoPago, metodoPago, fechaPago, observaciones } = body

    const factura = await prisma.factura.update({
      where: { id, empresaId: session.empresaId! },
      data: {
        estadoPago: estadoPago ?? existing.estadoPago,
        metodoPago: metodoPago ?? existing.metodoPago,
        fechaPago: estadoPago === 'PAGADO' ? (fechaPago ? new Date(fechaPago) : new Date()) : existing.fechaPago,
        observaciones: observaciones !== undefined ? observaciones || null : existing.observaciones,
      },
      include: {
        cliente: { select: { id: true, nombre: true, apellido: true, numeroDocumento: true } },
        orden: { select: { id: true, numeroOrden: true } },
      },
    })

    return NextResponse.json(factura)
  } catch (error) {
    console.error('Error al actualizar factura:', error)
    return NextResponse.json({ error: 'Error al actualizar factura' }, { status: 500 })
  }
}
