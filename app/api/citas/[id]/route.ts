import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'
import { registrarAuditoria } from '@/lib/auditoria'

const include = {
  cliente: { select: { id: true, nombre: true, apellido: true, telefono: true } },
  vehiculo: { select: { id: true, marca: true, modelo: true, placa: true, tipoVehiculo: true } },
  mecanico: { select: { id: true, nombre: true, apellido: true } },
  sucursal: { select: { id: true, nombre: true } },
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const cita = await prisma.cita.findFirst({ where: { id, empresaId: session.empresaId! }, include })
    if (!cita) return NextResponse.json({ error: 'Cita no encontrada' }, { status: 404 })

    return NextResponse.json(cita)
  } catch (error) {
    console.error('Error al obtener cita:', error)
    return NextResponse.json({ error: 'Error al obtener la cita' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const citaActual = await prisma.cita.findFirst({ where: { id, empresaId: session.empresaId! } })
    if (!citaActual) return NextResponse.json({ error: 'Cita no encontrada' }, { status: 404 })

    const body = await request.json()
    const { estado, fecha, hora, duracion, mecanicoId, asunto, descripcion, observaciones } = body

    const data: Record<string, unknown> = {}
    if (estado !== undefined) data.estado = estado
    if (duracion !== undefined) data.duracion = duracion
    if (asunto !== undefined) data.asunto = asunto
    if (descripcion !== undefined) data.descripcion = descripcion
    if (observaciones !== undefined) data.observaciones = observaciones
    if (mecanicoId !== undefined) data.mecanicoId = mecanicoId || null
    if (fecha && hora) data.fecha = new Date(`${fecha}T${hora}:00`)
    else if (fecha) {
      const horaActual = citaActual.fecha.toTimeString().slice(0, 5)
      data.fecha = new Date(`${fecha}T${horaActual}:00`)
    }

    const cita = await prisma.cita.update({ where: { id }, data, include })

    await registrarAuditoria({
      empresaId: session.empresaId!,
      usuarioId: session.usuarioId,
      usuarioNombre: `${session.nombre} ${session.apellido}`,
      accion: 'UPDATE',
      entidad: 'Cita',
      entidadId: id,
      descripcion: `Cita ${citaActual.numeroCita} actualizada`,
      datosAntes: citaActual,
      datosDespues: cita,
    })

    return NextResponse.json(cita)
  } catch (error) {
    console.error('Error al actualizar cita:', error)
    return NextResponse.json({ error: 'Error al actualizar la cita' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const cita = await prisma.cita.findFirst({ where: { id, empresaId: session.empresaId! } })
    if (!cita) return NextResponse.json({ error: 'Cita no encontrada' }, { status: 404 })

    await prisma.cita.delete({ where: { id } })

    await registrarAuditoria({
      empresaId: session.empresaId!,
      usuarioId: session.usuarioId,
      usuarioNombre: `${session.nombre} ${session.apellido}`,
      accion: 'DELETE',
      entidad: 'Cita',
      entidadId: id,
      descripcion: `Cita ${cita.numeroCita} eliminada`,
      datosAntes: cita,
    })

    return NextResponse.json({ message: 'Cita eliminada correctamente' })
  } catch (error) {
    console.error('Error al eliminar cita:', error)
    return NextResponse.json({ error: 'Error al eliminar la cita' }, { status: 500 })
  }
}
