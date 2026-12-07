// ============================================================================
// routes/appointmentRoutes.js — Gestión administrativa de citas (solo admin)
// Montado en app.js bajo /appointments con middleware soloAdmin
// ============================================================================

const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');

router.get('/', appointmentController.listAppointments);      // Lista todas las citas del negocio
router.post('/status/:id', appointmentController.updateStatus); // Cambia el estado (pendiente/confirmada/completada/cancelada)

module.exports = router;
