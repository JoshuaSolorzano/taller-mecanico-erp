import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const fechaDesde = searchParams.get('fechaDesde')
    const fechaHasta = searchParams.get('fechaHasta')
    const sucursalId = searchParams.get('sucursalId')

    const empresaFilter: any = {}
    if (session.empresaId) empresaFilter.empresaId = session.empresaId

    const fechaFilter: any = {}
    if (fechaDesde) fechaFilter.gte = new Date(fechaDesde)
    if (fechaHasta) {
      const hasta = new Date(fechaHasta)
      hasta.setHours(23, 59, 59, 999)
      fechaFilter.lte = hasta
    }

    // Obtener mecánicos activos de la empresa
    const mecanicos = await prisma.mecanico.findMany({
      where: { activo: true, ...empresaFilter },
      select: { id: true, nombre: true, apellido: true, especialidad: true },
    })

    // Para cada mecánico, obtener métricas de órdenes
    const data = await Promise.all(
      mecanicos.map(async (mec) => {
        const ordenesWhere: any = {
          mecanicoId: mec.id,
          ...empresaFilter,
          ...(sucursalId ? { sucursalId } : {}),
          ...(Object.keys(fechaFilter).length > 0 ? { createdAt: fechaFilter } : {}),
        }

        const [totalOrdenes, ordenesCompletadas, ordenesEnProceso, totalesAgr] = await Promise.all([
          prisma.orden.count({ where: ordenesWhere }),
          prisma.orden.count({ where: { ...ordenesWhere, estado: { in: ['COMPLETADO', 'ENTREGADO'] } } }),
          prisma.orden.count({ where: { ...ordenesWhere, estado: { in: ['EN_PROCESO', 'EN_DIAGNOSTICO', 'APROBADO', 'EN_ESPERA_REPUESTOS'] } } }),
          prisma.orden.aggregate({
            where: { ...ordenesWhere, estado: { in: ['COMPLETADO', 'ENTREGADO'] } },
            _sum: { total: true },
            _avg: { total: true },
          }),
        ])

        // Tiempo promedio de completado (días)
        const ordenesConFechas = await prisma.orden.findMany({
          where: { ...ordenesWhere, estado: { in: ['COMPLETADO', 'ENTREGADO'] }, fechaCompletada: { not: null } },
          select: { createdAt: true, fechaCompletada: true },
        })
        const tiempoPromedio = ordenesConFechas.length > 0
          ? ordenesConFechas.reduce((sum, o) => {
              const dias = (new Date(o.fechaCompletada!).getTime() - new Date(o.createdAt).getTime()) / (1000 * 60 * 60 * 24)
              return sum + dias
            }, 0) / ordenesConFechas.length
          : 0

        const tasaCompletado = totalOrdenes > 0 ? Math.round((ordenesCompletadas / totalOrdenes) * 100) : 0

        return {
          id: mec.id,
          nombre: mec.nombre,
          apellido: mec.apellido,
          especialidad: mec.especialidad,
          totalOrdenes,
          ordenesCompletadas,
          ordenesEnProceso,
          tasaCompletado,
          totalFacturado: totalesAgr._sum.total || 0,
          promedioOrden: totalesAgr._avg.total || 0,
          tiempoPromedioCompletado: Math.round(tiempoPromedio * 10) / 10,
        }
      })
    )

    // Ordenar por total facturado desc
    data.sort((a, b) => b.totalFacturado - a.totalFacturado)

    return NextResponse.json(data)
  } catch (error) {
    console.error('Error al obtener reporte de mecánicos:', error)
    return NextResponse.json({ error: 'Error al obtener reporte de mecánicos' }, { status: 500 })
  }
}
