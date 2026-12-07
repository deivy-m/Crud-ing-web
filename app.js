// ============================================================================
// app.js — Punto de entrada principal de la aplicación BarberManager
// Configura Express, la conexión a MongoDB Atlas, las sesiones de usuario,
// el motor de vistas EJS y el montaje de todas las rutas por rol.
// ============================================================================

// Carga las variables de entorno definidas en el archivo .env (MONGO_URI, SESSION_SECRET, PORT)
require('dotenv').config();
const express = require('express');
const session = require('express-session');
const connectDB = require('./config/db.js');
const { soloAdmin } = require('./middleware/roleMiddleware');

// Inicializa la aplicación Express
const app = express();

// Establece la conexión con MongoDB Atlas al arrancar el servidor
connectDB();

// Configura EJS como motor de plantillas para renderizar vistas HTML dinámicas
app.set('view engine', 'ejs');
// Expone la carpeta /public para servir archivos estáticos (hoja de estilos CSS)
app.use(express.static('public'));
// Permite leer datos enviados desde formularios HTML (application/x-www-form-urlencoded)
app.use(express.urlencoded({ extended: true }));
// Permite leer cuerpos en formato JSON
app.use(express.json());

// Configura sesiones de usuario en el servidor (guarda userId, userName y rol)
app.use(session({
  secret: process.env.SESSION_SECRET || 'ASqoSQa1D3w4mXaw',
  resave: false,              // No vuelve a guardar la sesión si no cambió
  saveUninitialized: false,   // No crea sesiones vacías para visitantes sin login
  cookie: { secure: false }   // false para compatibilidad con HTTP local y proxy de Render
}));

// Ruta raíz: redirige directamente a la pantalla de inicio de sesión
app.get('/', (req, res) => res.redirect('/auth/login'));

// Rutas públicas de autenticación (login, registro y cierre de sesión)
app.use('/auth', require('./routes/authRoutes'));

// Rutas exclusivas del panel de administración (protegidas con middleware soloAdmin)
app.use('/dashboard', soloAdmin, require('./routes/dashboardRoutes'));
app.use('/services', soloAdmin, require('./routes/serviceRoutes'));
app.use('/barbers', soloAdmin, require('./routes/barberRoutes'));
app.use('/seasons', soloAdmin, require('./routes/seasonRoutes'));
app.use('/pricing-rules', soloAdmin, require('./routes/pricingRuleRoutes'));
app.use('/appointments', soloAdmin, require('./routes/appointmentRoutes'));

// Cotizador interactivo de precios dinámicos (Core) para pruebas del administrador
app.use('/pricing', soloAdmin, require('./routes/pricingRoutes'));

// Módulo de cliente: inicio, reserva de citas y consulta/cancelación de mis citas
// (Protegido internamente con middleware soloCliente)
app.use('/cliente', require('./routes/clientRoutes'));

// Arranca el servidor HTTP en el puerto de entorno (Render) o 3000 en local
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Servidor ejecutándose en http://localhost:${PORT}`));
