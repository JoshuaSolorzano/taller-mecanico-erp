import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Iniciando seed de datos...')

  // Crear un SUPER_ADMIN
  const passwordHash = await bcrypt.hash('admin123', 10)

  const superAdmin = await prisma.usuario.upsert({
    where: { email: 'superadmin@sistema.com' },
    update: {},
    create: {
      email: 'superadmin@sistema.com',
      password: passwordHash,
      nombre: 'Super',
      apellido: 'Admin',
      rol: 'SUPER_ADMIN',
      activo: true,
    },
  })

  console.log('Super Admin creado:', superAdmin.email)
  console.log('Seed completado exitosamente!')
  console.log('')
  console.log('Para crear una empresa, usa el flujo de onboarding en /onboarding')
}

main()
  .catch((e) => {
    console.error('Error en seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
