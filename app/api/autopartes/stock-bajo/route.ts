import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

// GET: cuenta de autopartes con stock bajo (cantidad <= stockMinimo)
export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ count: 0 })

    const result = await prisma.$queryRaw<[{ count: bigint }]>`
      SELECT COUNT(*) as count FROM "AutoParte"
      WHERE "empresaId" = ${session.empresaId}
        AND "activo" = true
        AND "cantidad" <= "stockMinimo"
    `
    return NextResponse.json({ count: Number(result[0].count) })
  } catch {
    return NextResponse.json({ count: 0 })
  }
}
