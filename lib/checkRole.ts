/**
 * Helper para validar roles en endpoints de API.
 * Retorna true si el rol del usuario tiene permiso, false si no.
 *
 * Jerarquía de acceso:
 *  SUPER_ADMIN  → acceso total
 *  ADMINISTRADOR → acceso total dentro de su empresa
 *  GERENTE      → gestión, no puede borrar datos críticos
 *  VENDEDOR     → ventas y clientes (lectura/escritura), no puede eliminar
 *  MECANICO     → órdenes de trabajo
 *  ALMACENERO   → inventario y órdenes de compra
 *  CAJERO       → ventas y facturas
 */

type Rol = 'SUPER_ADMIN' | 'ADMINISTRADOR' | 'GERENTE' | 'VENDEDOR' | 'MECANICO' | 'ALMACENERO' | 'CAJERO'

const JERARQUIA: Record<Rol, number> = {
  SUPER_ADMIN:  100,
  ADMINISTRADOR: 80,
  GERENTE:       60,
  VENDEDOR:      30,
  MECANICO:      30,
  ALMACENERO:    30,
  CAJERO:        30,
}

/**
 * Verifica si el rol tiene nivel mínimo requerido.
 * @param rol  - rol del usuario desde el JWT
 * @param minRol - rol mínimo requerido
 */
export function hasMinRole(rol: string | undefined, minRol: Rol): boolean {
  if (!rol) return false
  const nivelUsuario = JERARQUIA[rol as Rol] ?? 0
  const nivelRequerido = JERARQUIA[minRol]
  return nivelUsuario >= nivelRequerido
}

/**
 * Lista de roles que pueden hacer operaciones destructivas (DELETE / anular).
 */
export const ROLES_ADMIN = ['SUPER_ADMIN', 'ADMINISTRADOR', 'GERENTE']

/**
 * Lista de roles que pueden gestionar inventario.
 */
export const ROLES_INVENTARIO = ['SUPER_ADMIN', 'ADMINISTRADOR', 'GERENTE', 'ALMACENERO']

/**
 * Lista de roles que pueden gestionar usuarios y configuración.
 */
export const ROLES_GESTION = ['SUPER_ADMIN', 'ADMINISTRADOR']
