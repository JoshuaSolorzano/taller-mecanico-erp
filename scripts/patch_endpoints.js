const fs = require('fs')

// ── CLIENTES GET con paginación ─────────────────────────────────────────────
const clientesRoute = `import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'
import { getPaginationParams, buildPaginatedResponse } from '@/lib/pagination'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || searchParams.get('q')
    const todos = searchParams.get('todos') === 'true'
    const { page, limit, skip } = getPaginationParams(searchParams)

    const where: any = {}
    if (session.empresaId) where.empresaId = session.empresaId

    if (search) {
      where.OR = [
        { nombre: { contains: search, mode: 'insensitive' } },
        { apellido: { contains: search, mode: 'insensitive' } },
        { numeroDocumento: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { telefono: { contains: search, mode: 'insensitive' } },
      ]
    }

    if (todos) {
      const clientes = await prisma.cliente.findMany({
        where,
        orderBy: { nombre: 'asc' },
        select: { id: true, nombre: true, apellido: true, telefono: true, numeroDocumento: true },
      })
      return NextResponse.json(clientes)
    }

    const [clientes, total] = await Promise.all([
      prisma.cliente.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
        include: { _count: { select: { ordenes: true } } },
      }),
      prisma.cliente.count({ where }),
    ])

    return NextResponse.json(buildPaginatedResponse(clientes, total, { page, limit, skip }))
  } catch (error) {
    return NextResponse.json({ error: 'Error al obtener los clientes' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session || !session.empresaId) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const { nombre, apellido, tipoDocumento, numeroDocumento, telefono, telefonoAlt, email, direccion, ciudad, notas, esEmpresa } = body

    if (!nombre) {
      return NextResponse.json({ error: 'El nombre es requerido' }, { status: 400 })
    }

    const cliente = await prisma.cliente.create({
      data: {
        nombre,
        apellido: apellido || null,
        tipoDocumento: tipoDocumento || null,
        numeroDocumento: numeroDocumento || null,
        telefono: telefono || null,
        telefonoAlt: telefonoAlt || null,
        email: email?.toLowerCase() || null,
        direccion: direccion || null,
        ciudad: ciudad || null,
        notas: notas || null,
        esEmpresa: esEmpresa || false,
        empresaId: session.empresaId,
      },
    })

    return NextResponse.json(cliente, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Ya existe un cliente con ese documento o email' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Error al crear el cliente' }, { status: 500 })
  }
}
`

// ── AUTOPARTES GET con paginación + filtro sucursal por rol ──────────────────
const autopartesRoute = `import { NextRequest, NextResponse } from 'next/server'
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

    // Filtro por sucursal: si el rol es operativo, filtrar por su sucursal automáticamente
    const sucursalFiltro = sucursalIdParam || (debeFiltrarsePorSucursal(session.rol) ? session.sucursalId : null)
    if (sucursalFiltro) where.sucursalId = sucursalFiltro

    if (search) {
      where.OR = [
        { nombre: { contains: search, mode: 'insensitive' } },
        { codigo: { contains: search, mode: 'insensitive' } },
        { marca: { contains: search, mode: 'insensitive' } },
      ]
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
`

// ── VENTAS GET con paginación + filtro sucursal por rol ──────────────────────
const ventasGET = `export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const sucursalIdParam = searchParams.get('sucursalId')
    const estadoPago = searchParams.get('estadoPago')
    const metodoPago = searchParams.get('metodoPago')
    const estado = searchParams.get('estado')
    const { page, limit, skip } = getPaginationParams(searchParams)

    const where: any = {}
    if (session.empresaId) where.empresaId = session.empresaId
    if (estadoPago) where.estadoPago = estadoPago
    if (metodoPago) where.metodoPago = metodoPago
    if (estado) where.estado = estado

    const sucursalFiltro = sucursalIdParam || (debeFiltrarsePorSucursal(session.rol) ? session.sucursalId : null)
    if (sucursalFiltro) where.sucursalId = sucursalFiltro

    const [ventas, total] = await Promise.all([
      prisma.venta.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
        include: {
          cliente: true,
          vehiculo: true,
          productos: { include: { producto: true } },
          servicios: { include: { servicio: true } },
          sucursal: { select: { id: true, nombre: true } },
        },
      }),
      prisma.venta.count({ where }),
    ])

    return NextResponse.json(buildPaginatedResponse(ventas, total, { page, limit, skip }))
  } catch (error) {
    console.error('Error al obtener las ventas:', error)
    return NextResponse.json({ error: 'Error al obtener las ventas' }, { status: 500 })
  }
}
`

// ── ORDENES GET con paginación + filtro sucursal por rol ─────────────────────
const ordenesGET = `export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const sucursalIdParam = searchParams.get('sucursalId')
    const estado = searchParams.get('estado')
    const mecanicoId = searchParams.get('mecanicoId')
    const { page, limit, skip } = getPaginationParams(searchParams)

    const where: any = {}
    if (session.empresaId) where.empresaId = session.empresaId
    if (estado) where.estado = estado
    if (mecanicoId) where.mecanicoId = mecanicoId

    const sucursalFiltro = sucursalIdParam || (debeFiltrarsePorSucursal(session.rol) ? session.sucursalId : null)
    if (sucursalFiltro) where.sucursalId = sucursalFiltro

    // MECANICO solo ve sus propias órdenes
    if (session.rol === 'MECANICO') {
      const mecanico = await prisma.mecanico.findFirst({
        where: { email: session.email, empresaId: session.empresaId ?? undefined },
        select: { id: true },
      })
      if (mecanico) where.mecanicoId = mecanico.id
    }

    const [ordenes, total] = await Promise.all([
      prisma.orden.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
        include: {
          cliente: true,
          vehiculo: true,
          mecanico: true,
          repuestos: { include: { autoParte: true } },
          servicios: { include: { servicio: true } },
          sucursal: { select: { id: true, nombre: true } },
        },
      }),
      prisma.orden.count({ where }),
    ])

    return NextResponse.json(buildPaginatedResponse(ordenes, total, { page, limit, skip }))
  } catch (error) {
    return NextResponse.json({ error: 'Error al obtener las órdenes' }, { status: 500 })
  }
}
`

// ── Leer ventas y ordenes actuales para preservar POST ──────────────────────
const ventasFile = 'c:/Users/Joshuas/Desktop/mecanica/taller_mecanico_publico/app/api/ventas/route.ts'
const ordenesFile = 'c:/Users/Joshuas/Desktop/mecanica/taller_mecanico_publico/app/api/ordenes/route.ts'

const ventasContent = fs.readFileSync(ventasFile, 'utf8')
const ordenesContent = fs.readFileSync(ordenesFile, 'utf8')

// Extraer el POST de ventas (desde "export async function POST" hasta el final)
const ventasPostIdx = ventasContent.indexOf('\nexport async function POST')
const ventasPost = ventasPostIdx >= 0 ? ventasContent.substring(ventasPostIdx) : ''

const ordenesPostIdx = ordenesContent.indexOf('\nexport async function POST')
const ordenesPost = ordenesPostIdx >= 0 ? ordenesContent.substring(ordenesPostIdx) : ''

// Nuevo encabezado imports para ventas
const ventasImports = \`import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'
import { getPaginationParams, buildPaginatedResponse, debeFiltrarsePorSucursal } from '@/lib/pagination'

\`

const ordenesImports = \`import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'
import { getPaginationParams, buildPaginatedResponse, debeFiltrarsePorSucursal } from '@/lib/pagination'

\`

fs.writeFileSync('c:/Users/Joshuas/Desktop/mecanica/taller_mecanico_publico/app/api/clientes/route.ts', clientesRoute, 'utf8')
fs.writeFileSync('c:/Users/Joshuas/Desktop/mecanica/taller_mecanico_publico/app/api/autopartes/route.ts', autopartesRoute, 'utf8')
fs.writeFileSync(ventasFile, ventasImports + ventasGET + ventasPost, 'utf8')
fs.writeFileSync(ordenesFile, ordenesImports + ordenesGET + ordenesPost, 'utf8')

console.log('Todos los endpoints actualizados')
