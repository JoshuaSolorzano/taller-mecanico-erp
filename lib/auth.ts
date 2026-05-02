import { SignJWT, jwtVerify } from 'jose'

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'taller-mecanico-secret-key-change-in-production-2024'
)

const COOKIE_NAME = 'session'
const TOKEN_EXPIRY = '8h'

export interface SessionPayload {
  usuarioId: string
  empresaId: string | null
  rol: string
  sucursalId: string | null
  nombre: string
  apellido: string
  email: string
}

export async function signToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(TOKEN_EXPIRY)
    .sign(JWT_SECRET)
}

export async function verifyToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET)
    return payload as unknown as SessionPayload
  } catch {
    return null
  }
}

export function getTokenFromCookieHeader(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null
  const cookies = cookieHeader.split(';').map(c => c.trim())
  const sessionCookie = cookies.find(c => c.startsWith(`${COOKIE_NAME}=`))
  if (!sessionCookie) return null
  return sessionCookie.substring(COOKIE_NAME.length + 1)
}

export function buildSessionCookie(token: string): string {
  const isProd = process.env.NODE_ENV === 'production'
  return `${COOKIE_NAME}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${8 * 60 * 60}${isProd ? '; Secure' : ''}`
}

export function buildClearCookie(): string {
  return `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`
}
