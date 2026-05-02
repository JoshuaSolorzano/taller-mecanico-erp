import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'
import { signToken, buildSessionCookie } from '@/lib/auth'
import { registrarAuditoria } from '@/lib/auditoria'

/**
 * POST /api/super-admin/impersonar
 * Permite al SUPER_ADMIN obtener una sesión temporal como ADMINISTRADOR de una empresa.
 * Body: { empresaId: string }
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session || session.rol !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Acceso restringido a Super Admin' }, { status: 403 })
    }

    const { empresaId } = await request.json()
    if (!empresaId) {
      return NextResponse.json({ error: 'empresaId es requerido' }, { status: 400 })
    }

    // Buscar el administrador principal de la empresa
    const empresa = await prisma.empresa.findUnique({
      where: { id: empresaId },
      include: {
        usuarios: {
          where: { rol: 'ADMINISTRADOR', activo: true },
          orderBy: { createdAt: 'asc' },
          take: 1,
          include: {
            sucursal: { select: { id: true, codigo: true, nombre: true } },
          },
        },
        sucursales: { where: { esPrincipal: true }, take: 1 },
      },
    })

    if (!empresa) {
      return NextResponse.json({ error: 'Empresa no encontrada' }, { status: 404 })
    }

    if (empresa.estado === 'SUSPENDIDA') {
      return NextResponse.json({ error: 'No se puede impersonar una empresa suspendida' }, { status: 403 })
    }

    const adminUsuario = empresa.usuarios[0]
    if (!adminUsuario) {
      return NextResponse.json({ error: 'La empresa no tiene administradores activos' }, { status: 404 })
    }

    // Registrar auditoría del SUPER_ADMIN
    await registrarAuditoria({
      empresaId: empresaId,
      usuarioId: session.usuarioId,
      usuarioNombre: `${session.nombre} ${session.apellido} (SUPER_ADMIN)`,
      accion: 'LOGIN',
      entidad: 'Sistema',
      descripcion: `Super Admin inició sesión como administrador de la empresa: ${empresa.nombre}`,
      ip: request.headers.get('x-forwarded-for') || undefined,
    })

    // Generar token con los datos del administrador de la empresa
    const token = await signToken({
      usuarioId: adminUsuario.id,
      empresaId: adminUsuario.empresaId,
      rol: adminUsuario.rol,
      sucursalId: adminUsuario.sucursalId || empresa.sucursales[0]?.id || null,
      nombre: adminUsuario.nombre,
      apellido: adminUsuario.apellido,
      email: adminUsuario.email,
    })

    const sesion = {
      id: adminUsuario.id,
      email: adminUsuario.email,
      nombre: adminUsuario.nombre,
      apellido: adminUsuario.apellido,
      rol: adminUsuario.rol,
      empresaId: adminUsuario.empresaId,
      sucursalId: adminUsuario.sucursalId,
      sucursal: adminUsuario.sucursal,
      impersonadoPor: 'SUPER_ADMIN',
    }

    const response = NextResponse.json({
      message: `Sesión iniciada como administrador de ${empresa.nombre}`,
      usuario: sesion,
      redirectTo: '/',
    })

    response.headers.set('Set-Cookie', buildSessionCookie(token))
    return response
  } catch (error) {
    console.error('Error en impersonación:', error)
    return NextResponse.json({ error: 'Error al impersonar empresa' }, { status: 500 })
  }
}
