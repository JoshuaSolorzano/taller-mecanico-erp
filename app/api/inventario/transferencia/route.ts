import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

// POST /api/inventario/transferencia
// Body: { autoParteId, cantidadTransferir, sucursalOrigenId, sucursalDestinoId, motivo? }
// Transfiere stock de una sucursal a otra creando registros duplicados del autoparte

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session || !session.empresaId) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const { autoParteId, cantidadTransferir, sucursalOrigenId, sucursalDestinoId, motivo } = body

    if (!autoParteId || !cantidadTransferir || !sucursalOrigenId || !sucursalDestinoId) {
      return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 })
    }

    if (sucursalOrigenId === sucursalDestinoId) {
      return NextResponse.json({ error: 'La sucursal origen y destino no pueden ser la misma' }, { status: 400 })
    }

    const cantidad = parseInt(cantidadTransferir)
    if (cantidad <= 0) {
      return NextResponse.json({ error: 'La cantidad debe ser mayor a 0' }, { status: 400 })
    }

    const referencia = `TRANS-${Date.now()}`
    const usuario = `${session.nombre} ${session.apellido}`
    const motivoFinal = motivo || `Transferencia de sucursal`

    const resultado = await prisma.$transaction(async (tx) => {
      // Verificar sucursales pertenecen a la empresa
      const [sucursalOrigen, sucursalDestino] = await Promise.all([
        tx.sucursal.findFirst({ where: { id: sucursalOrigenId, empresaId: session.empresaId! } }),
        tx.sucursal.findFirst({ where: { id: sucursalDestinoId, empresaId: session.empresaId! } }),
      ])

      if (!sucursalOrigen) throw new Error('Sucursal origen no encontrada')
      if (!sucursalDestino) throw new Error('Sucursal destino no encontrada')

      // Buscar autoparte en la sucursal origen
      const autoparteOrigen = await tx.autoParte.findFirst({
        where: { id: autoParteId, empresaId: session.empresaId!, sucursalId: sucursalOrigenId },
      })

      if (!autoparteOrigen) {
        throw new Error('Autoparte no encontrada en la sucursal origen')
      }

      if (autoparteOrigen.cantidad < cantidad) {
        throw new Error(`Stock insuficiente. Disponible: ${autoparteOrigen.cantidad}`)
      }

      // Descontar del origen
      await tx.autoParte.update({
        where: { id: autoParteId },
        data: { cantidad: { decrement: cantidad } },
      })

      // Registrar salida del origen
      await tx.movimientoInventario.create({
        data: {
          autoParteId,
          empresaId: session.empresaId!,
          sucursalId: sucursalOrigenId,
          tipo: 'SALIDA',
          cantidad,
          cantidadAnterior: autoparteOrigen.cantidad,
          cantidadNueva: autoparteOrigen.cantidad - cantidad,
          motivo: `${motivoFinal} → ${sucursalDestino.nombre}`,
          referencia,
          tipoReferencia: 'TRANSFERENCIA',
          usuario,
        },
      })

      // Buscar si existe el mismo autoparte en destino (mismo código + empresa + sucursalDestino)
      const autoparteDestino = await tx.autoParte.findFirst({
        where: {
          codigo: autoparteOrigen.codigo,
          empresaId: session.empresaId!,
          sucursalId: sucursalDestinoId,
        },
      })

      let autoparteDestinoId: string
      let cantidadDestinoAnterior: number

      if (autoparteDestino) {
        // Existe: incrementar stock
        cantidadDestinoAnterior = autoparteDestino.cantidad
        await tx.autoParte.update({
          where: { id: autoparteDestino.id },
          data: { cantidad: { increment: cantidad } },
        })
        autoparteDestinoId = autoparteDestino.id
      } else {
        // No existe: crear copia en destino
        cantidadDestinoAnterior = 0
        const nuevo = await tx.autoParte.create({
          data: {
            codigo: autoparteOrigen.codigo,
            nombre: autoparteOrigen.nombre,
            descripcion: autoparteOrigen.descripcion,
            categoria: autoparteOrigen.categoria,
            marca: autoparteOrigen.marca,
            modelo: autoparteOrigen.modelo,
            estadoParte: autoparteOrigen.estadoParte,
            cantidad,
            stockMinimo: autoparteOrigen.stockMinimo,
            precioCompra: autoparteOrigen.precioCompra,
            precioVenta: autoparteOrigen.precioVenta,
            ubicacion: autoparteOrigen.ubicacion,
            proveedorId: autoparteOrigen.proveedorId,
            empresaId: session.empresaId!,
            sucursalId: sucursalDestinoId,
          },
        })
        autoparteDestinoId = nuevo.id
      }

      // Registrar entrada en destino
      await tx.movimientoInventario.create({
        data: {
          autoParteId: autoparteDestinoId,
          empresaId: session.empresaId!,
          sucursalId: sucursalDestinoId,
          tipo: 'ENTRADA',
          cantidad,
          cantidadAnterior: cantidadDestinoAnterior,
          cantidadNueva: cantidadDestinoAnterior + cantidad,
          motivo: `${motivoFinal} ← ${sucursalOrigen.nombre}`,
          referencia,
          tipoReferencia: 'TRANSFERENCIA',
          usuario,
        },
      })

      return {
        referencia,
        origen: { sucursal: sucursalOrigen.nombre, cantidadAnterior: autoparteOrigen.cantidad, cantidadNueva: autoparteOrigen.cantidad - cantidad },
        destino: { sucursal: sucursalDestino.nombre, cantidadAnterior: cantidadDestinoAnterior, cantidadNueva: cantidadDestinoAnterior + cantidad },
        cantidad,
        autoparte: { codigo: autoparteOrigen.codigo, nombre: autoparteOrigen.nombre },
      }
    })

    return NextResponse.json(resultado, { status: 201 })
  } catch (error: any) {
    console.error('Error al transferir inventario:', error)
    return NextResponse.json({ error: error.message || 'Error al transferir inventario' }, { status: 500 })
  }
}
