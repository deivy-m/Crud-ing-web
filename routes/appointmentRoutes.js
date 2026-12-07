const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');

router.get('/', appointmentController.listAppointments);
router.post('/status/:id', appointmentController.updateStatus);

module.exports = router;
