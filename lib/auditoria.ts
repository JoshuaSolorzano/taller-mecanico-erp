import { prisma } from './prisma'

interface RegistrarAuditoriaParams {
  empresaId: string
  usuarioId: string
  usuarioNombre: string
  accion: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT'
  entidad: string
  entidadId?: string
  descripcion?: string
  datosAntes?: object
  datosDespues?: object
  ip?: string
}

export async function registrarAuditoria(params: RegistrarAuditoriaParams): Promise<void> {
  try {
    await prisma.auditoriaLog.create({
      data: {
        empresaId: params.empresaId,
        usuarioId: params.usuarioId,
        usuarioNombre: params.usuarioNombre,
        accion: params.accion,
        entidad: params.entidad,
        entidadId: params.entidadId,
        descripcion: params.descripcion,
        datosAntes: params.datosAntes as any,
        datosDespues: params.datosDespues as any,
        ip: params.ip,
      },
    })
  } catch (error) {
    // No bloquear el flujo principal si falla la auditoría
    console.error('[Auditoría] Error al registrar log:', error)
  }
}
