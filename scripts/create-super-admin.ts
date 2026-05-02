import { prisma } from '../lib/prisma'
import bcrypt from 'bcryptjs'

async function main() {
  console.log('Creando usuario Super Administrador...')

  const email = 'superadmin@sistema.com'
  const password = 'superadmin123' // Cambiar esta contraseña en producción

  // Verificar si ya existe
  const existingUser = await prisma.usuario.findUnique({
    where: { email },
  })

  if (existingUser) {
    console.log('El usuario Super Administrador ya existe')
    console.log(`Email: ${email}`)
    console.log(`Rol: ${existingUser.rol}`)
    return
  }

  // Crear usuario Super Administrador
  const passwordHash = await bcrypt.hash(password, 10)

  const superAdmin = await prisma.usuario.create({
    data: {
      email,
      password: passwordHash,
      nombre: 'Super',
      apellido: 'Administrador',
      rol: 'SUPER_ADMIN',
      activo: true,
      // Super admin no necesita empresaId ni sucursalId
    },
  })

  console.log('✅ Usuario Super Administrador creado exitosamente!')
  console.log(`Email: ${email}`)
  console.log(`Contraseña: ${password}`)
  console.log(`Rol: ${superAdmin.rol}`)
  console.log('\n⚠️  IMPORTANTE: Cambia esta contraseña después del primer inicio de sesión')
  console.log('\nEl Super Administrador puede:')
  console.log('- Crear y gestionar múltiples empresas')
  console.log('- Ver todas las sucursales de todas las empresas')
  console.log('- Administrar usuarios globales')
  console.log('- Acceder a reportes consolidados')
}

main()
  .catch((e) => {
    console.error('Error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
