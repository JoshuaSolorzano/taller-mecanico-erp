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
    const estadoPago = searchParams.get('estadoPago')
    const search = searchParams.get('search') || searchParams.get('q')
    const todos = searchParams.get('todos') === 'true'
    const { page, limit, skip } = getPaginationParams(searchParams)

    const where: any = {}
    if (session.empresaId) where.empresaId = session.empresaId
    if (estado) where.estado = estado
    if (estadoPago) where.estadoPago = estadoPago

    const sucursalFiltro = sucursalIdParam || (debeFiltrarsePorSucursal(session.rol) ? session.sucursalId : null)
    if (sucursalFiltro) where.sucursalId = sucursalFiltro

    if (search) {
      where.OR = [
        { numeroVenta: { contains: search, mode: 'insensitive' } },
        { cliente: { nombre: { contains: search, mode: 'insensitive' } } },
        { cliente: { apellido: { contains: search, mode: 'insensitive' } } },
      ]
    }

    if (todos) {
      const ventas = await prisma.venta.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        select: { id: true, numeroVenta: true, total: true, estado: true, estadoPago: true, createdAt: true, cliente: { select: { id: true, nombre: true, apellido: true } } },
      })
      return NextResponse.json(ventas)
    }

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

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session || !session.empresaId) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const {
      numeroVenta,
      clienteId,
      vehiculoId,
      sucursalId,
      descripcion,
      observaciones,
      productos,
      servicios,
      descuento,
      impuesto,
      metodoPago,
      vendedor,
    } = body

    let subtotalProductos = 0
    let subtotalServicios = 0

    if (productos && productos.length > 0) {
      productos.forEach((p: any) => {
        subtotalProductos += (parseInt(p.cantidad) * parseFloat(p.precioUnitario)) - parseFloat(p.descuento || 0)
      })
    }

    if (servicios && servicios.length > 0) {
      servicios.forEach((s: any) => {
        subtotalServicios += (parseInt(s.cantidad || 1) * parseFloat(s.precioUnitario)) - parseFloat(s.descuento || 0)
      })
    }

    const subtotal = subtotalProductos + subtotalServicios
    const descuentoTotal = parseFloat(descuento || 0)
    const impuestoTotal = parseFloat(impuesto || 0)
    const total = subtotal - descuentoTotal + impuestoTotal

    let tipo = 'PRODUCTO'
    if (productos?.length > 0 && servicios?.length > 0) tipo = 'MIXTA'
    else if (servicios?.length > 0) tipo = 'SERVICIO'

    const numeroFinal = numeroVenta || `VTA-${Date.now()}`

    const venta = await prisma.$transaction(async (tx) => {
      const nuevaVenta = await tx.venta.create({
        data: {
          numeroVenta: numeroFinal,
          clienteId: clienteId || null,
          vehiculoId: vehiculoId || null,
          sucursalId: sucursalId || session.sucursalId || null,
          descripcion: descripcion || null,
          observaciones: observaciones || null,
          tipo: tipo as any,
          subtotal,
          descuento: descuentoTotal,
          impuesto: impuestoTotal,
          total,
          metodoPago: metodoPago || 'EFECTIVO',
          estadoPago: 'PAGADO',
          fechaPago: new Date(),
          vendedor: vendedor || `${session.nombre} ${session.apellido}`,
          empresaId: session.empresaId!,
          productos: {
            create: productos?.map((p: any) => ({
              productoId: p.productoId,
              cantidad: parseInt(p.cantidad),
              precioUnitario: parseFloat(p.precioUnitario),
              descuento: parseFloat(p.descuento || 0),
              subtotal: (parseInt(p.cantidad) * parseFloat(p.precioUnitario)) - parseFloat(p.descuento || 0),
            })) || [],
          },
          servicios: {
            create: servicios?.map((s: any) => ({
              servicioId: s.servicioId,
              cantidad: parseInt(s.cantidad || 1),
              precioUnitario: parseFloat(s.precioUnitario),
              descuento: parseFloat(s.descuento || 0),
              subtotal: (parseInt(s.cantidad || 1) * parseFloat(s.precioUnitario)) - parseFloat(s.descuento || 0),
              tecnico: s.tecnico || null,
            })) || [],
          },
        },
        include: {
          cliente: true,
          vehiculo: true,
          productos: { include: { producto: true } },
          servicios: { include: { servicio: true } },
        },
      })

      // Actualizar inventario y registrar movimientos dentro de la transacción
      if (productos && productos.length > 0) {
        for (const p of productos) {
          const producto = await tx.autoParte.findUnique({ where: { id: p.productoId } })
          if (producto) {
            await tx.autoParte.update({
              where: { id: p.productoId },
              data: { cantidad: { decrement: parseInt(p.cantidad) } },
            })

            await tx.movimientoInventario.create({
              data: {
                autoParteId: p.productoId,
                empresaId: session.empresaId!,
                sucursalId: sucursalId || session.sucursalId || null,
                tipo: 'SALIDA',
                cantidad: parseInt(p.cantidad),
                cantidadAnterior: producto.cantidad,
                cantidadNueva: producto.cantidad - parseInt(p.cantidad),
                motivo: 'Venta',
                referencia: numeroFinal,
                tipoReferencia: 'VENTA',
                usuario: `${session.nombre} ${session.apellido}`,
              },
            })
          }
        }
      }

      return nuevaVenta
    })

    return NextResponse.json(venta, { status: 201 })
  } catch (error) {
    console.error('Error al crear la venta:', error)
    return NextResponse.json({ error: 'Error al crear la venta' }, { status: 500 })
  }
}
