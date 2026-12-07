require('dotenv').config();
const express = require('express');
const session = require('express-session');
const connectDB = require('./config/db.js');
const { soloAdmin } = require('./middleware/roleMiddleware');

const app = express();

// Conectar a MongoDB Atlas
connectDB();

// Configuraciones de Express y Motor de Vistas EJS
app.set('view engine', 'ejs');
app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Sesiones de usuario
app.use(session({
  secret: process.env.SESSION_SECRET || 'ASqoSQa1D3w4mXaw',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false }
}));

// Redireccionar raíz directamente al login
app.get('/', (req, res) => res.redirect('/auth/login'));
app.use('/auth', require('./routes/authRoutes'));

// Rutas de administración
// (solo accesibles con rol admin)
app.use('/dashboard', soloAdmin, require('./routes/dashboardRoutes'));
app.use('/services', soloAdmin, require('./routes/serviceRoutes'));
app.use('/barbers', soloAdmin, require('./routes/barberRoutes'));
app.use('/seasons', soloAdmin, require('./routes/seasonRoutes'));
app.use('/pricing-rules', soloAdmin, require('./routes/pricingRuleRoutes'));
app.use('/appointments', soloAdmin, require('./routes/appointmentRoutes'));

// Cotizador (Core)
app.use('/pricing', soloAdmin, require('./routes/pricingRoutes'));

// Módulo del cliente (solo rol cliente)
app.use('/cliente', require('./routes/clientRoutes'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Servidor ejecutándose en http://localhost:${PORT}`));
