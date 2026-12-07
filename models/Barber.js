// ============================================================================
// models/Barber.js — Modelo de Barberos (nómina del local)
// La cédula ecuatoriana se valida en el backend (barberController.js).
// ============================================================================

const mongoose = require('mongoose');

const barberSchema = new mongoose.Schema({
  // Nombre completo del barbero
  nombre: {
    type: String,
    required: [true, 'El nombre es obligatorio'],
    trim: true
  },
  // Dato sensible: cédula ecuatoriana única de 10 dígitos (validada con Módulo 10)
  cedula: {
    type: String,
    required: [true, 'La cédula es obligatoria (dato sensible)'],
    unique: true,
    trim: true
  },
  // Correo único del barbero (normalizado a minúsculas)
  email: {
    type: String,
    required: [true, 'El email es obligatorio'],
    unique: true,
    trim: true,
    lowercase: true
  },
  // Teléfono de contacto
  telefono: {
    type: String,
    required: [true, 'El teléfono es obligatorio'],
    trim: true
  },
  // Nivel de experiencia: define el recargo en el precio (+0%, +15%, +30%) y su % de comisión
  categoria: {
    type: String,
    required: [true, 'La categoría es obligatoria'],
    enum: {
      values: ['Junior', 'Senior', 'Master'],
      message: 'La categoría debe ser Junior, Senior o Master'
    }
  },
  // Permite habilitar o deshabilitar al barbero para nuevas citas sin borrar historial
  activo: {
    type: Boolean,
    default: true
  },
  // Fecha automática de registro en el sistema
  fechaIngreso: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Barber', barberSchema);
