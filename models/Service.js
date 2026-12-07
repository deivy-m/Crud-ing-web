// ============================================================================
// models/Service.js — Catálogo de servicios ofrecidos por la barbería
// ============================================================================

const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  // Nombre descriptivo del servicio (ej. "Corte Fade & Degradado")
  nombre: { type: String, required: true },
  // Precio base en dólares antes de aplicar factores dinámicos
  precio: { type: Number, required: true },
  // Duración estimada en minutos (se usa para detectar choques entre citas)
  duracion: { type: Number, required: true }
});

module.exports = mongoose.model('Service', serviceSchema);
