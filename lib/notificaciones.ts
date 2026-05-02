import { prisma } from './prisma'

type TipoNotificacion =
  | 'STOCK_BAJO'
  | 'ORDEN_NUEVA'
  | 'ORDEN_COMPLETADA'
  | 'ORDEN_VENCIDA'
  | 'VENTA_NUEVA'
  | 'FACTURA_VENCIDA'
  | 'SISTEMA'
  | 'CUENTA_POR_COBRAR'

interface CrearNotificacionParams {
  empresaId: string
  usuarioId: string
  tipo: TipoNotificacion
  titulo: string
  mensaje: string
  url?: string
  entidad?: string
  entidadId?: string
}

/**
 * Crea una notificación para un usuario específico.
 */
export async function crearNotificacion(params: CrearNotificacionParams) {
  try {
    return await prisma.notificacion.create({
      data: {
        empresaId: params.empresaId,
        usuarioId: params.usuarioId,
        tipo: params.tipo,
        titulo: params.titulo,
        mensaje: params.mensaje,
        url: params.url ?? null,
        entidad: params.entidad ?? null,
        entidadId: params.entidadId ?? null,
      },
    })
  } catch (error) {
    console.error('[Notificaciones] Error al crear notificación:', error)
  }
}

/**
 * Notifica a todos los administradores y gerentes de una empresa.
 */
export async function notificarAdmins(
  empresaId: string,
  tipo: TipoNotificacion,
  titulo: string,
  mensaje: string,
  extras?: { url?: string; entidad?: string; entidadId?: string }
) {
  try {
    const admins = await prisma.usuario.findMany({
      where: {
        empresaId,
        activo: true,
        rol: { in: ['ADMINISTRADOR', 'GERENTE'] },
      },
      select: { id: true },
    })

    if (admins.length === 0) return

    await prisma.notificacion.createMany({
      data: admins.map((a) => ({
        empresaId,
        usuarioId: a.id,
        tipo,
        titulo,
        mensaje,
        url: extras?.url ?? null,
        entidad: extras?.entidad ?? null,
        entidadId: extras?.entidadId ?? null,
      })),
    })
  } catch (error) {
    console.error('[Notificaciones] Error al notificar admins:', error)
  }
}

/**
 * Notifica al mecánico asignado a una orden.
 */
export async function notificarMecanico(
  empresaId: string,
  mecanicoId: string,
  tipo: TipoNotificacion,
  titulo: string,
  mensaje: string,
  extras?: { url?: string; entidad?: string; entidadId?: string }
) {
  try {
    // Buscar usuario vinculado al mecánico por email
    const mecanico = await prisma.mecanico.findUnique({
      where: { id: mecanicoId },
      select: { email: true },
    })

    if (!mecanico?.email) return

    const usuario = await prisma.usuario.findFirst({
      where: { email: mecanico.email, empresaId, activo: true },
      select: { id: true },
    })

    if (!usuario) return

    await crearNotificacion({
      empresaId,
      usuarioId: usuario.id,
      tipo,
      titulo,
      mensaje,
      ...extras,
    })
  } catch (error) {
    console.error('[Notificaciones] Error al notificar mecánico:', error)
  }
}
