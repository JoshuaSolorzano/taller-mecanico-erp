import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const estadoPago = searchParams.get('estadoPago')
    const clienteId = searchParams.get('clienteId')
    const fechaInicio = searchParams.get('fechaInicio')
    const fechaFin = searchParams.get('fechaFin')

    const where: any = { empresaId: session.empresaId! }
    if (estadoPago) where.estadoPago = estadoPago
    if (clienteId) where.clienteId = clienteId
    if (fechaInicio || fechaFin) {
      where.fecha = {}
      if (fechaInicio) where.fecha.gte = new Date(fechaInicio)
      if (fechaFin) where.fecha.lte = new Date(fechaFin + 'T23:59:59')
    }

    const facturas = await prisma.factura.findMany({
      where,
      include: {
        cliente: { select: { id: true, nombre: true, apellido: true, numeroDocumento: true } },
        orden: { select: { id: true, numeroOrden: true, motivoIngreso: true } },
      },
      orderBy: { fecha: 'desc' },
    })

    return NextResponse.json(facturas)
  } catch (error) {
    console.error('Error al obtener facturas:', error)
    return NextResponse.json({ error: 'Error al obtener facturas' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await request.json()
    const { ordenId, metodoPago, observaciones, descuento } = body

    if (!ordenId) {
      return NextResponse.json({ error: 'La orden es requerida' }, { status: 400 })
    }

    // Verificar que la orden pertenece a la empresa
    const orden = await prisma.orden.findFirst({
      where: { id: ordenId, empresaId: session.empresaId! },
      include: { cliente: true, factura: true },
    })
    if (!orden) return NextResponse.json({ error: 'Orden no encontrada' }, { status: 404 })
    if (!orden.clienteId) return NextResponse.json({ error: 'La orden no tiene cliente asignado' }, { status: 400 })
    if (orden.factura) return NextResponse.json({ error: 'Esta orden ya tiene una factura emitida' }, { status: 409 })
    if (!['COMPLETADO', 'ENTREGADO'].includes(orden.estado)) {
      return NextResponse.json({
        error: `Solo se pueden facturar órdenes completadas o entregadas. Estado actual: ${orden.estado}`,
      }, { status: 400 })
    }

    // Leer porcentaje IVA desde configuración de la empresa (default 18%)
    const config = await prisma.configuracionEmpresa.findUnique({
      where: { empresaId: session.empresaId! },
      select: { porcentajeIva: true },
    })
    const tasaIva = (config?.porcentajeIva ?? 18) / 100

    // Calcular totales desde la orden
    const subtotal = orden.subtotalRepuestos + orden.subtotalServicios
    const descuentoAplicado = descuento ? parseFloat(descuento) : 0
    const baseImponible = subtotal - descuentoAplicado
    const impuesto = Math.round(baseImponible * tasaIva * 100) / 100
    const total = Math.round((baseImponible + impuesto) * 100) / 100

    // Generar número de factura
    const count = await prisma.factura.count({ where: { empresaId: session.empresaId! } })
    const numeroFactura = `F-${String(count + 1).padStart(6, '0')}`

    const factura = await prisma.factura.create({
      data: {
        numeroFactura,
        clienteId: orden.clienteId,
        ordenId,
        empresaId: session.empresaId!,
        subtotal,
        descuento: descuentoAplicado,
        impuesto,
        total,
        metodoPago: metodoPago || 'EFECTIVO',
        estadoPago: 'PENDIENTE',
        observaciones: observaciones || null,
      },
      include: {
        cliente: { select: { id: true, nombre: true, apellido: true, numeroDocumento: true } },
        orden: { select: { id: true, numeroOrden: true, motivoIngreso: true } },
      },
    })

    return NextResponse.json(factura, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Ya existe una factura con ese número' }, { status: 409 })
    }
    console.error('Error al crear factura:', error)
    return NextResponse.json({ error: 'Error al crear factura' }, { status: 500 })
  }
}
