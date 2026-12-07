const express = require('express');
const router = express.Router();
const clientController = require('../controllers/clientController');
const { soloCliente } = require('../middleware/roleMiddleware');

router.use(soloCliente);

router.get('/', clientController.inicio);
router.get('/reservar', clientController.getReservar);
router.post('/reservar', clientController.postReservar);
router.get('/mis-citas', clientController.misCitas);
router.post('/citas/:id/cancelar', clientController.cancelar);

module.exports = router;
