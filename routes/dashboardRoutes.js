// ============================================================================
// routes/dashboardRoutes.js — Rutas del Dashboard de estadísticas (solo admin)
// Montado en app.js bajo el prefijo /dashboard con middleware soloAdmin
// ============================================================================

const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');

// Muestra ganancias, comisiones de barberos, agenda próxima y servicios top
router.get('/', dashboardController.showDashboard);

module.exports = router;
