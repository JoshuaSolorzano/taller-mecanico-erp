import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'
import { getPaginationParams, buildPaginatedResponse, debeFiltrarsePorSucursal } from '@/lib/pagination'
import { registrarAuditoria } from '@/lib/auditoria'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const estado = searchParams.get('estado')
    const mecanicoId = searchParams.get('mecanicoId')
    const sucursalIdParam = searchParams.get('sucursalId')
    const search = searchParams.get('search') || ''
    const todos = searchParams.get('todos') === 'true'
    const fechaDesde = searchParams.get('fechaDesde')
    const fechaHasta = searchParams.get('fechaHasta')
    const { page, limit, skip } = getPaginationParams(searchParams)

    const where: Record<string, unknown> = { empresaId: session.empresaId! }

    if (estado) where.estado = estado
    if (mecanicoId) where.mecanicoId = mecanicoId

    const sucursalFiltro = sucursalIdParam || (debeFiltrarsePorSucursal(session.rol) ? session.sucursalId : null)
    if (sucursalFiltro) where.sucursalId = sucursalFiltro

    if (fechaDesde || fechaHasta) {
      const fechaFilter: Record<string, Date> = {}
      if (fechaDesde) fechaFilter.gte = new Date(fechaDesde)
      if (fechaHasta) fechaFilter.lte = new Date(fechaHasta)
      where.fecha = fechaFilter
    }

    if (search) {
      where.OR = [
        { cliente: { nombre: { contains: search, mode: 'insensitive' } } },
        { cliente: { apellido: { contains: search, mode: 'insensitive' } } },
        { vehiculo: { placa: { contains: search, mode: 'insensitive' } } },
        { asunto: { contains: search, mode: 'insensitive' } },
      ]
    }

    const include = {
      cliente: { select: { id: true, nombre: true, apellido: true, telefono: true } },
      vehiculo: { select: { id: true, marca: true, modelo: true, placa: true, tipoVehiculo: true } },
      mecanico: { select: { id: true, nombre: true, apellido: true } },
      sucursal: { select: { id: true, nombre: true } },
    }

    if (todos) {
      const citas = await prisma.cita.findMany({
        where,
        orderBy: { fecha: 'asc' },
        include,
      })
      return NextResponse.json(citas)
    }

    const [citas, total] = await Promise.all([
      prisma.cita.findMany({ where, orderBy: { fecha: 'asc' }, take: limit, skip, include }),
      prisma.cita.count({ where }),
    ])

    return NextResponse.json(buildPaginatedResponse(citas, total, { page, limit, skip }))
  } catch (error) {
    console.error('Error al obtener citas:', error)
    return NextResponse.json({ error: 'Error al obtener las citas' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await request.json()
    const { fecha, hora, duracion, clienteId, vehiculoId, mecanicoId, sucursalId, asunto, descripcion, observaciones } = body

    if (!clienteId || !vehiculoId || !fecha || !hora) {
      return NextResponse.json({ error: 'Cliente, vehículo, fecha y hora son requeridos' }, { status: 400 })
    }

    // Generar número de cita
    const count = await prisma.cita.count({ where: { empresaId: session.empresaId! } })
    const numeroCita = `CIT-${String(count + 1).padStart(4, '0')}`

    const fechaHora = new Date(`${fecha}T${hora}:00`)

    const cita = await prisma.cita.create({
      data: {
        numeroCita,
        fecha: fechaHora,
        duracion: duracion || 60,
        asunto: asunto || null,
        descripcion: descripcion || null,
        observaciones: observaciones || null,
        estado: 'PROGRAMADA',
        clienteId,
        vehiculoId,
        mecanicoId: mecanicoId || null,
        sucursalId: sucursalId || session.sucursalId || null,
        empresaId: session.empresaId!,
      },
      include: {
        cliente: { select: { id: true, nombre: true, apellido: true, telefono: true } },
        vehiculo: { select: { id: true, marca: true, modelo: true, placa: true, tipoVehiculo: true } },
        mecanico: { select: { id: true, nombre: true, apellido: true } },
        sucursal: { select: { id: true, nombre: true } },
      },
    })

    await registrarAuditoria({
      empresaId: session.empresaId!,
      usuarioId: session.usuarioId,
      usuarioNombre: `${session.nombre} ${session.apellido}`,
      accion: 'CREATE',
      entidad: 'Cita',
      entidadId: cita.id,
      descripcion: `Cita ${numeroCita} creada`,
      datosDespues: cita,
    })

    return NextResponse.json(cita, { status: 201 })
  } catch (error: unknown) {
    console.error('Error al crear cita:', error)
    if ((error as { code?: string }).code === 'P2002') {
      return NextResponse.json({ error: 'Ya existe una cita con ese número' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Error al crear la cita' }, { status: 500 })
  }
}
