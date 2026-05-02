import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'
import { ROLES_ADMIN } from '@/lib/checkRole'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    const { id } = await params

    const mecanico = await prisma.mecanico.findFirst({
      where: { id, empresaId: session.empresaId! },
      include: {
        ordenes: {
          orderBy: { fechaIngreso: 'desc' },
          take: 20,
          include: {
            cliente: { select: { nombre: true, apellido: true } },
            vehiculo: { select: { marca: true, modelo: true, placa: true } },
          },
        },
        _count: { select: { ordenes: true } },
      },
    })

    if (!mecanico) return NextResponse.json({ error: 'Mecánico no encontrado' }, { status: 404 })
    return NextResponse.json(mecanico)
  } catch (error) {
    console.error('Error al obtener mecánico:', error)
    return NextResponse.json({ error: 'Error al obtener mecánico' }, { status: 500 })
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

    const existing = await prisma.mecanico.findFirst({ where: { id, empresaId: session.empresaId! } })
    if (!existing) return NextResponse.json({ error: 'Mecánico no encontrado' }, { status: 404 })

    const body = await request.json()
    const { nombre, apellido, numeroDocumento, telefono, email, especialidad, fechaIngreso, salario, activo } = body

    const mecanico = await prisma.mecanico.update({
      where: { id },
      data: {
        nombre: nombre ?? existing.nombre,
        apellido: apellido ?? existing.apellido,
        numeroDocumento: numeroDocumento !== undefined ? (numeroDocumento || null) : existing.numeroDocumento,
        telefono: telefono !== undefined ? (telefono || null) : existing.telefono,
        email: email !== undefined ? (email?.toLowerCase() || null) : existing.email,
        especialidad: especialidad !== undefined ? (especialidad || null) : existing.especialidad,
        fechaIngreso: fechaIngreso !== undefined ? (fechaIngreso ? new Date(fechaIngreso) : null) : existing.fechaIngreso,
        salario: salario !== undefined ? (salario ? parseFloat(salario) : null) : existing.salario,
        activo: activo !== undefined ? activo : existing.activo,
      },
    })

    return NextResponse.json(mecanico)
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'El documento o email ya está en uso' }, { status: 409 })
    }
    console.error('Error al actualizar mecánico:', error)
    return NextResponse.json({ error: 'Error al actualizar mecánico' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    if (!ROLES_ADMIN.includes(session.rol)) {
      return NextResponse.json({ error: 'No tienes permisos para desactivar mecánicos' }, { status: 403 })
    }
    const { id } = await params

    const existing = await prisma.mecanico.findFirst({ where: { id, empresaId: session.empresaId! } })
    if (!existing) return NextResponse.json({ error: 'Mecánico no encontrado' }, { status: 404 })

    // Soft delete
    await prisma.mecanico.update({ where: { id }, data: { activo: false } })
    return NextResponse.json({ mensaje: 'Mecánico desactivado correctamente' })
  } catch (error) {
    console.error('Error al eliminar mecánico:', error)
    return NextResponse.json({ error: 'Error al eliminar mecánico' }, { status: 500 })
  }
}
