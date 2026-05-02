import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const vehiculoId = searchParams.get('vehiculoId')

    if (!vehiculoId) {
      return NextResponse.json({ error: 'vehiculoId requerido' }, { status: 400 })
    }

    // Verificar que el vehículo pertenece a la empresa
    const vehiculo = await prisma.vehiculo.findFirst({
      where: { id: vehiculoId, empresaId: session.empresaId! },
    })
    if (!vehiculo) return NextResponse.json({ error: 'Vehículo no encontrado' }, { status: 404 })

    const historial = await prisma.historialMantenimiento.findMany({
      where: { vehiculoId },
      orderBy: { fecha: 'desc' },
    })

    return NextResponse.json(historial)
  } catch (error) {
    console.error('Error al obtener historial:', error)
    return NextResponse.json({ error: 'Error al obtener historial' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await request.json()
    const { vehiculoId, tipoMantenimiento, descripcion, kilometraje, costo, proximoMantenimiento } = body

    if (!vehiculoId || !tipoMantenimiento || !descripcion) {
      return NextResponse.json({ error: 'vehiculoId, tipo y descripción son requeridos' }, { status: 400 })
    }

    // Verificar que el vehículo pertenece a la empresa
    const vehiculo = await prisma.vehiculo.findFirst({
      where: { id: vehiculoId, empresaId: session.empresaId! },
    })
    if (!vehiculo) return NextResponse.json({ error: 'Vehículo no encontrado' }, { status: 404 })

    const entrada = await prisma.historialMantenimiento.create({
      data: {
        vehiculoId,
        tipoMantenimiento,
        descripcion,
        kilometraje: kilometraje ? parseInt(kilometraje) : null,
        costo: costo ? parseFloat(costo) : null,
        proximoMantenimiento: proximoMantenimiento ? parseInt(proximoMantenimiento) : null,
      },
    })

    return NextResponse.json(entrada, { status: 201 })
  } catch (error) {
    console.error('Error al crear entrada de historial:', error)
    return NextResponse.json({ error: 'Error al guardar' }, { status: 500 })
  }
}
