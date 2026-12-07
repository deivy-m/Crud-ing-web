// ============================================================================
// models/Appointment.js — Modelo de Citas / Reservas de clientes
// Relaciona User (cliente), Barber (barbero) y Service (servicio), y almacena
// el precio dinámico congelado y el rango horario en minutos para evitar choques.
// ============================================================================

const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  // Referencia al usuario cliente que realizó la reserva
  cliente: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  // Referencia al barbero asignado a la cita
  barbero: { type: mongoose.Schema.Types.ObjectId, ref: 'Barber', required: true },
  // Referencia al servicio contratado
  servicio: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  // Fecha de la cita en formato ISO 'YYYY-MM-DD'
  fecha: { type: String, required: true },
  // Hora de inicio en formato 24h 'HH:MM' (bloques de 30 min entre 10:00 y 20:00)
  hora: { type: String, required: true },
  // Minuto de inicio desde medianoche (ej. 16:30 -> 990) para cálculo de solapamiento
  inicioMin: { type: Number, required: true },
  // Minuto de fin (inicioMin + duración del servicio) para detectar choques de agenda
  finMin: { type: Number, required: true },
  // Precio base del servicio al momento de reservar
  precioBase: { type: Number, required: true },
  // Precio final dinámico congelado al reservar (no cambia si luego editan tarifas)
  precioFinal: { type: Number, required: true },
  // Snapshot de los factores aplicados (barbero, horario, temporada)
  desglose: [{ nombre: String, porcentaje: String }],
  // Ciclo de vida de la cita
  estado: {
    type: String,
    enum: ['pendiente', 'confirmada', 'completada', 'cancelada'],
    default: 'pendiente'
  }
}, { timestamps: true }); // Agrega automáticamente createdAt y updatedAt

module.exports = mongoose.model('Appointment', appointmentSchema);
