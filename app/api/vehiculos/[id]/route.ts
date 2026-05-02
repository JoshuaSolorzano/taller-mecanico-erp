import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    const { id } = await params

    const vehiculo = await prisma.vehiculo.findFirst({
      where: { id, empresaId: session.empresaId! },
      include: {
        cliente: { select: { id: true, nombre: true, apellido: true, telefono: true } },
        ordenes: {
          orderBy: { fechaIngreso: 'desc' },
          take: 10,
          select: { id: true, numeroOrden: true, estado: true, fechaIngreso: true, total: true, motivoIngreso: true },
        },
        _count: { select: { ordenes: true } },
      },
    })

    if (!vehiculo) return NextResponse.json({ error: 'Vehículo no encontrado' }, { status: 404 })
    return NextResponse.json(vehiculo)
  } catch (error) {
    console.error('Error al obtener vehículo:', error)
    return NextResponse.json({ error: 'Error al obtener vehículo' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    const { id } = await params

    const existing = await prisma.vehiculo.findFirst({ where: { id, empresaId: session.empresaId! } })
    if (!existing) return NextResponse.json({ error: 'Vehículo no encontrado' }, { status: 404 })

    const body = await request.json()
    const {
      marca, modelo, anio, placa, vin, color, tipoVehiculo,
      numeroMotor, kilometraje, combustible, transmision, observaciones, clienteId, activo,
    } = body

    const vehiculo = await prisma.vehiculo.update({
      where: { id, empresaId: session.empresaId! },
      data: {
        marca: marca ?? existing.marca,
        modelo: modelo ?? existing.modelo,
        anio: anio !== undefined ? parseInt(anio) : existing.anio,
        placa: placa ?? existing.placa,
        vin: vin !== undefined ? (vin || null) : existing.vin,
        color: color !== undefined ? (color || null) : existing.color,
        tipoVehiculo: tipoVehiculo ?? existing.tipoVehiculo,
        numeroMotor: numeroMotor !== undefined ? (numeroMotor || null) : existing.numeroMotor,
        kilometraje: kilometraje !== undefined ? (kilometraje ? parseInt(kilometraje) : null) : existing.kilometraje,
        combustible: combustible !== undefined ? (combustible || null) : existing.combustible,
        transmision: transmision !== undefined ? (transmision || null) : existing.transmision,
        observaciones: observaciones !== undefined ? (observaciones || null) : existing.observaciones,
        clienteId: clienteId ?? existing.clienteId,
        activo: activo !== undefined ? activo : existing.activo,
      },
      include: {
        cliente: { select: { id: true, nombre: true, apellido: true } },
      },
    })

    return NextResponse.json(vehiculo)
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'La placa o VIN ya está registrado' }, { status: 409 })
    }
    console.error('Error al actualizar vehículo:', error)
    return NextResponse.json({ error: 'Error al actualizar vehículo' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    const { id } = await params

    const existing = await prisma.vehiculo.findFirst({ where: { id, empresaId: session.empresaId! } })
    if (!existing) return NextResponse.json({ error: 'Vehículo no encontrado' }, { status: 404 })

    await prisma.vehiculo.update({ where: { id, empresaId: session.empresaId! }, data: { activo: false } })
    return NextResponse.json({ mensaje: 'Vehículo desactivado correctamente' })
  } catch (error) {
    console.error('Error al eliminar vehículo:', error)
    return NextResponse.json({ error: 'Error al eliminar vehículo' }, { status: 500 })
  }
}
