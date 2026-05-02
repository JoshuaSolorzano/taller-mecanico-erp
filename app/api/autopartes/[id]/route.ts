import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const where: any = { id }
    if (session.empresaId) where.empresaId = session.empresaId

    const autoparte = await prisma.autoParte.findFirst({
      where,
      include: { proveedor: true, sucursal: true },
    })

    if (!autoparte) return NextResponse.json({ error: 'Autoparte no encontrada' }, { status: 404 })

    return NextResponse.json(autoparte)
  } catch (error) {
    return NextResponse.json({ error: 'Error al obtener la autoparte' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await request.json()
    const {
      codigo, nombre, descripcion, categoria, marca, modelo,
      estadoParte, cantidad, stockMinimo, precioCompra, precioVenta,
      ubicacion, codigoBarras, proveedorId, sucursalId, activo,
    } = body

    const where: any = { id }
    if (session.empresaId) where.empresaId = session.empresaId

    const existe = await prisma.autoParte.findFirst({ where })
    if (!existe) return NextResponse.json({ error: 'Autoparte no encontrada' }, { status: 404 })

    const autoparte = await prisma.autoParte.update({
      where,
      data: {
        codigo, nombre, descripcion, categoria, marca, modelo, estadoParte,
        cantidad: cantidad !== undefined ? parseInt(cantidad) : undefined,
        stockMinimo: stockMinimo !== undefined ? parseInt(stockMinimo) : undefined,
        precioCompra: precioCompra !== undefined ? parseFloat(precioCompra) : undefined,
        precioVenta: precioVenta !== undefined ? parseFloat(precioVenta) : undefined,
        ubicacion, codigoBarras,
        proveedorId: proveedorId || null,
        sucursalId: sucursalId || null,
        activo,
      },
      include: { proveedor: true, sucursal: true },
    })

    return NextResponse.json(autoparte)
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Ya existe una autoparte con ese código o código de barras' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Error al actualizar la autoparte' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const where: any = { id }
    if (session.empresaId) where.empresaId = session.empresaId

    const existe = await prisma.autoParte.findFirst({ where })
    if (!existe) return NextResponse.json({ error: 'Autoparte no encontrada' }, { status: 404 })

    const autoparte = await prisma.autoParte.update({
      where,
      data: { activo: false },
    })

    return NextResponse.json(autoparte)
  } catch (error) {
    return NextResponse.json({ error: 'Error al eliminar la autoparte' }, { status: 500 })
  }
}
