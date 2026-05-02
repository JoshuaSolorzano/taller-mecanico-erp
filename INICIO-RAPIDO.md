# Inicio Rápido - Sistema de Autopartes

Esta guía te ayudará a poner en marcha el sistema en 5 minutos.

## Prerrequisitos

- Node.js 18+ instalado
- PostgreSQL instalado y ejecutándose
- Git (opcional)

## Pasos de Instalación Rápida

### 1. Instalar dependencias
```bash
npm install
```

### 2. Configurar base de datos

Edita el archivo `.env` y configura tu conexión a PostgreSQL:

```env
DATABASE_URL="postgresql://usuario:contraseña@localhost:5432/nombre_base_datos?schema=public"
```

Ejemplo con valores por defecto de PostgreSQL:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/autopartes_db?schema=public"
```

### 3. Crear la base de datos

Desde tu terminal de PostgreSQL o pgAdmin, ejecuta:
```sql
CREATE DATABASE autopartes_db;
```

### 4. Configurar las tablas

```bash
npx prisma generate
npm run db:push
```

### 5. (Opcional) Agregar datos de ejemplo

```bash
npm run db:seed
```

Esto creará:
- 2 clientes
- 2 vehículos
- 5 autopartes
- 1 orden de trabajo

### 6. Iniciar el servidor

```bash
npm run dev
```

### 7. Abrir en el navegador

Navega a: [http://localhost:3000](http://localhost:3000)

## Comandos Útiles

```bash
# Iniciar en modo desarrollo
npm run dev

# Ver/editar datos en la base de datos
npm run db:studio

# Resetear y recrear la base de datos
npm run db:push -- --force-reset

# Agregar datos de ejemplo nuevamente
npm run db:seed
```

## Estructura de Navegación

Una vez iniciado el sistema, verás 4 secciones principales:

1. **Inventario de Autopartes** - Gestiona tu stock de repuestos
2. **Órdenes de Trabajo** - Crea y administra órdenes de reparación
3. **Clientes** - Administra la información de tus clientes
4. **Vehículos** - Registra los vehículos de tus clientes

## Flujo de Trabajo Recomendado

1. Primero agrega **Clientes**
2. Luego registra sus **Vehículos**
3. Agrega **Autopartes** al inventario
4. Finalmente crea **Órdenes de Trabajo** combinando todo lo anterior

## Solución de Problemas Comunes

### Error: "Can't reach database server"
- Verifica que PostgreSQL esté ejecutándose
- Confirma que la URL de conexión en `.env` sea correcta
- Verifica el usuario y contraseña

### Error: "Database does not exist"
- Asegúrate de haber creado la base de datos con `CREATE DATABASE autopartes_db;`

### Página en blanco o error 404
- Verifica que el servidor esté corriendo con `npm run dev`
- Revisa la consola en busca de errores

### Error al crear orden: "Record not found"
- Asegúrate de tener al menos un cliente y un vehículo registrados antes de crear una orden

## Próximos Pasos

Consulta el [README.md](./README.md) completo para información más detallada sobre:
- Estructura del proyecto
- Modelos de base de datos
- API routes disponibles
- Características avanzadas

## Soporte

Si encuentras problemas, revisa:
1. Los logs en la consola del navegador (F12)
2. Los logs del servidor en tu terminal
3. La documentación de [Next.js](https://nextjs.org/docs) y [Prisma](https://www.prisma.io/docs)
