import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { getSession } from '@/lib/getSession'
import { ROLES_GESTION } from '@/lib/checkRole'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const where: any = { id }
    if (session.rol !== 'SUPER_ADMIN' && session.empresaId) where.empresaId = session.empresaId

    const usuario = await prisma.usuario.findFirst({
      where,
      select: {
        id: true, email: true, nombre: true, apellido: true, telefono: true,
        rol: true, activo: true, empresaId: true, sucursalId: true,
        sucursal: { select: { id: true, codigo: true, nombre: true, ciudad: true } },
        ultimoAcceso: true, createdAt: true, updatedAt: true,
      },
    })

    if (!usuario) return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })

    return NextResponse.json(usuario)
  } catch (error) {
    return NextResponse.json({ error: 'Error al obtener usuario' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    if (!ROLES_GESTION.includes(session.rol) && session.usuarioId !== id) {
      return NextResponse.json({ error: 'No tienes permisos para modificar usuarios' }, { status: 403 })
    }

    const body = await request.json()
    const { email, password, nombre, apellido, telefono, rol, sucursalId, activo } = body

    const where: any = { id }
    if (session.rol !== 'SUPER_ADMIN' && session.empresaId) where.empresaId = session.empresaId

    const existe = await prisma.usuario.findFirst({ where })
    if (!existe) return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })

    const dataToUpdate: any = {
      email: email?.toLowerCase(),
      nombre,
      apellido,
      telefono: telefono || null,
      rol,
      sucursalId: sucursalId && sucursalId.trim() !== '' ? sucursalId : null,
      activo,
    }

    if (password && password.trim() !== '') {
      if (password.length < 6) {
        return NextResponse.json({ error: 'La contraseña debe tener al menos 6 caracteres' }, { status: 400 })
      }
      dataToUpdate.password = await bcrypt.hash(password, 10)
    }

    Object.keys(dataToUpdate).forEach(key => {
      if (dataToUpdate[key] === undefined) delete dataToUpdate[key]
    })

    const usuario = await prisma.usuario.update({
      where,
      data: dataToUpdate,
      select: {
        id: true, email: true, nombre: true, apellido: true, telefono: true,
        rol: true, activo: true, empresaId: true, sucursalId: true,
        sucursal: { select: { id: true, codigo: true, nombre: true } },
        updatedAt: true,
      },
    })

    return NextResponse.json(usuario)
  } catch (error: any) {
    if (error.code === 'P2002') return NextResponse.json({ error: 'El email ya está en uso' }, { status: 409 })
    return NextResponse.json({ error: 'Error al actualizar usuario' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    if (!ROLES_GESTION.includes(session.rol)) {
      return NextResponse.json({ error: 'No tienes permisos para desactivar usuarios' }, { status: 403 })
    }

    const where: any = { id }
    if (session.rol !== 'SUPER_ADMIN' && session.empresaId) where.empresaId = session.empresaId

    const existe = await prisma.usuario.findFirst({ where })
    if (!existe) return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })

    const usuario = await prisma.usuario.update({
      where,
      data: { activo: false },
      select: { id: true, email: true, nombre: true, apellido: true, activo: true },
    })

    return NextResponse.json(usuario)
  } catch (error) {
    return NextResponse.json({ error: 'Error al desactivar usuario' }, { status: 500 })
  }
}
