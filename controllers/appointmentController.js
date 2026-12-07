const Appointment = require('../models/Appointment');

exports.listAppointments = async (req, res) => {
  const citas = await Appointment.find()
    .populate('cliente').populate('barbero').populate('servicio')
    .sort({ fecha: -1, hora: -1 });
  res.render('appointments/index', { citas, user: req.session.userName });
};

exports.updateStatus = async (req, res) => {
  const { estado } = req.body;
  if (['pendiente', 'confirmada', 'completada', 'cancelada'].includes(estado)) {
    await Appointment.findByIdAndUpdate(req.params.id, { estado });
  }
  res.redirect('/appointments');
};
