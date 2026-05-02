import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const clienteId = searchParams.get('clienteId')

    const where: any = {}
    if (session.empresaId) where.empresaId = session.empresaId
    if (clienteId) where.clienteId = clienteId

    const vehiculos = await prisma.vehiculo.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        cliente: {
          select: { id: true, nombre: true, apellido: true, telefono: true },
        },
      },
    })
    return NextResponse.json(vehiculos)
  } catch (error) {
    return NextResponse.json({ error: 'Error al obtener los vehículos' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session || !session.empresaId) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const { marca, modelo, anio, color, placa, vin, numeroMotor, kilometraje, combustible, transmision, observaciones, clienteId, tipoVehiculo } = body

    if (!marca || !modelo || !anio || !placa || !clienteId) {
      return NextResponse.json({ error: 'Marca, modelo, año, placa y cliente son requeridos' }, { status: 400 })
    }

    const vehiculo = await prisma.vehiculo.create({
      data: {
        tipoVehiculo: tipoVehiculo || 'AUTO',
        marca,
        modelo,
        anio: parseInt(anio),
        color: color || null,
        placa,
        vin: vin || null,
        numeroMotor: numeroMotor || null,
        kilometraje: kilometraje ? parseInt(kilometraje) : null,
        combustible: combustible || null,
        transmision: transmision || null,
        observaciones: observaciones || null,
        clienteId,
        empresaId: session.empresaId,
      },
      include: { cliente: true },
    })

    return NextResponse.json(vehiculo, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Ya existe un vehículo con esa placa o VIN' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Error al crear el vehículo' }, { status: 500 })
  }
}
