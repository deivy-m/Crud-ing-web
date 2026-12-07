// ============================================================================
// routes/pricingRuleRoutes.js — Rutas CRUD de Reglas de Precio (solo admin)
// Montado en app.js bajo /pricing-rules con middleware soloAdmin
// ============================================================================

const express = require('express');
const router = express.Router();
const pricingRuleController = require('../controllers/pricingRuleController');
const authMiddleware = require('../middleware/authMiddleware');

// Exige sesión iniciada
router.use(authMiddleware);

router.get('/', pricingRuleController.listRules);          // Listar reglas con temporada populada
router.get('/new', pricingRuleController.getCreateForm);   // Formulario con dropdown dinámico de temporadas
router.post('/', pricingRuleController.createRule);        // Crear nueva regla
router.get('/edit/:id', pricingRuleController.getEditForm); // Formulario de edición
router.post('/update/:id', pricingRuleController.updateRule); // Actualizar regla
router.post('/delete/:id', pricingRuleController.deleteRule); // Eliminar regla

module.exports = router;
