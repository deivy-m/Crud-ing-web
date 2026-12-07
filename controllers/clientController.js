const Service = require('../models/Service');
const Barber = require('../models/Barber');
const Season = require('../models/Season');
const Appointment = require('../models/Appointment');
const { calcularPrecio, generarHoras, validarFechaHora } = require('../utils/pricing');

const aMinutos = (hora) => {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
};

const hoyISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Citas activas de un barbero en una fecha
const citasActivas = (barberId, fecha) =>
  Appointment.find({ barbero: barberId, fecha, estado: { $in: ['pendiente', 'confirmada'] } });

const hayChoque = (citas, inicio, fin) => citas.some(c => inicio < c.finMin && c.inicioMin < fin);

// Datos comunes del formulario de reserva
async function datosFormulario(req, valores, extra) {
  const services = await Service.find().sort({ nombre: 1 });
  const barbers = await Barber.find({ activo: true }).sort({ nombre: 1 });
  const horas = generarHoras();
  let ocupadas = [];

  if (valores.barberId && valores.fecha && valores.servicioId) {
    const service = services.find(s => String(s._id) === valores.servicioId);
    if (service) {
      const citas = await citasActivas(valores.barberId, valores.fecha);
      ocupadas = horas.filter(h => hayChoque(citas, aMinutos(h), aMinutos(h) + service.duracion));
    }
  }

  return {
    services, barbers, horas, ocupadas, valores,
    hoy: hoyISO(),
    resultado: null, error: null, exito: null,
    user: req.session.userName,
    ...extra
  };
}

exports.inicio = async (req, res) => {
  const services = await Service.find().sort({ nombre: 1 });
  const barbers = await Barber.find({ activo: true }).sort({ nombre: 1 });
  res.render('client/index', { services, barbers, user: req.session.userName });
};

// GET: muestra el formulario; si trae todos los datos, también cotiza
exports.getReservar = async (req, res) => {
  try {
    const valores = {
      servicioId: req.query.servicioId || '',
      barberId: req.query.barberId || '',
      fecha: req.query.fecha || '',
      hora: req.query.hora || ''
    };
    const datos = await datosFormulario(req, valores);

    if (valores.servicioId && valores.barberId && valores.fecha && valores.hora) {
      const errorFecha = validarFechaHora(valores.fecha, valores.hora);
      if (errorFecha) {
        datos.error = errorFecha;
      } else {
        const service = datos.services.find(s => String(s._id) === valores.servicioId);
        const barber = datos.barbers.find(b => String(b._id) === valores.barberId);
        if (service && barber) {
          const seasons = await Season.find({ activo: true });
          datos.resultado = calcularPrecio(service, barber, seasons, valores.fecha, valores.hora);
        }
      }
    }
    res.render('client/reservar', datos);
  } catch (error) {
    res.status(500).send('Error al cargar reserva: ' + error.message);
  }
};

exports.postReservar = async (req, res) => {
  const valores = {
    servicioId: req.body.servicioId || '',
    barberId: req.body.barberId || '',
    fecha: req.body.fecha || '',
    hora: req.body.hora || ''
  };
  try {
    const falla = async (msg) => res.render('client/reservar', await datosFormulario(req, valores, { error: msg }));

    if (!valores.servicioId || !valores.barberId || !valores.fecha || !valores.hora) {
      return falla('Complete servicio, barbero, fecha y hora.');
    }
    const errorFecha = validarFechaHora(valores.fecha, valores.hora);
    if (errorFecha) return falla(errorFecha);
    if (valores.fecha < hoyISO()) return falla('No se pueden reservar citas en fechas pasadas.');

    const service = await Service.findById(valores.servicioId);
    const barber = await Barber.findById(valores.barberId);
    if (!service || !barber || !barber.activo) return falla('Servicio o barbero no disponible.');

    // Validación de choque de horarios
    const inicioMin = aMinutos(valores.hora);
    const finMin = inicioMin + service.duracion;
    const citas = await citasActivas(barber._id, valores.fecha);
    if (hayChoque(citas, inicioMin, finMin)) {
      return falla('Ese barbero ya tiene una cita en ese horario. Elija otra hora.');
    }

    // El precio SIEMPRE se recalcula en el servidor
    const seasons = await Season.find({ activo: true });
    const r = calcularPrecio(service, barber, seasons, valores.fecha, valores.hora);

    await Appointment.create({
      cliente: req.session.userId,
      barbero: barber._id,
      servicio: service._id,
      fecha: valores.fecha,
      hora: valores.hora,
      inicioMin,
      finMin,
      precioBase: Number(r.precioBase),
      precioFinal: Number(r.precioFinal),
      desglose: r.factoresAplicados.map(f => ({ nombre: f.nombre, porcentaje: f.porcentaje }))
    });

    res.redirect('/cliente/mis-citas?ok=1');
  } catch (error) {
    res.status(500).send('Error al reservar: ' + error.message);
  }
};

exports.misCitas = async (req, res) => {
  const citas = await Appointment.find({ cliente: req.session.userId })
    .populate('barbero').populate('servicio')
    .sort({ fecha: -1, hora: -1 });
  res.render('client/mis-citas', {
    citas, user: req.session.userName,
    exito: req.query.ok ? 'Cita reservada correctamente.' : null
  });
};

exports.cancelar = async (req, res) => {
  // Solo puede cancelar sus propias citas que aún estén activas
  await Appointment.findOneAndUpdate(
    { _id: req.params.id, cliente: req.session.userId, estado: { $in: ['pendiente', 'confirmada'] } },
    { estado: 'cancelada' }
  );
  res.redirect('/cliente/mis-citas');
};
