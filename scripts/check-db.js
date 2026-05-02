const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function checkConnection() {
  console.log('🔍 Verificando conexión a la base de datos...\n')

  try {
    await prisma.$connect()
    console.log('✅ Conexión exitosa a PostgreSQL')

    const clientCount = await prisma.cliente.count()
    const vehiculoCount = await prisma.vehiculo.count()
    const autoparteCount = await prisma.autoParte.count()
    const ordenCount = await prisma.orden.count()

    console.log('\n📊 Estadísticas de la base de datos:')
    console.log(`   Clientes: ${clientCount}`)
    console.log(`   Vehículos: ${vehiculoCount}`)
    console.log(`   Autopartes: ${autoparteCount}`)
    console.log(`   Órdenes: ${ordenCount}`)

    console.log('\n✅ Todo está funcionando correctamente!')
    console.log('   Puedes ejecutar: npm run dev')

  } catch (error) {
    console.error('❌ Error al conectar con la base de datos:\n')

    if (error.code === 'P1001') {
      console.error('   PostgreSQL no está ejecutándose o no es accesible.')
      console.error('   Verifica que PostgreSQL esté corriendo en tu sistema.')
    } else if (error.code === 'P1003') {
      console.error('   La base de datos no existe.')
      console.error('   Ejecuta: CREATE DATABASE autopartes_db; en PostgreSQL')
    } else if (error.code === 'P2021') {
      console.error('   Las tablas no existen en la base de datos.')
      console.error('   Ejecuta: npm run db:push')
    } else {
      console.error('   Error:', error.message)
    }

    console.error('\n📝 Pasos para solucionar:')
    console.error('   1. Verifica que PostgreSQL esté ejecutándose')
    console.error('   2. Confirma la configuración en el archivo .env')
    console.error('   3. Crea la base de datos: CREATE DATABASE autopartes_db;')
    console.error('   4. Ejecuta las migraciones: npm run db:push')

    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

checkConnection()
