import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'
import { getPaginationParams, buildPaginatedResponse, debeFiltrarsePorSucursal } from '@/lib/pagination'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const sucursalIdParam = searchParams.get('sucursalId')
    const incluirInactivos = searchParams.get('incluirInactivos') === 'true'
    const search = searchParams.get('search') || searchParams.get('q')
    const categoria = searchParams.get('categoria')
    const todos = searchParams.get('todos') === 'true'
    const { page, limit, skip } = getPaginationParams(searchParams)

    const where: any = {}
    if (!incluirInactivos) where.activo = true
    if (session.empresaId) where.empresaId = session.empresaId
    if (categoria) where.categoria = categoria

    const sucursalFiltro = sucursalIdParam || (debeFiltrarsePorSucursal(session.rol) ? session.sucursalId : null)
    if (sucursalFiltro) where.sucursalId = sucursalFiltro

    if (search) {
      where.AND = where.AND || []
      where.AND.push({ OR: [
        { nombre: { contains: search, mode: 'insensitive' } },
        { codigo: { contains: search, mode: 'insensitive' } },
        { marca: { contains: search, mode: 'insensitive' } },
      ]})
    }

    if (todos) {
      const autopartes = await prisma.autoParte.findMany({
        where,
        orderBy: { nombre: 'asc' },
        select: { id: true, codigo: true, nombre: true, cantidad: true, precioVenta: true, categoria: true, sucursalId: true },
      })
      return NextResponse.json(autopartes)
    }

    const [autopartes, total] = await Promise.all([
      prisma.autoParte.findMany({
        where,
        include: {
          proveedor: { select: { id: true, codigo: true, nombre: true } },
          sucursal: { select: { id: true, codigo: true, nombre: true } },
          _count: { select: { movimientos: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
      }),
      prisma.autoParte.count({ where }),
    ])

    return NextResponse.json(buildPaginatedResponse(autopartes, total, { page, limit, skip }))
  } catch (error) {
    return NextResponse.json({ error: 'Error al obtener las autopartes' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session || !session.empresaId) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const {
      codigo, nombre, descripcion, categoria, marca, modelo,
      estadoParte = 'NUEVO', cantidad, stockMinimo = 5,
      precioCompra, precioVenta, ubicacion, codigoBarras,
      proveedorId, sucursalId,
    } = body

    if (!codigo || !nombre || !categoria || !precioCompra || !precioVenta) {
      return NextResponse.json({ error: 'Código, nombre, categoría y precios son requeridos' }, { status: 400 })
    }

    const autoparte = await prisma.autoParte.create({
      data: {
        codigo,
        nombre,
        descripcion: descripcion || null,
        categoria,
        marca: marca || null,
        modelo: modelo || null,
        estadoParte,
        cantidad: parseInt(cantidad) || 0,
        stockMinimo: parseInt(stockMinimo),
        precioCompra: parseFloat(precioCompra),
        precioVenta: parseFloat(precioVenta),
        ubicacion: ubicacion || null,
        codigoBarras: codigoBarras || null,
        proveedorId: proveedorId || null,
        sucursalId: sucursalId || session.sucursalId || null,
        empresaId: session.empresaId,
      },
      include: { proveedor: true, sucursal: true },
    })

    return NextResponse.json(autoparte, { status: 201 })
  } catch (error: any) {
    console.error('Error al crear autoparte:', error)
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Ya existe una autoparte con ese código o código de barras' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Error al crear la autoparte' }, { status: 500 })
  }
}
