// ============================================================================
// controllers/appointmentController.js — Gestión de citas desde el panel Admin
// ============================================================================

const Appointment = require('../models/Appointment');

/**
 * GET /appointments — Lista todas las citas del negocio con cliente, barbero y servicio
 * resueltos mediante .populate(), ordenadas de la más reciente a la más antigua.
 */
exports.listAppointments = async (req, res) => {
  const citas = await Appointment.find()
    .populate('cliente')
    .populate('barbero')
    .populate('servicio')
    .sort({ fecha: -1, hora: -1 });
  res.render('appointments/index', { citas, user: req.session.userName });
};

/**
 * POST /appointments/status/:id — Actualiza el estado de una cita.
 * Valida contra la lista blanca de estados permitidos antes de escribir en MongoDB.
 */
exports.updateStatus = async (req, res) => {
  const { estado } = req.body;
  if (['pendiente', 'confirmada', 'completada', 'cancelada'].includes(estado)) {
    await Appointment.findByIdAndUpdate(req.params.id, { estado });
  }
  res.redirect('/appointments');
};
