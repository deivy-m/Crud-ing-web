// ============================================================================
// routes/clientRoutes.js — Módulo completo del Cliente (solo rol 'cliente')
// Montado en app.js bajo el prefijo /cliente
// ============================================================================

const express = require('express');
const router = express.Router();
const clientController = require('../controllers/clientController');
const { soloCliente } = require('../middleware/roleMiddleware');

// Restringe todo el módulo exclusivamente a usuarios autenticados con rol 'cliente'
router.use(soloCliente);

router.get('/', clientController.inicio);                  // Catálogo de servicios y barberos activos
router.get('/reservar', clientController.getReservar);     // Formulario de reserva + vista previa de disponibilidad y precio
router.post('/reservar', clientController.postReservar);   // Valida reglas de negocio y crea la cita en BD
router.get('/mis-citas', clientController.misCitas);       // Historial y estado de las citas del cliente logueado
router.post('/citas/:id/cancelar', clientController.cancelar); // Cancela una cita activa propia

module.exports = router;
