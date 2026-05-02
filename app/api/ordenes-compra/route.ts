import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const sucursalId = searchParams.get('sucursalId')

    const where: any = {}
    if (session.empresaId) where.empresaId = session.empresaId
    if (sucursalId) where.sucursalId = sucursalId

    const ordenesCompra = await prisma.ordenCompra.findMany({
      where,
      include: {
        proveedor: {
          select: { id: true, codigo: true, nombre: true, telefono: true, email: true },
        },
        items: {
          include: {
            autoParte: { select: { id: true, codigo: true, nombre: true, estadoParte: true } },
          },
        },
        _count: { select: { items: true } },
      },
      orderBy: { fecha: 'desc' },
    })

    return NextResponse.json(ordenesCompra)
  } catch (error) {
    console.error('Error al obtener órdenes de compra:', error)
    return NextResponse.json({ error: 'Error al obtener órdenes de compra' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session || !session.empresaId) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const {
      numeroOrden, proveedorId, fechaEsperada, items,
      descuento = 0, impuesto = 0, costoEnvio = 0,
      metodoPago = 'TRANSFERENCIA', observaciones, responsable, sucursalId,
    } = body

    if (!proveedorId || !items || items.length === 0) {
      return NextResponse.json({ error: 'Proveedor e items son requeridos' }, { status: 400 })
    }

    const subtotal = items.reduce((acc: number, item: any) => {
      return acc + (item.cantidad * item.precioUnitario - (item.descuento || 0))
    }, 0)

    const total = subtotal - descuento + impuesto + costoEnvio
    const numeroFinal = numeroOrden || `OC-${Date.now()}`

    const ordenCompra = await prisma.ordenCompra.create({
      data: {
        numeroOrden: numeroFinal,
        proveedorId,
        sucursalId: sucursalId || session.sucursalId || null,
        empresaId: session.empresaId,
        fechaEsperada: fechaEsperada ? new Date(fechaEsperada) : null,
        subtotal,
        descuento,
        impuesto,
        costoEnvio,
        total,
        metodoPago,
        observaciones: observaciones || null,
        responsable: responsable || `${session.nombre} ${session.apellido}`,
        items: {
          create: items.map((item: any) => ({
            autoParteId: item.autoParteId,
            cantidad: item.cantidad,
            precioUnitario: item.precioUnitario,
            descuento: item.descuento || 0,
            subtotal: item.cantidad * item.precioUnitario - (item.descuento || 0),
          })),
        },
      },
      include: {
        proveedor: true,
        items: { include: { autoParte: true } },
      },
    })

    return NextResponse.json(ordenCompra, { status: 201 })
  } catch (error: any) {
    console.error('Error al crear orden de compra:', error)
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Ya existe una orden de compra con ese número' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Error al crear orden de compra' }, { status: 500 })
  }
}
