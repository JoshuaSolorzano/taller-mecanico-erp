import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET - Obtener todas las empresas
export async function GET(request: NextRequest) {
  try {
    const empresas = await prisma.empresa.findMany({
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
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            sucursales: true,
            usuarios: true,
            clientes: true,
            ordenes: true,
            ventas: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(empresas)
  } catch (error) {
    console.error('Error al obtener empresas:', error)
    return NextResponse.json(
      { error: 'Error al obtener empresas' },
      { status: 500 }
    )
  }
}

// POST - Crear nueva empresa
export async function POST(request: NextRequest) {
  try {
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
    } = body

    // Validaciones
    if (!nombre) {
      return NextResponse.json(
        { error: 'El nombre de la empresa es requerido' },
        { status: 400 }
      )
    }

    // Verificar si el RUC ya existe (si se proporciona)
    if (ruc) {
      const existingEmpresa = await prisma.empresa.findUnique({
        where: { ruc },
      })

      if (existingEmpresa) {
        return NextResponse.json(
          { error: 'Ya existe una empresa con este RUC' },
          { status: 409 }
        )
      }
    }

    // Crear empresa
    const empresa = await prisma.empresa.create({
      data: {
        nombre,
        razonSocial,
        ruc,
        telefono,
        email: email?.toLowerCase(),
        direccion,
        ciudad,
        pais: pais || 'Perú',
        logo,
        activo: true,
      },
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
        createdAt: true,
        updatedAt: true,
      },
    })

    return NextResponse.json(empresa, { status: 201 })
  } catch (error: any) {
    console.error('Error al crear empresa:', error)

    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Ya existe una empresa con estos datos' },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: 'Error al crear empresa' },
      { status: 500 }
    )
  }
}
