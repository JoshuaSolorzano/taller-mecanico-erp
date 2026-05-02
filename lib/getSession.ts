import { NextRequest } from 'next/server'
import { verifyToken, getTokenFromCookieHeader, SessionPayload } from './auth'

export async function getSession(request: NextRequest): Promise<SessionPayload | null> {
  const cookieHeader = request.headers.get('cookie')
  const token = getTokenFromCookieHeader(cookieHeader)
  if (!token) return null
  return verifyToken(token)
}

export type { SessionPayload }
