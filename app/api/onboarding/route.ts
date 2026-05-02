import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      empresa: { nombre, razonSocial, ruc, telefono, email, direccion, ciudad, pais },
      sucursal: { nombre: sucNombre, direccion: sucDireccion, ciudad: sucCiudad, telefono: sucTelefono },
      admin: { nombre: adminNombre, apellido: adminApellido, email: adminEmail, password: adminPassword },
    } = body

    // Validaciones
    if (!nombre || !adminEmail || !adminPassword || !adminNombre || !adminApellido || !sucNombre) {
      return NextResponse.json(
        { error: 'Faltan campos requeridos: nombre de empresa, datos de sucursal y administrador' },
        { status: 400 }
      )
    }

    if (adminPassword.length < 6) {
      return NextResponse.json(
        { error: 'La contraseña debe tener al menos 6 caracteres' },
        { status: 400 }
      )
    }

    // Verificar que el email del admin no exista
    const emailExistente = await prisma.usuario.findUnique({
      where: { email: adminEmail.toLowerCase() },
    })

    if (emailExistente) {
      return NextResponse.json(
        { error: 'Ya existe un usuario con ese email' },
        { status: 409 }
      )
    }

    const passwordHash = await bcrypt.hash(adminPassword, 10)

    // Crear empresa, sucursal y usuario admin en una transacción
    const resultado = await prisma.$transaction(async (tx) => {
      const empresaCreada = await tx.empresa.create({
        data: {
          nombre,
          razonSocial: razonSocial || null,
          ruc: ruc || null,
          telefono: telefono || null,
          email: email?.toLowerCase() || null,
          direccion: direccion || null,
          ciudad: ciudad || null,
          pais: pais || 'Argentina',
          activo: true,
        },
      })

      // Generar código de sucursal automático
      const codigoSucursal = `${nombre.substring(0, 3).toUpperCase()}-001`

      const sucursalCreada = await tx.sucursal.create({
        data: {
          codigo: codigoSucursal,
          nombre: sucNombre,
          direccion: sucDireccion || null,
          ciudad: sucCiudad || null,
          telefono: sucTelefono || null,
          esPrincipal: true,
          empresaId: empresaCreada.id,
          pais: pais || 'Argentina',
        },
      })

      const usuarioCreado = await tx.usuario.create({
        data: {
          email: adminEmail.toLowerCase(),
          password: passwordHash,
          nombre: adminNombre,
          apellido: adminApellido,
          rol: 'ADMINISTRADOR',
          empresaId: empresaCreada.id,
          sucursalId: sucursalCreada.id,
          activo: true,
        },
        select: {
          id: true,
          email: true,
          nombre: true,
          apellido: true,
          rol: true,
          empresaId: true,
          sucursalId: true,
        },
      })

      // Crear configuración por defecto para la empresa
      await tx.configuracionEmpresa.create({
        data: {
          empresaId: empresaCreada.id,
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

      return { empresa: empresaCreada, sucursal: sucursalCreada, usuario: usuarioCreado }
    })

    return NextResponse.json({
      message: 'Empresa registrada exitosamente',
      ...resultado,
    }, { status: 201 })
  } catch (error: any) {
    console.error('Error en onboarding:', error)

    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Ya existe una empresa o usuario con esos datos' },
        { status: 409 }
      )
    }

    return NextResponse.json({ error: 'Error al registrar la empresa' }, { status: 500 })
  }
}
