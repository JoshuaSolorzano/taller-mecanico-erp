# TallerPro — Sistema ERP para Talleres Mecánicos

Sistema de gestión empresarial completo y **multi-tenant** para talleres mecánicos. Administra órdenes de trabajo, inventario, ventas, clientes, agenda, facturación y mucho más — todo desde una sola aplicación web moderna.

> Proyecto de portafolio desarrollado con Next.js 16, React 19, TypeScript, PostgreSQL y Prisma.

---

## Características Principales

### Multi-Empresa y Multi-Sucursal
- Arquitectura multi-tenant real: cada empresa tiene sus datos completamente aislados
- Soporte para múltiples sucursales por empresa
- Panel de Super Admin para gestionar todas las empresas
- Planes de suscripción (BASICO, PROFESIONAL, ENTERPRISE)
- Suspender/activar empresas con motivo registrado e impersonación de empresa

### Órdenes de Trabajo
- Ciclo de vida completo: `RECEPCIONADO → DIAGNÓSTICO → EN_PROCESO → COMPLETADO → ENTREGADO`
- Asignación de mecánicos responsables
- Registro de repuestos y servicios utilizados por orden
- Historial de cambios de estado con trazabilidad
- Alertas visuales de órdenes vencidas (banner + badge rojo)
- Descuento automático de inventario al marcar como entregada

### Punto de Venta (POS)
- Venta de autopartes y servicios desde un solo terminal
- Soporte para ventas sin cliente identificado
- Validación de stock en tiempo real antes de procesar
- Modal de pago con múltiples métodos
- Actualización automática de inventario al confirmar

### Inventario Avanzado
- Catálogo de autopartes con SKU, stock mínimo y precios de compra/venta
- Alertas de stock bajo en sidebar (badge rojo actualizado cada 5 min)
- Conteo físico masivo con ajuste de inventario
- Transferencias entre sucursales
- Movimientos de inventario auditados: `ENTRADA | SALIDA | AJUSTE | DEVOLUCION`
- Órdenes de compra a proveedores con recepción de mercancía

### Facturación y Ventas
- Emisión de facturas vinculadas a órdenes de trabajo (solo estado COMPLETADO o ENTREGADO)
- Gestión de estados de pago (PENDIENTE / PAGADO / PARCIAL)
- Anulación y devolución de ventas con restauración automática de stock
- Recibos imprimibles para órdenes y ventas
- Caja diaria / arqueo con detalle por método de pago

### CRM y Clientes
- Perfil 360° del cliente: métricas, vehículos, historial de ventas y órdenes
- Segmentación automática (VIP, Frecuente, Ocasional, Inactivo)
- Alertas de retención para clientes sin visita reciente

### Vehículos
- Registro completo (marca, modelo, año, placa, VIN, kilometraje, tipo de combustible)
- Historial de mantenimiento por vehículo
- Vinculación a clientes y órdenes de trabajo

### Agenda / Citas
- Calendario mensual visual (CSS puro, sin librerías externas)
- Estados: `PROGRAMADA | CONFIRMADA | REALIZADA | CANCELADA | NO_ASISTIO`
- Filtros por mecánico, fecha y estado
- Click en día del calendario pre-carga la fecha en el modal de creación

### Reportes y Análisis
- **Inventario:** valorización de stock, productos críticos
- **Kardex:** movimientos por autoparte con saldo acumulado
- **Ventas:** ingresos por período, productos más vendidos
- **Rentabilidad:** margen por orden y servicio
- **Proveedores:** compras y órdenes por proveedor
- **Mecánicos:** órdenes completadas, tasa de éxito, ingresos generados
- **Cuentas por Cobrar:** facturas y ventas pendientes agrupadas por cliente
- Exportación a **PDF** (window.print) y **Excel** (xlsx)

### Autenticación y Seguridad
- JWT almacenado en cookie HTTP-only (no accesible por JavaScript)
- Middleware de protección de rutas server-side
- Anti fuerza bruta: bloqueo de 15 min tras 5 intentos fallidos
- Recuperación de contraseña con token de un solo uso (expiración 1h)
- Cambio de contraseña con verificación del hash actual

### Roles y Permisos

| Rol | Acceso |
|-----|--------|
| `SUPER_ADMIN` | Todas las empresas del sistema |
| `ADMINISTRADOR` | Todo dentro de su empresa |
| `GERENTE` | Gestión operativa completa |
| `VENDEDOR` | POS, clientes, ventas |
| `MECANICO` | Órdenes asignadas, agenda |
| `ALMACENERO` | Inventario, autopartes, proveedores |
| `CAJERO` | Caja, ventas, facturas |

### Notificaciones y Auditoría
- Centro de notificaciones en tiempo real (polling cada 2 min)
- Notificaciones automáticas por eventos de negocio
- Log de auditoría completo: qué, quién, cuándo y desde dónde
- Trazabilidad total de todas las operaciones críticas

### UX / Interfaz
- Modo oscuro persistente (localStorage)
- Command palette (Ctrl+K) para navegación rápida por teclado
- Sistema de toasts para feedback no intrusivo
- AuthGuard con skeleton animado durante la carga de sesión
- Sidebar filtrado dinámicamente según el rol del usuario

---

## Stack Tecnológico

| Categoría | Tecnología |
|-----------|-----------|
| Framework | Next.js 16 (App Router) |
| UI | React 19 + TypeScript 5 |
| Estilos | Tailwind CSS 3 + Radix UI |
| Base de datos | PostgreSQL |
| ORM | Prisma 7 |
| Autenticación | Jose (JWT) + bcryptjs |
| Íconos | Lucide React |
| Exportación | xlsx (Excel) |

---

## Instalación y Configuración

### Requisitos previos

- Node.js v18 o superior
- PostgreSQL v14 o superior
- npm v9 o superior

### 1. Clonar el repositorio

```bash
git clone https://github.com/JoshuaSolorzano/taller-mecanico.git
cd taller-mecanico
npm install
```

### 2. Configurar variables de entorno

Crea un archivo `.env` en la raíz del proyecto:

```env
# Base de datos PostgreSQL
DATABASE_URL="postgresql://usuario:contraseña@localhost:5432/taller_mecanico"

# JWT — genera una cadena aleatoria larga y segura
JWT_SECRET="tu_clave_secreta_muy_larga_y_aleatoria_aqui"

# URL base de la aplicación
NEXT_PUBLIC_APP_URL="http://localhost:4001"
```

Para generar un `JWT_SECRET` seguro:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 3. Configurar la base de datos

```bash
# Crear las tablas en PostgreSQL
npm run db:push

# Poblar con datos iniciales (crea el usuario Super Admin)
npm run db:seed
```

### 4. Iniciar el servidor

```bash
npm run dev
```

Abre [http://localhost:4001](http://localhost:4001) en tu navegador.

---

## Credenciales de Prueba

Después de ejecutar el seed:

| Campo | Valor |
|-------|-------|
| Email | `superadmin@sistema.com` |
| Contraseña | `admin123` |
| Rol | Super Admin (acceso total) |

El wizard de **onboarding** te guiará para crear tu primera empresa, sucursal y usuarios adicionales.

---

## Estructura del Proyecto

```
taller_mecanico/
├── app/
│   ├── api/                    # Endpoints REST
│   │   ├── auth/               # Login, logout, recuperar contraseña
│   │   ├── autopartes/         # CRUD + stock bajo
│   │   ├── citas/              # CRUD agenda/citas
│   │   ├── clientes/           # CRUD + perfil CRM
│   │   ├── facturas/           # CRUD facturas
│   │   ├── mecanicos/          # CRUD mecánicos
│   │   ├── ordenes/            # CRUD órdenes de trabajo
│   │   ├── ordenes-compra/     # CRUD + recepción de mercancía
│   │   ├── proveedores/        # CRUD proveedores
│   │   ├── reportes/           # Endpoints de reportes y análisis
│   │   ├── servicios/          # CRUD servicios
│   │   ├── ventas/             # CRUD + devoluciones/anulaciones
│   │   └── ...
│   ├── auditoria/              # Módulo auditoría
│   ├── caja/                   # Arqueo de caja diario
│   ├── citas/                  # Agenda y calendario
│   ├── clientes/               # Gestión de clientes
│   ├── crm/                    # CRM y perfiles 360°
│   ├── facturas/               # Facturación
│   ├── inventario/             # Inventario avanzado
│   ├── mecanicos/              # Gestión de mecánicos
│   ├── onboarding/             # Wizard de configuración inicial
│   ├── ordenes/                # Órdenes de trabajo
│   ├── ordenes-compra/         # Órdenes de compra
│   ├── pos/                    # Punto de venta
│   ├── proveedores/            # Proveedores
│   ├── reportes/               # Reportes y análisis
│   ├── servicios/              # Catálogo de servicios
│   ├── sucursales/             # Gestión de sucursales
│   ├── super-admin/            # Panel Super Admin
│   ├── usuarios/               # Gestión de usuarios
│   └── vehiculos/              # Registro de vehículos
├── components/
│   ├── auth/                   # AuthGuard con skeleton animado
│   ├── layout/                 # Sidebar, navbar
│   └── ui/                     # Componentes reutilizables (toast, badge, etc.)
├── contexts/                   # SessionContext (React)
├── hooks/                      # useDarkMode, useToast
├── lib/                        # Utilidades del servidor
│   ├── auth.ts                 # JWT helpers
│   ├── auditoria.ts            # Registro de auditoría
│   ├── checkRole.ts            # Validación de roles en endpoints
│   ├── exportExcel.ts          # Exportación a Excel
│   ├── getSession.ts           # Lectura de cookie JWT
│   ├── notificaciones.ts       # Sistema de notificaciones
│   └── pagination.ts           # Paginación de endpoints
├── prisma/
│   ├── schema.prisma           # 25+ modelos de base de datos
│   └── seed.ts                 # Datos iniciales
└── middleware.ts               # Protección de rutas server-side
```

---

## Modelos de Base de Datos

El sistema cuenta con **25+ modelos** organizados por dominio:

- **Multi-tenant:** `Empresa`, `Sucursal`, `ConfiguracionEmpresa`
- **Usuarios:** `Usuario` (7 roles), `IntentosLogin`
- **Clientes y Vehículos:** `Cliente`, `Vehiculo`, `HistorialMantenimiento`
- **Inventario:** `AutoParte`, `MovimientoInventario`
- **Proveedores:** `Proveedor`, `OrdenCompra`, `OrdenCompraItem`
- **Operaciones:** `Orden`, `OrdenAutoParte`, `OrdenServicio`, `HistorialOrden`, `Mecanico`
- **Servicios:** `Servicio`
- **Comercial:** `Venta`, `VentaProducto`, `VentaServicio`, `Factura`
- **CRM:** `Cita`
- **Sistema:** `Notificacion`, `AuditoriaLog`

---

## Scripts Disponibles

```bash
npm run dev          # Servidor de desarrollo (puerto 4001)
npm run build        # Build de producción
npm run start        # Servidor de producción (puerto 4001)
npm run lint         # Verificar errores de linting

npm run db:push      # Sincronizar schema con la base de datos
npm run db:seed      # Poblar la base de datos con datos iniciales
npm run db:studio    # Abrir Prisma Studio (explorador visual de BD)
npm run db:check     # Verificar conexión a la base de datos
```

---

## Flujos de Negocio Principales

1. **Recepción → Entrega:** El cliente llega, se registra la orden de trabajo, se diagnostica, se asignan mecánicos y repuestos, se completa y se entrega. El inventario se descuenta automáticamente al entregar.

2. **Venta directa (POS):** El vendedor busca productos/servicios, los agrega al carrito, valida stock, procesa el pago y genera el comprobante.

3. **Reposición de stock:** Se crea una orden de compra al proveedor, se recibe la mercancía y el stock se actualiza quedando registrado en el kardex.

4. **Facturación:** Desde una orden completada o entregada se emite la factura y se gestiona el cobro hasta marcarla como pagada.

5. **Reportes:** El gerente accede a reportes de rentabilidad, rendimiento de mecánicos, cuentas por cobrar y más, con opción de exportar a Excel o PDF.

---

## Contribuciones

Las contribuciones son bienvenidas. Por favor:

1. Haz fork del repositorio
2. Crea una rama: `git checkout -b feature/nueva-funcionalidad`
3. Haz commit de tus cambios: `git commit -m 'feat: agrega nueva funcionalidad'`
4. Sube tu rama: `git push origin feature/nueva-funcionalidad`
5. Abre un Pull Request

---

## Licencia

Este proyecto está bajo la licencia **MIT**. Puedes usarlo, modificarlo y distribuirlo libremente.

---

## Autor

Desarrollado por **[Tu Nombre]** — proyecto de portafolio profesional.

- GitHub: [@JoshuaSolorzano](https://github.com/JoshuaSolorzano)

---

*Si este proyecto te fue útil, considera darle una estrella en GitHub.*
