// ============================================================================
// scripts/seedDashboard.js — Semilla idempotente de datos de prueba
// Uso: node scripts/seedDashboard.js
// Inserta clientes demo y citas en distintos estados usando el motor real de
// precios dinámicos (utils/pricing.js) para poblar el Dashboard de estadísticas.
// ============================================================================

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Barber = require('../models/Barber');
const Service = require('../models/Service');
const Season = require('../models/Season');
const Appointment = require('../models/Appointment');
const { calcularPrecio } = require('../utils/pricing');

// Convierte "HH:MM" a minutos totales desde medianoche
const aMin = h => { const [hh, mm] = h.split(':').map(Number); return hh * 60 + mm; };

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  // 1. Crea clientes de demostración solo si no existen previamente
  const clientesDemo = [
    { nombre: 'Andrés Morales', email: 'andres.demo@barber.ec', password: 'demo123' },
    { nombre: 'Luis Paredes', email: 'luis.demo@barber.ec', password: 'demo123' },
    { nombre: 'Sebastián Vera', email: 'sebas.demo@barber.ec', password: 'demo123' },
    { nombre: 'Diego Cedeño', email: 'diego.demo@barber.ec', password: 'demo123' },
    { nombre: 'Esteban Ortiz', email: 'esteban.demo@barber.ec', password: 'demo123' }
  ];
  const users = [];
  for (const c of clientesDemo) {
    let u = await User.findOne({ email: c.email });
    if (!u) u = await User.create({ ...c, rol: 'cliente' });
    users.push(u);
  }

  // 2. Obtiene los barberos, servicios y temporadas reales registrados en MongoDB
  const barbers = await Barber.find({ activo: true }).sort({ nombre: 1 });
  const services = await Service.find().sort({ nombre: 1 });
  const seasons = await Season.find({ activo: true });

  // 3. Plan de citas demo distribuidas entre completadas, próximas (agenda) y cancelada
  const plan = [
    // Citas completadas recientes (alimentan ganancias, desempeño y comisiones)
    { u: 0, b: 0, s: 0, fecha: '2026-12-01', hora: '17:00', estado: 'completada' },
    { u: 1, b: 0, s: 1, fecha: '2026-12-02', hora: '18:00', estado: 'completada' },
    { u: 2, b: 0, s: 0, fecha: '2026-12-04', hora: '16:30', estado: 'completada' },
    { u: 3, b: 3, s: 1, fecha: '2026-12-02', hora: '11:00', estado: 'completada' },
    { u: 4, b: 3, s: 0, fecha: '2026-12-05', hora: '15:00', estado: 'completada' },
    { u: 0, b: 3, s: 2, fecha: '2026-12-06', hora: '14:30', estado: 'completada' },
    { u: 1, b: 2, s: 1, fecha: '2026-12-03', hora: '16:00', estado: 'completada' },
    { u: 2, b: 2, s: 3, fecha: '2026-12-05', hora: '11:30', estado: 'completada' },
    { u: 3, b: 1, s: 2, fecha: '2026-12-01', hora: '10:30', estado: 'completada' },
    { u: 4, b: 1, s: 1, fecha: '2026-12-04', hora: '17:30', estado: 'completada' },
    { u: 0, b: 1, s: 3, fecha: '2026-12-06', hora: '16:00', estado: 'completada' },
    // Próximas citas en agenda (alimentan Agenda Próxima e Ingresos en Agenda)
    { u: 0, b: 0, s: 0, fecha: '2026-12-08', hora: '16:30', estado: 'confirmada' },
    { u: 1, b: 3, s: 1, fecha: '2026-12-08', hora: '17:30', estado: 'confirmada' },
    { u: 2, b: 2, s: 2, fecha: '2026-12-09', hora: '11:00', estado: 'pendiente' },
    { u: 3, b: 1, s: 1, fecha: '2026-12-09', hora: '18:00', estado: 'pendiente' },
    // Cita cancelada de ejemplo
    { u: 4, b: 2, s: 3, fecha: '2026-12-03', hora: '13:00', estado: 'cancelada' }
  ];

  // 4. Inserta cada cita evitando duplicados y aplicando el cálculo real de precio
  let creadas = 0;
  for (const p of plan) {
    const cliente = users[p.u];
    const barbero = barbers[p.b % barbers.length];
    const servicio = services[p.s % services.length];
    const existe = await Appointment.findOne({ cliente: cliente._id, barbero: barbero._id, fecha: p.fecha, hora: p.hora });
    if (existe) continue;

    const r = calcularPrecio(servicio, barbero, seasons, p.fecha, p.hora);
    const inicioMin = aMin(p.hora);
    await Appointment.create({
      cliente: cliente._id,
      barbero: barbero._id,
      servicio: servicio._id,
      fecha: p.fecha,
      hora: p.hora,
      inicioMin,
      finMin: inicioMin + servicio.duracion,
      precioBase: Number(r.precioBase),
      precioFinal: Number(r.precioFinal),
      desglose: r.factoresAplicados.map(f => ({ nombre: f.nombre, porcentaje: f.porcentaje })),
      estado: p.estado
    });
    creadas++;
  }
  console.log('Citas demo insertadas:', creadas, '| Total citas:', await Appointment.countDocuments());
  await mongoose.disconnect();
})();
