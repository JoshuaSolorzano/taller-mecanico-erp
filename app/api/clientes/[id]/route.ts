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

    const cliente = await prisma.cliente.findFirst({
      where: { id, empresaId: session.empresaId! },
      include: {
        vehiculos: { where: { activo: true } },
        _count: {
          select: { ordenes: true, ventas: true },
        },
      },
    })

    if (!cliente) return NextResponse.json({ error: 'Cliente no encontrado' }, { status: 404 })

    return NextResponse.json(cliente)
  } catch (error) {
    console.error('Error al obtener cliente:', error)
    return NextResponse.json({ error: 'Error al obtener cliente' }, { status: 500 })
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

    const existing = await prisma.cliente.findFirst({
      where: { id, empresaId: session.empresaId! },
    })
    if (!existing) return NextResponse.json({ error: 'Cliente no encontrado' }, { status: 404 })

    const body = await request.json()
    const {
      nombre, apellido, tipoDocumento, numeroDocumento,
      telefono, telefonoAlt, email, direccion, ciudad,
      codigoPostal, notas, esEmpresa, activo,
    } = body

    const cliente = await prisma.cliente.update({
      where: { id },
      data: {
        nombre: nombre ?? existing.nombre,
        apellido: apellido !== undefined ? apellido : existing.apellido,
        tipoDocumento: tipoDocumento !== undefined ? tipoDocumento : existing.tipoDocumento,
        numeroDocumento: numeroDocumento !== undefined ? numeroDocumento : existing.numeroDocumento,
        telefono: telefono !== undefined ? telefono : existing.telefono,
        telefonoAlt: telefonoAlt !== undefined ? telefonoAlt : existing.telefonoAlt,
        email: email !== undefined ? (email?.toLowerCase() || null) : existing.email,
        direccion: direccion !== undefined ? direccion : existing.direccion,
        ciudad: ciudad !== undefined ? ciudad : existing.ciudad,
        codigoPostal: codigoPostal !== undefined ? codigoPostal : existing.codigoPostal,
        notas: notas !== undefined ? notas : existing.notas,
        esEmpresa: esEmpresa !== undefined ? esEmpresa : existing.esEmpresa,
        activo: activo !== undefined ? activo : existing.activo,
      },
    })

    return NextResponse.json(cliente)
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'El email o documento ya está en uso' }, { status: 409 })
    }
    console.error('Error al actualizar cliente:', error)
    return NextResponse.json({ error: 'Error al actualizar cliente' }, { status: 500 })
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
      return NextResponse.json({ error: 'No tienes permisos para eliminar clientes' }, { status: 403 })
    }

    const { id } = await params

    const existing = await prisma.cliente.findFirst({
      where: { id, empresaId: session.empresaId! },
    })
    if (!existing) return NextResponse.json({ error: 'Cliente no encontrado' }, { status: 404 })

    // Soft delete
    await prisma.cliente.update({
      where: { id },
      data: { activo: false },
    })

    return NextResponse.json({ mensaje: 'Cliente desactivado correctamente' })
  } catch (error) {
    console.error('Error al eliminar cliente:', error)
    return NextResponse.json({ error: 'Error al eliminar cliente' }, { status: 500 })
  }
}
