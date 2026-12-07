const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  cliente: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  barbero: { type: mongoose.Schema.Types.ObjectId, ref: 'Barber', required: true },
  servicio: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  fecha: { type: String, required: true },   // YYYY-MM-DD
  hora: { type: String, required: true },    // HH:MM (bloques de 30 min)
  inicioMin: { type: Number, required: true }, // minutos desde medianoche
  finMin: { type: Number, required: true },
  precioBase: { type: Number, required: true },
  precioFinal: { type: Number, required: true },
  desglose: [{ nombre: String, porcentaje: String }],
  estado: {
    type: String,
    enum: ['pendiente', 'confirmada', 'completada', 'cancelada'],
    default: 'pendiente'
  }
}, { timestamps: true });

module.exports = mongoose.model('Appointment', appointmentSchema);
