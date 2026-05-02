import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const { email, password, nombre, apellido, telefono, rol, sucursalId } = await request.json()

    // Validaciones
    if (!email || !password || !nombre || !apellido) {
      return NextResponse.json(
        { error: 'Email, contraseña, nombre y apellido son requeridos' },
        { status: 400 }
      )
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'La contraseña debe tener al menos 6 caracteres' },
        { status: 400 }
      )
    }

    // Verificar si el email ya existe
    const usuarioExistente = await prisma.usuario.findUnique({
      where: { email: email.toLowerCase() },
    })

    if (usuarioExistente) {
      return NextResponse.json(
        { error: 'El email ya está registrado' },
        { status: 409 }
      )
    }

    // Hash de la contraseña
    const passwordHash = await bcrypt.hash(password, 10)

    // Crear usuario
    const usuario = await prisma.usuario.create({
      data: {
        email: email.toLowerCase(),
        password: passwordHash,
        nombre,
        apellido,
        telefono,
        rol: rol || 'VENDEDOR',
        sucursalId,
      },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        rol: true,
        sucursalId: true,
        activo: true,
        createdAt: true,
      },
    })

    return NextResponse.json({
      message: 'Usuario creado exitosamente',
      usuario,
    }, { status: 201 })
  } catch (error: any) {
    console.error('Error en registro:', error)

    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'El email ya está registrado' },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: 'Error en el servidor' },
      { status: 500 }
    )
  }
}
