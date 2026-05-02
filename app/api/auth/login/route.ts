import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { signToken, buildSessionCookie } from '@/lib/auth'
import { registrarAuditoria } from '@/lib/auditoria'

const MAX_INTENTOS = 5
const BLOQUEO_MINUTOS = 15

async function registrarIntentoFallido(email: string, ip?: string) {
  const existing = await prisma.intentosLogin.findUnique({ where: { email } })
  const nuevosIntentos = (existing?.intentos ?? 0) + 1
  const bloqueadoHasta =
    nuevosIntentos >= MAX_INTENTOS
      ? new Date(Date.now() + BLOQUEO_MINUTOS * 60 * 1000)
      : null

  await prisma.intentosLogin.upsert({
    where: { email },
    create: { email, ip, intentos: 1, bloqueadoHasta },
    update: { intentos: nuevosIntentos, ip, bloqueadoHasta },
  })
  return nuevosIntentos
}

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email y contraseña son requeridos' },
        { status: 400 }
      )
    }

    const emailNorm = email.toLowerCase().trim()

    // Verificar bloqueo por intentos fallidos
    const registro = await prisma.intentosLogin.findUnique({ where: { email: emailNorm } })
    if (registro?.bloqueadoHasta && registro.bloqueadoHasta > new Date()) {
      const minutosRestantes = Math.ceil((registro.bloqueadoHasta.getTime() - Date.now()) / 60000)
      return NextResponse.json(
        { error: `Cuenta bloqueada temporalmente. Intenta en ${minutosRestantes} minuto(s).` },
        { status: 429 }
      )
    }

    const usuario = await prisma.usuario.findUnique({
      where: { email: emailNorm },
      include: {
        sucursal: { select: { id: true, codigo: true, nombre: true, ciudad: true } },
        empresa: { select: { id: true, estado: true, nombre: true } },
      },
    })

    if (!usuario) {
      await registrarIntentoFallido(emailNorm, ip)
      return NextResponse.json({ error: 'Credenciales inválidas' }, { status: 401 })
    }

    // Verificar empresa activa
    if (usuario.empresa?.estado === 'SUSPENDIDA') {
      return NextResponse.json(
        { error: 'La empresa está suspendida. Contacte al administrador del sistema.' },
        { status: 403 }
      )
    }

    if (!usuario.activo) {
      return NextResponse.json(
        { error: 'Usuario desactivado. Contacte al administrador' },
        { status: 403 }
      )
    }

    const passwordValida = await bcrypt.compare(password, usuario.password)
    if (!passwordValida) {
      const intentos = await registrarIntentoFallido(emailNorm, ip)
      const restantes = MAX_INTENTOS - intentos
      const msg =
        restantes <= 0
          ? `Cuenta bloqueada por ${BLOQUEO_MINUTOS} minutos por demasiados intentos fallidos.`
          : `Credenciales inválidas. Te quedan ${restantes} intento(s) antes del bloqueo.`
      return NextResponse.json({ error: msg }, { status: 401 })
    }

    // Login exitoso: limpiar intentos
    await prisma.intentosLogin.deleteMany({ where: { email: emailNorm } })

    await prisma.usuario.update({
      where: { id: usuario.id },
      data: { ultimoAcceso: new Date() },
    })

    const token = await signToken({
      usuarioId: usuario.id,
      empresaId: usuario.empresaId,
      rol: usuario.rol,
      sucursalId: usuario.sucursalId,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      email: usuario.email,
    })

    const sesion = {
      id: usuario.id,
      email: usuario.email,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      rol: usuario.rol,
      empresaId: usuario.empresaId,
      sucursalId: usuario.sucursalId,
      sucursal: usuario.sucursal,
      avatarUrl: usuario.avatarUrl,
    }

    if (usuario.empresaId) {
      await registrarAuditoria({
        empresaId: usuario.empresaId,
        usuarioId: usuario.id,
        usuarioNombre: `${usuario.nombre} ${usuario.apellido}`,
        accion: 'LOGIN',
        entidad: 'Sistema',
        descripcion: `Inicio de sesión desde la aplicación`,
        ip,
      })
    }

    const response = NextResponse.json({ message: 'Inicio de sesión exitoso', usuario: sesion })
    response.headers.set('Set-Cookie', buildSessionCookie(token))
    return response
  } catch (error) {
    console.error('Error en login:', error)
    return NextResponse.json({ error: 'Error en el servidor' }, { status: 500 })
  }
}
