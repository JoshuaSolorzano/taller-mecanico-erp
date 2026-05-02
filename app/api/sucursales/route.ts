import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const where: any = { activo: true }
    // SUPER_ADMIN ve todas; otros solo las de su empresa
    if (session.rol !== 'SUPER_ADMIN' && session.empresaId) {
      where.empresaId = session.empresaId
    }

    const sucursales = await prisma.sucursal.findMany({
      where,
      include: {
        _count: {
          select: { autopartes: true, ordenes: true, ventas: true, ordenesCompra: true, movimientos: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(sucursales)
  } catch (error) {
    console.error('Error al obtener sucursales:', error)
    return NextResponse.json({ error: 'Error al obtener las sucursales' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await request.json()
    const { codigo, nombre, direccion, ciudad, pais = 'Argentina', telefono, email, esPrincipal = false, empresaId } = body

    if (!codigo || !nombre) {
      return NextResponse.json({ error: 'Código y nombre son requeridos' }, { status: 400 })
    }

    // La empresa: si SUPER_ADMIN puede especificarla, si no, hereda la del usuario
    const targetEmpresaId = session.rol === 'SUPER_ADMIN' ? empresaId : session.empresaId

    if (!targetEmpresaId) {
      return NextResponse.json({ error: 'Se requiere asociar la sucursal a una empresa' }, { status: 400 })
    }

    const sucursal = await prisma.sucursal.create({
      data: {
        codigo,
        nombre,
        direccion: direccion || null,
        ciudad: ciudad || null,
        pais,
        telefono: telefono || null,
        email: email || null,
        esPrincipal,
        empresaId: targetEmpresaId,
      },
    })

    return NextResponse.json(sucursal, { status: 201 })
  } catch (error: any) {
    console.error('Error al crear sucursal:', error)
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Ya existe una sucursal con este código' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Error al crear la sucursal' }, { status: 500 })
  }
}
