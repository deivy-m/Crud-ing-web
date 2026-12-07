// ============================================================================
// routes/pricingRoutes.js — Rutas del Cotizador Dinámico Core (solo admin)
// Montado en app.js bajo /pricing con middleware soloAdmin
// ============================================================================

const express = require('express');
const router = express.Router();
const pricingController = require('../controllers/pricingController');

router.get('/', pricingController.showPricingCalculator);      // Muestra formulario del cotizador
router.post('/calculate', pricingController.calculateDynamicPrice); // Calcula y muestra desglose dinámico

module.exports = router;
