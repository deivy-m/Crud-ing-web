// ============================================================================
// routes/barberRoutes.js — Rutas CRUD de Barberos (solo admin)
// Montado en app.js bajo /barbers con middleware soloAdmin
// ============================================================================

const express = require('express');
const router = express.Router();
const barberController = require('../controllers/barberController');
const authMiddleware = require('../middleware/authMiddleware');

// Protege todas las rutas exigiendo sesión iniciada
router.use(authMiddleware);

router.get('/', barberController.listBarbers);          // Listar barberos registrados
router.get('/new', barberController.getCreateForm);     // Formulario para nuevo barbero
router.post('/', barberController.createBarber);        // Registrar barbero (valida cédula en backend)
router.get('/edit/:id', barberController.getEditForm);  // Formulario de edición
router.post('/update/:id', barberController.updateBarber); // Actualizar datos y revalidar cédula/email
router.post('/delete/:id', barberController.deleteBarber); // Eliminar barbero (si no tiene citas activas)

module.exports = router;
