/**
 * Helper de paginación reutilizable para endpoints API.
 * Soporta cursor-based y offset-based pagination.
 */

export interface PaginationParams {
  page: number
  limit: number
  skip: number
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}

/**
 * Extrae y valida parámetros de paginación desde searchParams.
 */
export function getPaginationParams(searchParams: URLSearchParams): PaginationParams {
  const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '50')))
  const skip = (page - 1) * limit
  return { page, limit, skip }
}

/**
 * Construye la respuesta paginada estándar.
 */
export function buildPaginatedResponse<T>(
  data: T[],
  total: number,
  params: PaginationParams
): PaginatedResponse<T> {
  const totalPages = Math.ceil(total / params.limit)
  return {
    data,
    pagination: {
      page: params.page,
      limit: params.limit,
      total,
      totalPages,
      hasNext: params.page < totalPages,
      hasPrev: params.page > 1,
    },
  }
}

/**
 * Para endpoints que aceptan búsqueda por texto, construye el filtro OR.
 */
export function buildSearchFilter(search: string | null, fields: string[]): any {
  if (!search || search.trim() === '') return undefined
  const s = search.trim()
  return { OR: fields.map(field => ({ [field]: { contains: s, mode: 'insensitive' } })) }
}

/**
 * Determina si el rol es operativo (debe filtrarse por sucursal).
 * Los roles ADMINISTRADOR y GERENTE ven todas las sucursales de la empresa.
 * Los roles operativos (VENDEDOR, MECANICO, ALMACENERO, CAJERO) ven solo su sucursal.
 */
export function debeFiltrarsePorSucursal(rol: string): boolean {
  return ['VENDEDOR', 'MECANICO', 'ALMACENERO', 'CAJERO'].includes(rol)
}
