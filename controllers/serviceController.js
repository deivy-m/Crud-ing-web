// ============================================================================
// controllers/serviceController.js — CRUD administrativo del catálogo de servicios
// ============================================================================

const Service = require('../models/Service');

// Lista todos los servicios registrados en MongoDB
exports.listServices = async (req, res) => {
  const services = await Service.find();
  res.render('services/index', { services, user: req.session.userName });
};

// Renderiza el formulario para crear un nuevo servicio
exports.getCreateForm = (req, res) => res.render('services/create');

// Crea un nuevo servicio en la base de datos con los campos del formulario
exports.createService = async (req, res) => {
  await Service.create(req.body);
  res.redirect('/services');
};

// Carga el servicio por su _id y renderiza el formulario de edición
exports.getEditForm = async (req, res) => {
  const service = await Service.findById(req.params.id);
  res.render('services/edit', { service });
};

// Actualiza los datos del servicio seleccionado
exports.updateService = async (req, res) => {
  await Service.findByIdAndUpdate(req.params.id, req.body);
  res.redirect('/services');
};

/**
 * Elimina un servicio solo si no tiene citas activas (pendientes o confirmadas),
 * protegiendo así la integridad referencial de la agenda.
 */
exports.deleteService = async (req, res) => {
  const Appointment = require('../models/Appointment');
  const activas = await Appointment.countDocuments({
    servicio: req.params.id,
    estado: { $in: ['pendiente', 'confirmada'] }
  });
  if (activas > 0) {
    return res.status(400).send('No se puede eliminar: el servicio tiene citas activas. <a href="/services">Volver</a>');
  }
  await Service.findByIdAndDelete(req.params.id);
  res.redirect('/services');
};
