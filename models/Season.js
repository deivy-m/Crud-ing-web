// ============================================================================
// models/Season.js — Temporadas especiales con recargo o descuento porcentual
// ============================================================================

const mongoose = require('mongoose');

const seasonSchema = new mongoose.Schema({
  // Nombre identificador de la temporada (ej. "Navidad_2026")
  nombre: { type: String, required: [true, 'El nombre de la temporada es obligatorio'], trim: true },
  // Fecha de inicio del rango de vigencia
  fechaInicio: { type: Date, required: [true, 'La fecha de inicio es obligatoria'] },
  // Fecha de finalización del rango (validada en backend como posterior a fechaInicio)
  fechaFin: { type: Date, required: [true, 'La fecha de fin es obligatoria'] },
  // Factor decimal multiplicador (ej. 0.10 = +10% recargo, -0.05 = -5% descuento)
  factorPrecio: {
    type: Number,
    required: [true, 'El factor de precio es obligatorio'],
    min: [-0.5, 'El factor no puede ser menor a -0.50'],
    max: [1.0, 'El factor no puede ser mayor a 1.00']
  },
  // Indica si la temporada se toma en cuenta al calcular precios dinámicos
  activo: { type: Boolean, default: true }
});

module.exports = mongoose.model('Season', seasonSchema);
