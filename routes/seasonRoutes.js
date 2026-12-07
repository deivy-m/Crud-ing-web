// ============================================================================
// routes/seasonRoutes.js — Rutas CRUD de Temporadas Especiales (solo admin)
// Montado en app.js bajo /seasons con middleware soloAdmin
// ============================================================================

const express = require('express');
const router = express.Router();
const seasonController = require('../controllers/seasonController');
const authMiddleware = require('../middleware/authMiddleware');

// Exige sesión iniciada
router.use(authMiddleware);

router.get('/', seasonController.listSeasons);          // Listar temporadas
router.get('/new', seasonController.getCreateForm);     // Formulario de creación
router.post('/', seasonController.createSeason);        // Crear temporada validando fechas y solapamiento
router.get('/edit/:id', seasonController.getEditForm);  // Formulario de edición
router.post('/update/:id', seasonController.updateSeason); // Actualizar temporada
router.post('/delete/:id', seasonController.deleteSeason); // Eliminar temporada

module.exports = router;
