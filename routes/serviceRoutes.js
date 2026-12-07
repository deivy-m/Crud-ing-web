// ============================================================================
// routes/serviceRoutes.js — Rutas CRUD de Servicios (solo admin)
// Montado en app.js bajo /services con middleware soloAdmin
// ============================================================================

const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const authMiddleware = require('../middleware/authMiddleware');

// Doble verificación de sesión activa antes de acceder al CRUD
router.use(authMiddleware);

router.get('/', serviceController.listServices);         // Listar catálogo de servicios
router.get('/new', serviceController.getCreateForm);     // Formulario de creación
router.post('/', serviceController.createService);       // Guardar nuevo servicio
router.get('/edit/:id', serviceController.getEditForm);  // Formulario de edición
router.post('/update/:id', serviceController.updateService); // Actualizar servicio existente
router.post('/delete/:id', serviceController.deleteService); // Eliminar servicio (si no tiene citas activas)

module.exports = router;
