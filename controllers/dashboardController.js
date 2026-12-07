// ============================================================================
// controllers/dashboardController.js — Panel de Estadísticas del Administrador
// Consolida métricas financieras (ganancias, comisiones, neto, ticket promedio),
// desempeño por barbero, agenda próxima y ranking de servicios más solicitados.
// ============================================================================

const Appointment = require('../models/Appointment');
const Barber = require('../models/Barber');
const Service = require('../models/Service');
const User = require('../models/User');

// Porcentaje de comisión que recibe cada barbero sobre sus citas completadas
const TASA_COMISION = { Junior: 0.40, Senior: 0.50, Master: 0.60 };

// GET /dashboard — Calcula todos los indicadores del negocio y renderiza el panel
exports.showDashboard = async (req, res) => {
  try {
    // Ejecuta las 4 consultas a MongoDB en paralelo para minimizar tiempos de carga
    const [citas, barberos, servicios, totalClientes] = await Promise.all([
      Appointment.find().populate('cliente').populate('barbero').populate('servicio'),
      Barber.find({ activo: true }).sort({ nombre: 1 }),
      Service.find().sort({ nombre: 1 }),
      User.countDocuments({ rol: 'cliente' })
    ]);

    // 1. Conteo global de citas por estado y cálculo de ganancias / ingresos proyectados
    const porEstado = { pendiente: 0, confirmada: 0, completada: 0, cancelada: 0 };
    let gananciasTotales = 0;    // Solo dinero efectivamente cobrado (citas 'completada')
    let ingresosProyectados = 0; // Dinero esperado en agenda ('pendiente' y 'confirmada')

    citas.forEach(c => {
      if (porEstado[c.estado] !== undefined) porEstado[c.estado]++;
      if (c.estado === 'completada') gananciasTotales += Number(c.precioFinal || 0);
      if (c.estado === 'pendiente' || c.estado === 'confirmada') {
        ingresosProyectados += Number(c.precioFinal || 0);
      }
    });

    // 2. Desempeño individual y cálculo de comisiones por cada barbero activo
    let comisionesTotales = 0;
    const desempenoBarberos = barberos.map(b => {
      const tasa = TASA_COMISION[b.categoria] || 0.40;
      const delBarbero = citas.filter(c => c.barbero && String(c.barbero._id) === String(b._id));
      const completadas = delBarbero.filter(c => c.estado === 'completada');
      const agendadas = delBarbero.filter(c => c.estado === 'pendiente' || c.estado === 'confirmada');
      const generado = completadas.reduce((acc, c) => acc + Number(c.precioFinal || 0), 0);
      const comision = generado * tasa;
      comisionesTotales += comision;

      return {
        nombre: b.nombre,
        categoria: b.categoria,
        tasaPorcentaje: Math.round(tasa * 100),
        completadas: completadas.length,
        agendadas: agendadas.length,
        generado,
        comision,
        netoLocal: generado - comision
      };
    }).sort((a, b) => b.generado - a.generado); // Ordena del barbero que más generó al que menos

    // 3. Ganancia neta para el local y ticket promedio por cita completada
    const gananciaNeta = gananciasTotales - comisionesTotales;
    const ticketPromedio = porEstado.completada > 0 ? gananciasTotales / porEstado.completada : 0;

    // 4. Agenda próxima: citas activas ordenadas cronológicamente (fecha + hora ascendente)
    const agenda = citas
      .filter(c => c.estado === 'pendiente' || c.estado === 'confirmada')
      .sort((a, b) => `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`));

    // 5. Ranking de servicios más solicitados (excluye citas canceladas)
    const resumenServicios = servicios.map(s => {
      const delServicio = citas.filter(
        c => c.servicio && String(c.servicio._id) === String(s._id) && c.estado !== 'cancelada'
      );
      const completadas = delServicio.filter(c => c.estado === 'completada');
      const ingresos = completadas.reduce((acc, c) => acc + Number(c.precioFinal || 0), 0);
      return {
        nombre: s.nombre,
        precioBase: s.precio,
        solicitudes: delServicio.length,
        completadas: completadas.length,
        ingresos
      };
    }).sort((a, b) => b.solicitudes - a.solicitudes);

    res.render('dashboard/index', {
      user: req.session.userName,
      resumen: {
        gananciasTotales,
        comisionesTotales,
        gananciaNeta,
        ingresosProyectados,
        ticketPromedio,
        totalCitas: citas.length,
        porEstado,
        totalClientes,
        barberosActivos: barberos.length
      },
      desempenoBarberos,
      agenda,
      resumenServicios
    });
  } catch (error) {
    res.status(500).send('Error al cargar el dashboard: ' + error.message);
  }
};
