// ============================================================================
// controllers/clientController.js — Módulo del Cliente (catálogo, reservas y mis citas)
// Valida en el servidor: horarios válidos, fechas/horas pasadas (hora Ecuador),
// una sola cita activa por cliente, cero choques de agenda y recálculo del precio.
// ============================================================================

const Service = require('../models/Service');
const Barber = require('../models/Barber');
const Season = require('../models/Season');
const Appointment = require('../models/Appointment');
const { calcularPrecio, generarHoras, validarFechaHora } = require('../utils/pricing');

// Convierte "HH:MM" a minutos totales desde medianoche (ej. "16:30" -> 990)
const aMinutos = (hora) => {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
};

/**
 * Obtiene la fecha ('YYYY-MM-DD') y hora actual en minutos según la zona horaria
 * de Ecuador (America/Guayaquil), evitando desfases cuando el servidor corre en UTC (Render).
 */
const ahoraEC = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Guayaquil',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return { fecha: `${p.year}-${p.month}-${p.day}`, minutos: Number(p.hour) * 60 + Number(p.minute) };
};
const hoyISO = () => ahoraEC().fecha;

// Busca si el cliente ya tiene una cita activa (debe completarse o cancelarse antes de reservar otra)
const citaActivaCliente = (clienteId) =>
  Appointment.findOne({ cliente: clienteId, estado: { $in: ['pendiente', 'confirmada'] } });

// Consulta las citas activas de un barbero en una fecha específica
const citasActivas = (barberId, fecha) =>
  Appointment.find({ barbero: barberId, fecha, estado: { $in: ['pendiente', 'confirmada'] } });

// Detecta si un intervalo [inicio, fin) se solapa con alguna cita existente [c.inicioMin, c.finMin)
const hayChoque = (citas, inicio, fin) => citas.some(c => inicio < c.finMin && c.inicioMin < fin);

/**
 * Prepara todos los datos necesarios para renderizar views/client/reservar.ejs:
 * catálogos, bloques horarios, horas ocupadas/pasadas deshabilitadas y cita activa del cliente.
 */
async function datosFormulario(req, valores, extra) {
  const services = await Service.find().sort({ nombre: 1 });
  const barbers = await Barber.find({ activo: true }).sort({ nombre: 1 });
  const horas = generarHoras();
  let ocupadas = [];

  // 1. Marca como ocupadas las horas que chocarían con citas ya agendadas del barbero
  if (valores.barberId && valores.fecha && valores.servicioId) {
    const service = services.find(s => String(s._id) === valores.servicioId);
    if (service) {
      const citas = await citasActivas(valores.barberId, valores.fecha);
      ocupadas = horas.filter(h => hayChoque(citas, aMinutos(h), aMinutos(h) + service.duracion));
    }
  }

  // 2. Si la fecha elegida es hoy, deshabilita todas las horas que ya pasaron en Ecuador
  const ahora = ahoraEC();
  if (valores.fecha === ahora.fecha) {
    horas.forEach(h => { if (aMinutos(h) <= ahora.minutos && !ocupadas.includes(h)) ocupadas.push(h); });
  }

  // 3. Verifica si el cliente ya posee una cita pendiente o confirmada
  const citaActiva = await citaActivaCliente(req.session.userId);

  return {
    services, barbers, horas, ocupadas, valores, citaActiva,
    hoy: hoyISO(),
    resultado: null, error: null, exito: null,
    user: req.session.userName,
    ...extra
  };
}

// GET /cliente — Página de inicio del cliente con servicios y barberos activos
exports.inicio = async (req, res) => {
  const services = await Service.find().sort({ nombre: 1 });
  const barbers = await Barber.find({ activo: true }).sort({ nombre: 1 });
  res.render('client/index', { services, barbers, user: req.session.userName });
};

/**
 * GET /cliente/reservar — Muestra el formulario de reserva.
 * Si recibe parámetros por query (?servicioId=...&barberId=...&fecha=...&hora=...),
 * calcula también la disponibilidad y el precio dinámico estimado.
 */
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

/**
 * POST /cliente/reservar — Valida todas las reglas de negocio en backend y registra la cita.
 */
exports.postReservar = async (req, res) => {
  const valores = {
    servicioId: req.body.servicioId || '',
    barberId: req.body.barberId || '',
    fecha: req.body.fecha || '',
    hora: req.body.hora || ''
  };
  try {
    const falla = async (msg) => res.render('client/reservar', await datosFormulario(req, valores, { error: msg }));

    // 1. Campos obligatorios
    if (!valores.servicioId || !valores.barberId || !valores.fecha || !valores.hora) {
      return falla('Complete servicio, barbero, fecha y hora.');
    }

    // 2. Formato de fecha y hora dentro del horario de atención (10:00–20:00 cada 30 min)
    const errorFecha = validarFechaHora(valores.fecha, valores.hora);
    if (errorFecha) return falla(errorFecha);

    // 3. Bloqueo de fechas pasadas y horas ya transcurridas en el día actual (hora Ecuador)
    if (valores.fecha < hoyISO()) return falla('No se pueden reservar citas en fechas pasadas.');
    const ahora = ahoraEC();
    if (valores.fecha === ahora.fecha && aMinutos(valores.hora) <= ahora.minutos) {
      return falla('Esa hora ya pasó. Elija una hora posterior a la actual.');
    }

    // 4. Regla de negocio: máximo una cita activa simultánea por cliente
    if (await citaActivaCliente(req.session.userId)) {
      return falla('Ya tienes una cita activa. Podrás reservar otra cuando se complete o la canceles.');
    }

    // 5. Verifica que el servicio y el barbero existan y estén disponibles
    const service = await Service.findById(valores.servicioId);
    const barber = await Barber.findById(valores.barberId);
    if (!service || !barber || !barber.activo) return falla('Servicio o barbero no disponible.');

    // 6. Prevención de choques de horario considerando la duración real del servicio
    const inicioMin = aMinutos(valores.hora);
    const finMin = inicioMin + service.duracion;
    const citas = await citasActivas(barber._id, valores.fecha);
    if (hayChoque(citas, inicioMin, finMin)) {
      return falla('Ese barbero ya tiene una cita en ese horario. Elija otra hora.');
    }

    // 7. Recálculo obligatorio del precio en el servidor (nunca se confía en el cliente)
    const seasons = await Season.find({ activo: true });
    const r = calcularPrecio(service, barber, seasons, valores.fecha, valores.hora);

    // 8. Guarda la cita congelando el precio y su desglose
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

// GET /cliente/mis-citas — Lista únicamente las citas del cliente autenticado
exports.misCitas = async (req, res) => {
  const citas = await Appointment.find({ cliente: req.session.userId })
    .populate('barbero').populate('servicio')
    .sort({ fecha: -1, hora: -1 });
  res.render('client/mis-citas', {
    citas, user: req.session.userName,
    exito: req.query.ok ? 'Cita reservada correctamente.' : null
  });
};

// POST /cliente/citas/:id/cancelar — Cancela solo si la cita pertenece al usuario y está activa
exports.cancelar = async (req, res) => {
  await Appointment.findOneAndUpdate(
    { _id: req.params.id, cliente: req.session.userId, estado: { $in: ['pendiente', 'confirmada'] } },
    { estado: 'cancelada' }
  );
  res.redirect('/cliente/mis-citas');
};
