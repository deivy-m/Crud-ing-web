// ============================================================================
// models/PricingRule.js — Reglas configurables de tarificación dinámica
// Incluye clave foránea relacional (ObjectId) hacia el modelo Season.
// ============================================================================

const mongoose = require('mongoose');

const pricingRuleSchema = new mongoose.Schema({
  // Nombre legible de la regla (ej. "Recargo Hora Pico")
  nombre: { type: String, required: [true, 'El nombre de la regla es obligatorio'], trim: true },
  // Categoría de la regla dentro del motor de precios
  tipo: {
    type: String,
    required: [true, 'El tipo es obligatorio'],
    enum: {
      values: ['horario', 'categoria_barbero', 'temporada'],
      message: 'El tipo debe ser horario, categoria_barbero o temporada'
    }
  },
  // Identificador de la condición que dispara la regla (ej. "hora_pico", "master")
  condicion: { type: String, required: [true, 'La condición es obligatoria'], trim: true },
  // Porcentaje en formato decimal (-0.50 a +1.00)
  factor: {
    type: Number,
    required: [true, 'El factor es obligatorio'],
    min: [-0.5, 'El factor no puede ser menor a -0.50'],
    max: [1.0, 'El factor no puede ser mayor a 1.00']
  },
  // Nota opcional que describe el objetivo de la regla
  descripcion: { type: String, trim: true },
  // Clave foránea hacia Season (obligatoria cuando tipo === 'temporada')
  temporada: { type: mongoose.Schema.Types.ObjectId, ref: 'Season', default: null },
  // Estado de activación de la regla
  activo: { type: Boolean, default: true }
});

module.exports = mongoose.model('PricingRule', pricingRuleSchema);
