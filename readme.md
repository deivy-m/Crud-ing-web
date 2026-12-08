# BarberManager — Gestión MVC, Reservas, Dashboard y Motor de Precios Dinámicos (Core)

Aplicación web desarrollada bajo la arquitectura **MVC (Modelo-Vista-Controlador)** con **Node.js, Express 5, EJS y MongoDB Atlas**.

El sistema integra un **Módulo de Administración** (con **Dashboard de Estadísticas**, gestión de citas y CRUDs), un **Módulo de Clientes** para reservas en línea, y un **Core: Motor de Precios Dinámicos (Dynamic Pricing Engine)** con validaciones estrictas en backend y referencias foráneas mediante selectores dinámicos.

---

## Video Explicativo

- **Enlace del Video:** [https://youtu.be/qkOvlmiQH5E](https://youtu.be/qkOvlmiQH5E)

---

## ¿Cómo Funciona el Sistema?

### 1. Core: Motor de Precios Dinámicos (`utils/pricing.js`)
Tanto el cotizador del administrador (`/pricing`) como las reservas del cliente (`/cliente/reservar`) utilizan la misma función `calcularPrecio()`, que calcula la tarifa final en tiempo real según:
1. **Precio Base del Servicio:** Definido en **Servicios** (`/services`).
2. **Nivel del Barbero:** Definido en **Barberos** (`/barbers`): *Junior* (`0%`), *Senior* (`+15%`) y *Master* (`+30%`).
3. **Franja Horaria y Día (atención de 10:00 AM a 8:00 PM en bloques de 30 min):**
   - **Hora Pico (+20%):** Cualquier día de 4:00 PM a 8:00 PM, o fines de semana (Vie–Dom) desde las 2:00 PM.
   - **Hora Valle (-15%):** Lunes a Miércoles de 10:00 AM a 12:30 PM.
   - **Horario Regular (0%):** Resto de horarios.
4. **Temporada Especial:** Definida en **Temporadas** (`/seasons`) con su factor de recargo o descuento.

> **Fórmula del Core:**  
> $$PrecioFinal = PrecioBase \times (1 + FactorBarbero) \times (1 + FactorHorario) \times (1 + FactorTemporada)$$

### 2. Dashboard de Estadísticas para el Administrador (`/dashboard`)
Al iniciar sesión con credenciales de administrador, el sistema redirige directamente al panel de estadísticas, donde se visualiza en tiempo real:
- **KPIs Financieros y Operativos:** Ganancias totales (citas completadas), ganancia neta del local (descontando comisiones), ingresos proyectados en agenda (citas pendientes y confirmadas) y ticket promedio.
- **Barberos Disponibles — Desempeño y Comisiones:** Rendimiento individual de cada barbero activo con su porcentaje de comisión según categoría (`Junior`: 40%, `Senior`: 50%, `Master`: 60%), citas completadas, citas en agenda, total generado, comisión a pagar y neto para el local.
- **Agenda Próxima:** Listado cronológico de citas pendientes y confirmadas.
- **Servicios Más Solicitados:** Ranking de demanda e ingresos por servicio, junto al resumen global de citas por estado.

### 3. Módulo de Clientes (`/cliente`)
- Catálogo de servicios y barberos activos (`/cliente`).
- Reserva en línea (`/cliente/reservar`) con consulta de disponibilidad, vista previa del precio dinámico y validaciones en backend:
  - Sin fechas pasadas ni horas ya transcurridas en el día actual (zona horaria `America/Guayaquil`).
  - Prevención de choques de horario según la duración del servicio (`inicioMin`–`finMin`).
  - Límite de una cita activa por cliente hasta que se complete o se cancele.
  - Recálculo obligatorio del precio en el servidor.
- Historial y cancelación de citas propias (`/cliente/mis-citas`).

---

## Requerimientos Clave Cumplidos

### 1. Validación en Back-End de Dato Sensible (Cédula Ecuatoriana)
- **Archivo:** `controllers/barberController.js` (función `validarCedulaEcuatoriana`)
- **Validación:** Implementa en servidor el algoritmo oficial de **módulo 10 del Registro Civil del Ecuador** (10 dígitos, provincia `01–24` o `30`, tercer dígito `< 6`, coeficientes `[2,1,2,1,2,1,2,1,2]` y dígito verificador) + unicidad en MongoDB.

### 2. Referencias Foráneas mediante Dropdowns y `.populate()`
- **PricingRule → Season:** `views/pricing-rules/create.ejs` carga temporadas activas en un `<select>` y lista con `.populate('temporada')`.
- **Appointment → User, Barber, Service:** `views/client/reservar.ejs` selecciona servicio y barbero desde dropdowns poblados desde MongoDB y resuelve las referencias con `.populate()`.

### 3. Control de Acceso por Roles (`middleware/roleMiddleware.js`)
- El registro público crea siempre usuarios con rol `cliente`.
- `soloAdmin` protege todas las rutas administrativas (`/dashboard`, `/services`, `/barbers`, `/seasons`, `/pricing-rules`, `/pricing`, `/appointments`).
- `soloCliente` protege el módulo `/cliente/*`.

---

## Arquitectura del Proyecto (MVC)

```
barber-manager/
├── config/
│   └── db.js                        # Conexión a MongoDB Atlas con Mongoose
├── controllers/
│   ├── appointmentController.js     # Gestión de estados de citas (Admin)
│   ├── authController.js            # Login, Registro (cliente) y Logout
│   ├── barberController.js          # CRUD Barberos + Validación Back-End de Cédula
│   ├── clientController.js          # Catálogo, reservas sin choques y mis citas
│   ├── dashboardController.js       # Estadísticas, ganancias, comisiones y agenda
│   ├── pricingController.js         # Cotizador del Core (Admin)
│   ├── pricingRuleController.js     # CRUD Reglas de Precio con Dropdown foráneo
│   ├── seasonController.js          # CRUD Temporadas con validación de fechas
│   └── serviceController.js         # CRUD de Servicios de barbería
├── middleware/
│   ├── authMiddleware.js            # Verificación de sesión activa
│   └── roleMiddleware.js            # Control de acceso por rol (soloAdmin / soloCliente)
├── models/
│   ├── Appointment.js               # Citas (ref User, Barber, Service + precio congelado)
│   ├── Barber.js                    # Barberos (cédula sensible, categoría, activo)
│   ├── PricingRule.js               # Reglas de precio (ref foránea a Season)
│   ├── Season.js                    # Temporadas especiales (fechas y factorPrecio)
│   ├── Service.js                   # Servicios (nombre, precio base, duración)
│   └── User.js                      # Usuarios (admin / cliente) con bcrypt
├── public/
│   └── css/style.css                # Hoja de estilos limpia y uniforme
├── routes/
│   ├── appointmentRoutes.js         # Rutas /appointments (Admin)
│   ├── authRoutes.js                # Rutas públicas /auth
│   ├── barberRoutes.js              # Rutas /barbers (Admin)
│   ├── clientRoutes.js              # Rutas /cliente (Cliente)
│   ├── dashboardRoutes.js           # Rutas /dashboard (Admin)
│   ├── pricingRoutes.js             # Rutas /pricing (Admin)
│   ├── pricingRuleRoutes.js         # Rutas /pricing-rules (Admin)
│   ├── seasonRoutes.js              # Rutas /seasons (Admin)
│   └── serviceRoutes.js             # Rutas /services (Admin)
├── scripts/
│   ├── seedAdmin.js                 # Promueve un usuario existente a rol admin
│   └── seedDashboard.js             # Carga datos de prueba realistas para el Dashboard
├── utils/
│   └── pricing.js                   # Motor único de precios dinámicos y horarios
├── views/
│   ├── appointments/                # Gestión de citas (Admin)
│   ├── auth/                        # Login y Registro
│   ├── barbers/                     # CRUD Barberos
│   ├── client/                      # Inicio, Reservar y Mis Citas (Cliente)
│   ├── dashboard/                   # Panel de Estadísticas (Admin)
│   ├── partials/                    # Barras de navegación reutilizables (admin / cliente)
│   ├── pricing/                     # Cotizador del Core
│   ├── pricing-rules/               # CRUD Reglas de Precio
│   ├── seasons/                     # CRUD Temporadas
│   └── services/                    # CRUD Servicios
├── .env.example                     # Plantilla de variables de entorno
├── Procfile                         # Comando de inicio para despliegue
├── render.yaml                      # Configuración de despliegue en Render
├── package.json
└── app.js                           # Punto de entrada de la aplicación Express
```

---

## Instalación y Ejecución Local

### 1. Clonar el Repositorio
```bash
git clone https://github.com/deivy-m/Crud-ing-web.git
cd Crud-ing-web
```

### 2. Instalar Dependencias
```bash
npm install
```

### 3. Configurar Variables de Entorno
Crea un archivo `.env` en la raíz (puedes basarte en `.env.example`):
```env
PORT=3000
MONGO_URI=mongodb+srv://<usuario>:<password>@clusterbarber.dqimshg.mongodb.net/barber_db
SESSION_SECRET=clave_secreta_super_segura
```

### 4. Scripts Útiles (Opcional)
```bash
# Asignar rol administrador a una cuenta existente
node scripts/seedAdmin.js correo@ejemplo.com

# Poblar citas de demostración para visualizar estadísticas en el Dashboard
node scripts/seedDashboard.js
```

### 5. Iniciar la Aplicación
```bash
# Modo producción / estándar
npm start

# Modo desarrollo con recarga automática
npm run dev
```

La aplicación estará disponible en: **`http://localhost:3000`**

---

## Rutas del Sistema

| Ruta | Descripción | Acceso |
|---|---|---|
| `/` | Redirección al inicio de sesión | Público |
| `/auth/login` | Inicio de sesión (redirige según rol) | Público |
| `/auth/register` | Registro público de clientes | Público |
| `/dashboard` | Dashboard de estadísticas, ganancias, comisiones y agenda | Solo Admin |
| `/services` | CRUD de Servicios de Barbería | Solo Admin |
| `/barbers` | CRUD de Barberos (Validación Cédula Back-End) | Solo Admin |
| `/seasons` | CRUD de Temporadas Especiales | Solo Admin |
| `/pricing-rules` | CRUD de Reglas de Precio (Dropdown foráneo) | Solo Admin |
| `/pricing` | Cotizador en Vivo del Core | Solo Admin |
| `/appointments` | Gestión y cambio de estado de citas | Solo Admin |
| `/cliente` | Catálogo de servicios y barberos activos | Solo Cliente |
| `/cliente/reservar` | Reserva de citas con disponibilidad y precio dinámico | Solo Cliente |
| `/cliente/mis-citas` | Listado y cancelación de citas propias | Solo Cliente |

---

## Despliegue en la Nube (Render)

1. Conecta tu repositorio de GitHub a [Render.com](https://render.com).
2. Crea un nuevo **Web Service**.
3. Parámetros de configuración:
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `node app.js`
4. En **Environment Variables**, añade:
   - `MONGO_URI`: Cadena de conexión a MongoDB Atlas.
   - `SESSION_SECRET`: Clave secreta para cookies de sesión.
   - `PORT`: `3000`

---

## Autor
- **Deivy Molina**
