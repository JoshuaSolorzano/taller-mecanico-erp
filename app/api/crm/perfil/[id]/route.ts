import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

// GET /api/crm/perfil/[id]
// Retorna el perfil 360° de un cliente: datos, historial de ventas/órdenes,
// vehículos, métricas de valor, y última actividad

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { id } = await params

    // Datos básicos del cliente
    const cliente = await prisma.cliente.findFirst({
      where: { id, empresaId: session.empresaId! },
      include: {
        vehiculos: {
          where: { activo: true },
          select: {
            id: true, marca: true, modelo: true, anio: true, placa: true, color: true,
          },
        },
      },
    })

    if (!cliente) return NextResponse.json({ error: 'Cliente no encontrado' }, { status: 404 })

    // Ventas del cliente
    const ventas = await prisma.venta.findMany({
      where: { clienteId: id, empresaId: session.empresaId!, estado: 'ACTIVA' },
      include: {
        productos: {
          include: { producto: { select: { nombre: true, categoria: true } } },
        },
        servicios: {
          include: { servicio: { select: { nombre: true, categoria: true } } },
        },
      },
      orderBy: { fecha: 'desc' },
      take: 20,
    })

    // Órdenes del cliente
    const ordenes = await prisma.orden.findMany({
      where: { clienteId: id, empresaId: session.empresaId! },
      include: {
        vehiculo: { select: { marca: true, modelo: true, placa: true } },
        servicios: { include: { servicio: { select: { nombre: true } } } },
      },
      orderBy: { fechaIngreso: 'desc' },
      take: 20,
    })

    // Métricas de valor
    const totalVentas = ventas.reduce((s, v) => s + v.total, 0)
    const totalOrdenes = ordenes.reduce((s, o) => s + (o.total || 0), 0)
    const gastoTotal = totalVentas + totalOrdenes

    const primeraVenta = ventas.length > 0 ? ventas[ventas.length - 1].fecha : null
    const ultimaActividad =
      ventas.length > 0 || ordenes.length > 0
        ? new Date(
            Math.max(
              ventas[0]?.fecha?.getTime() ?? 0,
              ordenes[0]?.fechaIngreso?.getTime() ?? 0
            )
          )
        : null

    // Días desde última actividad
    const diasInactivo = ultimaActividad
      ? Math.floor((Date.now() - ultimaActividad.getTime()) / (1000 * 60 * 60 * 24))
      : null

    // Segmento de cliente
    let segmento = 'Nuevo'
    if (gastoTotal > 100000) segmento = 'VIP'
    else if (gastoTotal > 30000) segmento = 'Frecuente'
    else if (gastoTotal > 5000) segmento = 'Regular'
    else if (ventas.length > 0 || ordenes.length > 0) segmento = 'Ocasional'

    // Frecuencia promedio (días entre compras)
    const todasFechas = [
      ...ventas.map(v => v.fecha),
      ...ordenes.map(o => o.fechaIngreso),
    ].sort((a, b) => b.getTime() - a.getTime())

    let frecuenciaPromedioDias: number | null = null
    if (todasFechas.length >= 2) {
      const diffs: number[] = []
      for (let i = 0; i < todasFechas.length - 1; i++) {
        diffs.push(
          Math.floor((todasFechas[i].getTime() - todasFechas[i + 1].getTime()) / (1000 * 60 * 60 * 24))
        )
      }
      frecuenciaPromedioDias = Math.round(diffs.reduce((s, d) => s + d, 0) / diffs.length)
    }

    // Categorías más compradas
    const categoriaCount: Record<string, number> = {}
    ventas.forEach(v => {
      v.productos.forEach(p => {
        const cat = p.producto?.categoria || 'OTROS'
        categoriaCount[cat] = (categoriaCount[cat] || 0) + p.cantidad
      })
      v.servicios.forEach(s => {
        const cat = s.servicio?.categoria || 'OTROS'
        categoriaCount[cat] = (categoriaCount[cat] || 0) + s.cantidad
      })
    })
    const categoriasFavoritas = Object.entries(categoriaCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([cat]) => cat)

    return NextResponse.json({
      cliente,
      metricas: {
        gastoTotal,
        totalVentas,
        totalOrdenes,
        cantidadVentas: ventas.length,
        cantidadOrdenes: ordenes.length,
        segmento,
        diasInactivo,
        frecuenciaPromedioDias,
        categoriasFavoritas,
        primeraVenta,
        ultimaActividad,
      },
      ventas,
      ordenes,
    })
  } catch (error) {
    console.error('Error al obtener perfil CRM:', error)
    return NextResponse.json({ error: 'Error al obtener perfil' }, { status: 500 })
  }
}
