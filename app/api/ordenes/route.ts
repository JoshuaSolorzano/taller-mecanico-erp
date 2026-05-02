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
    const estado = searchParams.get('estado')
    const mecanicoId = searchParams.get('mecanicoId')
    const search = searchParams.get('search') || searchParams.get('q')
    const todos = searchParams.get('todos') === 'true'
    const { page, limit, skip } = getPaginationParams(searchParams)

    const where: any = {}
    if (session.empresaId) where.empresaId = session.empresaId
    if (estado) where.estado = estado
    if (mecanicoId) where.mecanicoId = mecanicoId

    const sucursalFiltro = sucursalIdParam || (debeFiltrarsePorSucursal(session.rol) ? session.sucursalId : null)
    if (sucursalFiltro) where.sucursalId = sucursalFiltro

    if (search) {
      where.OR = [
        { numeroOrden: { contains: search, mode: 'insensitive' } },
        { motivoIngreso: { contains: search, mode: 'insensitive' } },
        { cliente: { nombre: { contains: search, mode: 'insensitive' } } },
        { vehiculo: { placa: { contains: search, mode: 'insensitive' } } },
      ]
    }

    if (todos) {
      const ordenes = await prisma.orden.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        select: { id: true, numeroOrden: true, estado: true, total: true, createdAt: true,
          cliente: { select: { id: true, nombre: true, apellido: true } },
          vehiculo: { select: { id: true, placa: true, marca: true, modelo: true } } },
      })
      return NextResponse.json(ordenes)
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
    return NextResponse.json({ error: 'Error al obtener las ordenes' }, { status: 500 })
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
      numeroOrden,
      motivoIngreso,
      observaciones,
      diagnostico,
      clienteId,
      vehiculoId,
      mecanicoId,
      sucursalId,
      prioridad,
      kilometraje,
      nivelCombustible,
      fechaEstimada,
      repuestos,
      servicios,
    } = body

    if (!clienteId || !vehiculoId || !motivoIngreso) {
      return NextResponse.json({ error: 'Cliente, vehículo y motivo de ingreso son requeridos' }, { status: 400 })
    }

    const numeroFinal = numeroOrden || `ORD-${Date.now()}`

    let subtotalRepuestos = 0
    let subtotalServicios = 0

    if (repuestos && repuestos.length > 0) {
      repuestos.forEach((r: any) => {
        subtotalRepuestos += parseFloat(r.precioUnitario || 0) * parseInt(r.cantidad || 1)
      })
    }
    if (servicios && servicios.length > 0) {
      servicios.forEach((s: any) => {
        subtotalServicios += parseFloat(s.precioUnitario || 0) * parseInt(s.cantidad || 1)
      })
    }
    const total = subtotalRepuestos + subtotalServicios

    // Validar stock disponible antes de iniciar la transacción
    if (repuestos && repuestos.length > 0) {
      for (const r of repuestos) {
        const autoparte = await prisma.autoParte.findFirst({
          where: { id: r.autoParteId, empresaId: session.empresaId! },
        })
        if (!autoparte) {
          return NextResponse.json({ error: `Autoparte no encontrada: ${r.autoParteId}` }, { status: 404 })
        }
        const cantidadRequerida = parseInt(r.cantidad)
        if (autoparte.cantidad < cantidadRequerida) {
          return NextResponse.json({
            error: `Stock insuficiente para "${autoparte.nombre}". Disponible: ${autoparte.cantidad}, requerido: ${cantidadRequerida}`,
          }, { status: 400 })
        }
      }
    }

    const orden = await prisma.$transaction(async (tx) => {
      const nuevaOrden = await tx.orden.create({
        data: {
          numeroOrden: numeroFinal,
          motivoIngreso,
          observaciones: observaciones || null,
          diagnostico: diagnostico || null,
          clienteId,
          vehiculoId,
          mecanicoId: mecanicoId || null,
          sucursalId: sucursalId || session.sucursalId || null,
          prioridad: prioridad || 'NORMAL',
          kilometraje: kilometraje ? parseInt(kilometraje) : null,
          nivelCombustible: nivelCombustible || null,
          fechaEstimada: fechaEstimada ? new Date(fechaEstimada) : null,
          subtotalRepuestos,
          subtotalServicios,
          total,
          empresaId: session.empresaId!,
          repuestos: {
            create: repuestos?.map((r: any) => ({
              autoParteId: r.autoParteId,
              cantidad: parseInt(r.cantidad),
              precioUnitario: parseFloat(r.precioUnitario),
              subtotal: parseFloat(r.precioUnitario) * parseInt(r.cantidad),
            })) || [],
          },
          servicios: {
            create: servicios?.map((s: any) => ({
              servicioId: s.servicioId,
              cantidad: parseInt(s.cantidad || 1),
              precioUnitario: parseFloat(s.precioUnitario),
              subtotal: parseFloat(s.precioUnitario) * parseInt(s.cantidad || 1),
            })) || [],
          },
        },
        include: {
          cliente: true,
          vehiculo: true,
          repuestos: { include: { autoParte: true } },
          servicios: { include: { servicio: true } },
        },
      })

      // Descontar inventario de repuestos dentro de la transacción
      if (repuestos && repuestos.length > 0) {
        for (const r of repuestos) {
          await tx.autoParte.update({
            where: { id: r.autoParteId },
            data: { cantidad: { decrement: parseInt(r.cantidad) } },
          })
        }
      }

      return nuevaOrden
    })

    return NextResponse.json(orden, { status: 201 })
  } catch (error: any) {
    console.error('Error al crear la orden:', error)
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Ya existe una orden con ese número' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Error al crear la orden' }, { status: 500 })
  }
}
