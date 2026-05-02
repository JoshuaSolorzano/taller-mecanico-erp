import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const { token, nuevaPassword } = await request.json()

    if (!token || !nuevaPassword) {
      return NextResponse.json({ error: 'Token y nueva contraseña son requeridos' }, { status: 400 })
    }

    if (nuevaPassword.length < 6) {
      return NextResponse.json({ error: 'La contraseña debe tener al menos 6 caracteres' }, { status: 400 })
    }

    const usuario = await prisma.usuario.findUnique({
      where: { resetPasswordToken: token },
    })

    if (!usuario) {
      return NextResponse.json({ error: 'Token inválido o expirado' }, { status: 400 })
    }

    if (!usuario.resetPasswordExpiry || usuario.resetPasswordExpiry < new Date()) {
      // Limpiar token expirado
      await prisma.usuario.update({
        where: { id: usuario.id },
        data: { resetPasswordToken: null, resetPasswordExpiry: null },
      })
      return NextResponse.json({ error: 'El token ha expirado. Solicita uno nuevo.' }, { status: 400 })
    }

    const passwordHash = await bcrypt.hash(nuevaPassword, 10)

    await prisma.usuario.update({
      where: { id: usuario.id },
      data: {
        password: passwordHash,
        resetPasswordToken: null,
        resetPasswordExpiry: null,
      },
    })

    // Limpiar intentos de login si los había
    await prisma.intentosLogin.deleteMany({ where: { email: usuario.email } })

    return NextResponse.json({ message: 'Contraseña restablecida exitosamente. Ya puedes iniciar sesión.' })
  } catch (error) {
    console.error('Error en reset-password:', error)
    return NextResponse.json({ error: 'Error en el servidor' }, { status: 500 })
  }
}
