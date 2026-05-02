import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, getTokenFromCookieHeader } from './lib/auth'

// Rutas públicas que no requieren autenticación
const PUBLIC_PATHS = [
  '/login',
  '/onboarding',
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/reset-password',
  '/api/auth/forgot-password',
  '/api/onboarding',
  '/api/setup/super-admin',
  '/_next',
  '/favicon.ico',
]

// Rutas exclusivas para SUPER_ADMIN
const SUPER_ADMIN_PATHS = [
  '/super-admin',
  '/empresas',
  '/api/empresas',
  '/api/super-admin',
]

// Rutas solo para ADMINISTRADOR y GERENTE (y SUPER_ADMIN)
const ADMIN_ONLY_PATHS = [
  '/auditoria',
  '/configuracion',
  '/api/auditoria',
  '/api/configuracion',
]

// Rutas solo para roles de inventario
const INVENTARIO_PATHS = [
  '/inventario',
  '/movimientos',
  '/ordenes-compra',
  '/api/inventario',
  '/api/movimientos',
  '/api/ordenes-compra',
]

function isInventarioPath(pathname: string): boolean {
  return INVENTARIO_PATHS.some(p => pathname.startsWith(p))
}

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(p => pathname.startsWith(p))
}

function isSuperAdminPath(pathname: string): boolean {
  return SUPER_ADMIN_PATHS.some(p => pathname.startsWith(p))
}

function isAdminPath(pathname: string): boolean {
  return ADMIN_ONLY_PATHS.some(p => pathname.startsWith(p))
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Permitir rutas públicas sin verificación
  if (isPublicPath(pathname)) {
    return NextResponse.next()
  }

  // Obtener y verificar token
  const cookieHeader = request.headers.get('cookie')
  const token = getTokenFromCookieHeader(cookieHeader)

  if (!token) {
    // Para API routes, retornar 401
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }
    // Para páginas, redirigir a login
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(loginUrl)
  }

  const session = await verifyToken(token)

  if (!session) {
    // Token inválido o expirado
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Sesión expirada' }, { status: 401 })
    }
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('redirect', pathname)
    const response = NextResponse.redirect(loginUrl)
    // Limpiar cookie inválida
    response.headers.set('Set-Cookie', 'session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0')
    return response
  }

  // Verificar acceso a rutas de SUPER_ADMIN
  if (isSuperAdminPath(pathname) && session.rol !== 'SUPER_ADMIN') {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Acceso restringido a Super Admin' }, { status: 403 })
    }
    return NextResponse.redirect(new URL('/', request.url))
  }

  // SUPER_ADMIN no puede acceder a rutas de empresa (excepto las suyas)
  if (session.rol === 'SUPER_ADMIN' && !isSuperAdminPath(pathname) && !pathname.startsWith('/api/') && pathname !== '/') {
    // Permitir que SUPER_ADMIN acceda a todo excepto dashboard de empresa
    // (ya manejado por AuthGuard en client side)
  }

  // Verificar acceso a rutas de administración
  if (isAdminPath(pathname) && !['SUPER_ADMIN', 'ADMINISTRADOR', 'GERENTE'].includes(session.rol)) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'No tienes permisos para acceder a este recurso' }, { status: 403 })
    }
    return NextResponse.redirect(new URL('/', request.url))
  }

  // Verificar acceso a rutas de inventario
  const ROLES_INVENTARIO = ['SUPER_ADMIN', 'ADMINISTRADOR', 'GERENTE', 'ALMACENERO']
  if (isInventarioPath(pathname) && !ROLES_INVENTARIO.includes(session.rol)) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'No tienes permisos para acceder al inventario' }, { status: 403 })
    }
    return NextResponse.redirect(new URL('/', request.url))
  }

  // Verificar que empresa activa (solo para rutas de empresa)
  if (session.empresaId && !isSuperAdminPath(pathname)) {
    // La verificación de empresa suspendida se hace en cada endpoint para no
    // hacer una query extra en cada request del middleware
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Aplicar middleware a todas las rutas excepto:
     * - _next/static (archivos estáticos)
     * - _next/image (optimización de imágenes)
     * - favicon.ico
     * - archivos con extensión (imágenes, fonts, etc.)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff|woff2|ttf|eot)$).*)',
  ],
}
