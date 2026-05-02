import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { randomBytes } from 'crypto'

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json({ error: 'El email es requerido' }, { status: 400 })
    }

    const emailNorm = email.toLowerCase().trim()
    const usuario = await prisma.usuario.findUnique({ where: { email: emailNorm } })

    // Siempre retornar 200 para no revelar si el email existe
    if (!usuario || !usuario.activo) {
      return NextResponse.json({
        message: 'Si el email existe, recibirás instrucciones para restablecer tu contraseña.',
      })
    }

    // Generar token de reset (32 bytes hex = 64 caracteres)
    const token = randomBytes(32).toString('hex')
    const expiry = new Date(Date.now() + 60 * 60 * 1000) // 1 hora

    await prisma.usuario.update({
      where: { id: usuario.id },
      data: {
        resetPasswordToken: token,
        resetPasswordExpiry: expiry,
      },
    })

    // En producción aquí se enviaría el email con el link.
    // Por ahora retornamos el token en la respuesta para facilitar el desarrollo.
    // IMPORTANTE: en producción NUNCA retornar el token en la respuesta.
    const resetUrl = `/login/reset-password?token=${token}`

    console.info(`[RESET PASSWORD] Usuario: ${emailNorm} | Token: ${token} | URL: ${resetUrl}`)

    return NextResponse.json({
      message: 'Si el email existe, recibirás instrucciones para restablecer tu contraseña.',
      // Solo en desarrollo:
      ...(process.env.NODE_ENV !== 'production' && { resetUrl, token }),
    })
  } catch (error) {
    console.error('Error en forgot-password:', error)
    return NextResponse.json({ error: 'Error en el servidor' }, { status: 500 })
  }
}
