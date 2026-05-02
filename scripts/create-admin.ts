import { prisma } from '../lib/prisma'
import bcrypt from 'bcryptjs'

async function main() {
  console.log('Creando usuario administrador...')

  const email = 'admin@autopartes.com'
  const password = 'admin123' // Cambiar esta contraseña en producción

  // Verificar si ya existe
  const existingUser = await prisma.usuario.findUnique({
    where: { email },
  })

  if (existingUser) {
    console.log('El usuario administrador ya existe')
    console.log(`Email: ${email}`)
    return
  }

  // Crear usuario administrador
  const passwordHash = await bcrypt.hash(password, 10)

  const admin = await prisma.usuario.create({
    data: {
      email,
      password: passwordHash,
      nombre: 'Administrador',
      apellido: 'Sistema',
      rol: 'ADMINISTRADOR',
      activo: true,
    },
  })

  console.log('✅ Usuario administrador creado exitosamente!')
  console.log(`Email: ${email}`)
  console.log(`Contraseña: ${password}`)
  console.log('\n⚠️  IMPORTANTE: Cambia esta contraseña después del primer inicio de sesión')
}

main()
  .catch((e) => {
    console.error('Error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
