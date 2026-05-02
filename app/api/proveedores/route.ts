import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const where: any = { activo: true }
    if (session.empresaId) where.empresaId = session.empresaId

    const proveedores = await prisma.proveedor.findMany({
      where,
      include: {
        _count: { select: { autopartes: true, ordenesCompra: true } },
      },
      orderBy: { nombre: 'asc' },
    })

    return NextResponse.json(proveedores)
  } catch (error) {
    console.error('Error al obtener proveedores:', error)
    return NextResponse.json({ error: 'Error al obtener proveedores' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session || !session.empresaId) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const { codigo, nombre, nombreContacto, telefono, email, direccion, ciudad, pais, ruc, condicionesPago, tiempoEntrega, notas } = body

    if (!codigo || !nombre) {
      return NextResponse.json({ error: 'Código y nombre son requeridos' }, { status: 400 })
    }

    const proveedor = await prisma.proveedor.create({
      data: {
        codigo,
        nombre,
        nombreContacto: nombreContacto || null,
        telefono: telefono || null,
        email: email || null,
        direccion: direccion || null,
        ciudad: ciudad || null,
        pais: pais || null,
        ruc: ruc || null,
        condicionesPago: condicionesPago || null,
        tiempoEntrega: tiempoEntrega || null,
        notas: notas || null,
        empresaId: session.empresaId,
      },
    })

    return NextResponse.json(proveedor, { status: 201 })
  } catch (error: any) {
    console.error('Error al crear proveedor:', error)
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Ya existe un proveedor con ese código o RUC' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Error al crear proveedor' }, { status: 500 })
  }
}
