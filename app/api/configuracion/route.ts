import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session || !session.empresaId) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    let config = await prisma.configuracionEmpresa.findUnique({
      where: { empresaId: session.empresaId },
    })

    // Si no existe configuración, crear una por defecto
    if (!config) {
      config = await prisma.configuracionEmpresa.create({
        data: {
          empresaId: session.empresaId,
          moneda: 'ARS',
          zonaHoraria: 'America/Argentina/Buenos_Aires',
          colorPrimario: '#007F92',
          colorSecundario: '#EE8600',
          porcentajeIva: 21.0,
          diasGarantia: 30,
          prefijoOrden: 'ORD',
          prefijoVenta: 'VTA',
        },
      })
    }

    // Incluir datos básicos de la empresa también
    const empresa = await prisma.empresa.findUnique({
      where: { id: session.empresaId },
      select: {
        id: true, nombre: true, razonSocial: true, ruc: true,
        telefono: true, email: true, direccion: true, ciudad: true, pais: true, logo: true,
      },
    })

    return NextResponse.json({ config, empresa })
  } catch (error) {
    console.error('Error al obtener configuración:', error)
    return NextResponse.json({ error: 'Error al obtener configuración' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getSession(request)
    if (!session || !session.empresaId) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    if (!['SUPER_ADMIN', 'ADMINISTRADOR', 'GERENTE'].includes(session.rol)) {
      return NextResponse.json({ error: 'No tenés permisos para modificar la configuración' }, { status: 403 })
    }

    const body = await request.json()
    const {
      // Config empresa
      tipoDocumento, regimen, moneda, zonaHoraria,
      logoUrl, colorPrimario, colorSecundario, nombreSistema,
      porcentajeIva, diasGarantia, prefijoOrden, prefijoVenta,
      // Datos empresa
      empresa: empresaData,
    } = body

    // Actualizar configuración
    const config = await prisma.configuracionEmpresa.upsert({
      where: { empresaId: session.empresaId },
      update: {
        tipoDocumento: tipoDocumento ?? undefined,
        regimen: regimen ?? undefined,
        moneda: moneda ?? undefined,
        zonaHoraria: zonaHoraria ?? undefined,
        logoUrl: logoUrl ?? undefined,
        colorPrimario: colorPrimario ?? undefined,
        colorSecundario: colorSecundario ?? undefined,
        nombreSistema: nombreSistema ?? undefined,
        porcentajeIva: porcentajeIva !== undefined ? parseFloat(porcentajeIva) : undefined,
        diasGarantia: diasGarantia !== undefined ? parseInt(diasGarantia) : undefined,
        prefijoOrden: prefijoOrden ?? undefined,
        prefijoVenta: prefijoVenta ?? undefined,
      },
      create: {
        empresaId: session.empresaId,
        tipoDocumento,
        regimen,
        moneda: moneda || 'ARS',
        zonaHoraria: zonaHoraria || 'America/Argentina/Buenos_Aires',
        logoUrl,
        colorPrimario: colorPrimario || '#007F92',
        colorSecundario: colorSecundario || '#EE8600',
        nombreSistema,
        porcentajeIva: porcentajeIva ? parseFloat(porcentajeIva) : 21.0,
        diasGarantia: diasGarantia ? parseInt(diasGarantia) : 30,
        prefijoOrden: prefijoOrden || 'ORD',
        prefijoVenta: prefijoVenta || 'VTA',
      },
    })

    // Si se enviaron datos de empresa, actualizarlos también
    if (empresaData) {
      await prisma.empresa.update({
        where: { id: session.empresaId },
        data: {
          nombre: empresaData.nombre ?? undefined,
          razonSocial: empresaData.razonSocial ?? undefined,
          ruc: empresaData.ruc ?? undefined,
          telefono: empresaData.telefono ?? undefined,
          email: empresaData.email?.toLowerCase() ?? undefined,
          direccion: empresaData.direccion ?? undefined,
          ciudad: empresaData.ciudad ?? undefined,
          pais: empresaData.pais ?? undefined,
          logo: empresaData.logo ?? undefined,
        },
      })
    }

    return NextResponse.json({ config, message: 'Configuración guardada correctamente' })
  } catch (error) {
    console.error('Error al guardar configuración:', error)
    return NextResponse.json({ error: 'Error al guardar configuración' }, { status: 500 })
  }
}
