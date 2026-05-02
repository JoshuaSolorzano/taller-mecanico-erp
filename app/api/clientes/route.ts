import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'
import { getPaginationParams, buildPaginatedResponse } from '@/lib/pagination'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || searchParams.get('q')
    const todos = searchParams.get('todos') === 'true'
    const { page, limit, skip } = getPaginationParams(searchParams)

    const where: any = {}
    if (session.empresaId) where.empresaId = session.empresaId

    if (search) {
      where.OR = [
        { nombre: { contains: search, mode: 'insensitive' } },
        { apellido: { contains: search, mode: 'insensitive' } },
        { numeroDocumento: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { telefono: { contains: search, mode: 'insensitive' } },
      ]
    }

    if (todos) {
      const clientes = await prisma.cliente.findMany({
        where,
        orderBy: { nombre: 'asc' },
        select: { id: true, nombre: true, apellido: true, telefono: true, numeroDocumento: true },
      })
      return NextResponse.json(clientes)
    }

    const [clientes, total] = await Promise.all([
      prisma.cliente.findMany({ where, orderBy: { createdAt: 'desc' }, take: limit, skip, include: { _count: { select: { ordenes: true } } } }),
      prisma.cliente.count({ where }),
    ])

    return NextResponse.json(buildPaginatedResponse(clientes, total, { page, limit, skip }))
  } catch (error) {
    return NextResponse.json({ error: 'Error al obtener los clientes' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session || !session.empresaId) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    const body = await request.json()
    const { nombre, apellido, tipoDocumento, numeroDocumento, telefono, telefonoAlt, email, direccion, ciudad, notas, esEmpresa } = body
    if (!nombre) return NextResponse.json({ error: 'El nombre es requerido' }, { status: 400 })
    const cliente = await prisma.cliente.create({
      data: { nombre, apellido: apellido || null, tipoDocumento: tipoDocumento || null, numeroDocumento: numeroDocumento || null, telefono: telefono || null, telefonoAlt: telefonoAlt || null, email: email?.toLowerCase() || null, direccion: direccion || null, ciudad: ciudad || null, notas: notas || null, esEmpresa: esEmpresa || false, empresaId: session.empresaId },
    })
    return NextResponse.json(cliente, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') return NextResponse.json({ error: 'Ya existe un cliente con ese documento o email' }, { status: 409 })
    return NextResponse.json({ error: 'Error al crear el cliente' }, { status: 500 })
  }
}
