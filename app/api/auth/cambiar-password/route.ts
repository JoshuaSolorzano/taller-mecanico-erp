import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await request.json()
    const { passwordActual, passwordNueva } = body

    if (!passwordActual || !passwordNueva) {
      return NextResponse.json({ error: 'Contraseña actual y nueva son requeridas' }, { status: 400 })
    }

    if (passwordNueva.length < 6) {
      return NextResponse.json({ error: 'La nueva contraseña debe tener al menos 6 caracteres' }, { status: 400 })
    }

    const usuario = await prisma.usuario.findUnique({
      where: { id: session.usuarioId },
      select: { id: true, password: true },
    })

    if (!usuario) return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })

    const passwordValida = await bcrypt.compare(passwordActual, usuario.password)
    if (!passwordValida) {
      return NextResponse.json({ error: 'La contraseña actual es incorrecta' }, { status: 400 })
    }

    const passwordHash = await bcrypt.hash(passwordNueva, 10)
    await prisma.usuario.update({
      where: { id: session.usuarioId },
      data: { password: passwordHash },
    })

    return NextResponse.json({ message: 'Contraseña actualizada correctamente' })
  } catch (error) {
    console.error('Error al cambiar contraseña:', error)
    return NextResponse.json({ error: 'Error al cambiar contraseña' }, { status: 500 })
  }
}
