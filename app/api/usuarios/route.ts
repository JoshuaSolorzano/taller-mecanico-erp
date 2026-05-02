import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { getSession } from '@/lib/getSession'
import { ROLES_GESTION } from '@/lib/checkRole'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const where: any = {}
    // SUPER_ADMIN ve todos los usuarios; otros solo ven los de su empresa
    if (session.rol !== 'SUPER_ADMIN' && session.empresaId) {
      where.empresaId = session.empresaId
    }

    const usuarios = await prisma.usuario.findMany({
      where,
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        telefono: true,
        rol: true,
        activo: true,
        empresaId: true,
        sucursalId: true,
        sucursal: { select: { id: true, codigo: true, nombre: true } },
        ultimoAcceso: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(usuarios)
  } catch (error) {
    console.error('Error al obtener usuarios:', error)
    return NextResponse.json({ error: 'Error al obtener usuarios' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    if (!ROLES_GESTION.includes(session.rol)) {
      return NextResponse.json({ error: 'No tienes permisos para crear usuarios' }, { status: 403 })
    }

    const { email, password, nombre, apellido, telefono, rol, sucursalId, empresaId } = await request.json()

    if (!email || !password || !nombre || !apellido) {
      return NextResponse.json({ error: 'Email, contraseña, nombre y apellido son requeridos' }, { status: 400 })
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'La contraseña debe tener al menos 6 caracteres' }, { status: 400 })
    }

    const usuarioExistente = await prisma.usuario.findUnique({
      where: { email: email.toLowerCase() },
    })

    if (usuarioExistente) {
      return NextResponse.json({ error: 'El email ya está registrado' }, { status: 409 })
    }

    const passwordHash = await bcrypt.hash(password, 10)

    // La empresa del nuevo usuario: si SUPER_ADMIN puede especificarla, si no, hereda la del session
    const targetEmpresaId = session.rol === 'SUPER_ADMIN' ? (empresaId || null) : session.empresaId

    const usuario = await prisma.usuario.create({
      data: {
        email: email.toLowerCase(),
        password: passwordHash,
        nombre,
        apellido,
        telefono: telefono || null,
        rol: rol || 'VENDEDOR',
        sucursalId: sucursalId && sucursalId.trim() !== '' ? sucursalId : null,
        empresaId: targetEmpresaId,
      },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        telefono: true,
        rol: true,
        activo: true,
        empresaId: true,
        sucursalId: true,
        sucursal: { select: { id: true, codigo: true, nombre: true } },
        createdAt: true,
      },
    })

    return NextResponse.json(usuario, { status: 201 })
  } catch (error: any) {
    console.error('Error al crear usuario:', error)
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'El email ya está registrado' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Error al crear usuario' }, { status: 500 })
  }
}
