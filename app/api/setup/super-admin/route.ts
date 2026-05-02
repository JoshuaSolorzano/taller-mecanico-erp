import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

// POST - Crear usuario Super Administrador (solo si no existe)
export async function POST(request: NextRequest) {
  try {
    const email = 'superadmin@sistema.com'
    const password = 'superadmin123' // Cambiar en producción

    // Verificar si ya existe un super admin
    const existingSuperAdmin = await prisma.usuario.findFirst({
      where: { rol: 'SUPER_ADMIN' },
    })

    if (existingSuperAdmin) {
      return NextResponse.json(
        {
          message: 'Ya existe un usuario Super Administrador',
          email: existingSuperAdmin.email,
          nombre: existingSuperAdmin.nombre,
        },
        { status: 200 }
      )
    }

    // Crear usuario Super Administrador
    const passwordHash = await bcrypt.hash(password, 10)

    const superAdmin = await prisma.usuario.create({
      data: {
        email,
        password: passwordHash,
        nombre: 'Super',
        apellido: 'Administrador',
        rol: 'SUPER_ADMIN',
        activo: true,
        // Super admin no necesita empresaId ni sucursalId
      },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        rol: true,
        activo: true,
        createdAt: true,
      },
    })

    return NextResponse.json(
      {
        message: 'Usuario Super Administrador creado exitosamente',
        usuario: superAdmin,
        credenciales: {
          email,
          password,
          nota: 'IMPORTANTE: Cambia esta contraseña después del primer inicio de sesión',
        },
      },
      { status: 201 }
    )
  } catch (error: any) {
    console.error('Error al crear super admin:', error)

    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Ya existe un usuario con este email' },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: 'Error al crear super admin' },
      { status: 500 }
    )
  }
}

// GET - Verificar si existe un super admin
export async function GET() {
  try {
    const superAdmin = await prisma.usuario.findFirst({
      where: { rol: 'SUPER_ADMIN' },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
        activo: true,
        createdAt: true,
      },
    })

    if (!superAdmin) {
      return NextResponse.json(
        { exists: false, message: 'No existe un super administrador' },
        { status: 200 }
      )
    }

    return NextResponse.json(
      { exists: true, superAdmin },
      { status: 200 }
    )
  } catch (error) {
    console.error('Error al verificar super admin:', error)
    return NextResponse.json(
      { error: 'Error al verificar super admin' },
      { status: 500 }
    )
  }
}
