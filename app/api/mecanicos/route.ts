import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const activo = searchParams.get('activo')
    const search = searchParams.get('search')

    const where: any = { empresaId: session.empresaId! }
    if (activo !== null) where.activo = activo === 'true'
    if (search) {
      where.OR = [
        { nombre: { contains: search, mode: 'insensitive' } },
        { apellido: { contains: search, mode: 'insensitive' } },
        { especialidad: { contains: search, mode: 'insensitive' } },
      ]
    }

    const mecanicos = await prisma.mecanico.findMany({
      where,
      include: {
        _count: { select: { ordenes: true } },
      },
      orderBy: { nombre: 'asc' },
    })

    return NextResponse.json(mecanicos)
  } catch (error) {
    console.error('Error al obtener mecánicos:', error)
    return NextResponse.json({ error: 'Error al obtener mecánicos' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await request.json()
    const { nombre, apellido, numeroDocumento, telefono, email, especialidad, fechaIngreso, salario } = body

    if (!nombre || !apellido) {
      return NextResponse.json({ error: 'Nombre y apellido son requeridos' }, { status: 400 })
    }

    const mecanico = await prisma.mecanico.create({
      data: {
        nombre,
        apellido,
        numeroDocumento: numeroDocumento || null,
        telefono: telefono || null,
        email: email?.toLowerCase() || null,
        especialidad: especialidad || null,
        fechaIngreso: fechaIngreso ? new Date(fechaIngreso) : null,
        salario: salario ? parseFloat(salario) : null,
        activo: true,
        empresaId: session.empresaId!,
      },
    })

    return NextResponse.json(mecanico, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'El documento o email ya está registrado' }, { status: 409 })
    }
    console.error('Error al crear mecánico:', error)
    return NextResponse.json({ error: 'Error al crear mecánico' }, { status: 500 })
  }
}
