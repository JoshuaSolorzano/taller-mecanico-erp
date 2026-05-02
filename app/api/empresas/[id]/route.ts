import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/getSession'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession(request)
    if (!session || session.rol !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Acceso restringido' }, { status: 403 })
    }

    const { id } = await params
    const empresa = await prisma.empresa.findUnique({
      where: { id },
      select: {
        id: true,
        nombre: true,
        razonSocial: true,
        ruc: true,
        telefono: true,
        email: true,
        direccion: true,
        ciudad: true,
        pais: true,
        logo: true,
        activo: true,
        estado: true,
        plan: true,
        motivoSuspension: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            sucursales: true,
            usuarios: true,
            clientes: true,
            vehiculos: true,
            proveedores: true,
            autopartes: true,
            servicios: true,
            ordenes: true,
            facturas: true,
            ventas: true,
            ordenesCompra: true,
            movimientos: true,
            mecanicos: true,
          },
        },
      },
    })

    if (!empresa) {
      return NextResponse.json(
        { error: 'Empresa no encontrada' },
        { status: 404 }
      )
    }

    return NextResponse.json(empresa)
  } catch (error) {
    console.error('Error al obtener empresa:', error)
    return NextResponse.json(
      { error: 'Error al obtener empresa' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession(request)
    if (!session || session.rol !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Acceso restringido' }, { status: 403 })
    }

    const { id } = await params
    const body = await request.json()
    const {
      nombre,
      razonSocial,
      ruc,
      telefono,
      email,
      direccion,
      ciudad,
      pais,
      logo,
      activo,
      estado,
      plan,
      motivoSuspension,
    } = body

    const dataToUpdate: any = {
      nombre,
      razonSocial,
      ruc,
      telefono,
      email: email?.toLowerCase(),
      direccion,
      ciudad,
      pais,
      logo,
      activo,
      estado,
      plan,
      motivoSuspension,
    }

    Object.keys(dataToUpdate).forEach((key) => {
      if (dataToUpdate[key] === undefined) {
        delete dataToUpdate[key]
      }
    })

    const empresa = await prisma.empresa.update({
      where: { id },
      data: dataToUpdate,
      select: {
        id: true,
        nombre: true,
        razonSocial: true,
        ruc: true,
        telefono: true,
        email: true,
        direccion: true,
        ciudad: true,
        pais: true,
        logo: true,
        activo: true,
        estado: true,
        plan: true,
        motivoSuspension: true,
        updatedAt: true,
      },
    })

    return NextResponse.json(empresa)
  } catch (error: any) {
    console.error('Error al actualizar empresa:', error)

    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Empresa no encontrada' },
        { status: 404 }
      )
    }

    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Ya existe una empresa con estos datos' },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: 'Error al actualizar empresa' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession(request)
    if (!session || session.rol !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Acceso restringido' }, { status: 403 })
    }

    const { id } = await params
    const empresa = await prisma.empresa.update({
      where: { id },
      data: { activo: false },
      select: {
        id: true,
        nombre: true,
        activo: true,
      },
    })

    return NextResponse.json(empresa)
  } catch (error: any) {
    console.error('Error al eliminar empresa:', error)

    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Empresa no encontrada' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: 'Error al eliminar empresa' },
      { status: 500 }
    )
  }
}
