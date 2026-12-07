// ============================================================================
// utils/pricing.js — CORE DEL NEGOCIO: Motor de Precios Dinámicos
// Centraliza el cálculo de tarifas y la generación/validación de horarios
// para que el cotizador del admin y las reservas del cliente usen exactamente
// la misma lógica (única fuente de verdad).
// ============================================================================

// Nombres de los días según el índice de Date.prototype.getDay() (0 = Domingo)
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

/**
 * Genera el listado oficial de horarios disponibles en la barbería:
 * bloques exactos de 30 minutos desde las 10:00 hasta las 20:00 (8:00 PM).
 */
function generarHoras() {
  const horas = [];
  for (let h = 10; h <= 20; h++) {
    horas.push(`${String(h).padStart(2, '0')}:00`);
    if (h < 20) horas.push(`${String(h).padStart(2, '0')}:30`);
  }
  return horas;
}

/**
 * Convierte una hora en formato 24h ("16:30") a formato legible 12h ("4:30 PM").
 */
function formatoHora12(hora) {
  const [h, m] = hora.split(':').map(Number);
  const h12 = h > 12 ? h - 12 : h;
  return `${h12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

/**
 * Valida en el servidor que la fecha tenga formato YYYY-MM-DD y que la hora
 * pertenezca a los bloques permitidos (10:00–20:00 cada 30 minutos).
 * Retorna un mensaje de error si falla, o null si todo es válido.
 */
function validarFechaHora(fecha, hora) {
  if (!fecha || !hora) return 'Debe indicar fecha y hora.';
  if (!generarHoras().includes(hora)) {
    return 'La hora debe estar entre 10:00 AM y 8:00 PM en bloques de 30 minutos.';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return 'Fecha inválida.';
  return null;
}

/**
 * Calcula el precio final dinámico de un servicio aplicando la fórmula:
 *   PrecioFinal = PrecioBase * (1 + FactorBarbero) * (1 + FactorHorario) * (1 + FactorTemporada)
 *
 * @param {Object} service - Documento Mongoose del servicio seleccionado.
 * @param {Object} barber  - Documento Mongoose del barbero seleccionado.
 * @param {Array}  seasons - Lista de temporadas activas en MongoDB.
 * @param {string} fecha   - Fecha en formato 'YYYY-MM-DD'.
 * @param {string} hora    - Hora en formato 'HH:MM'.
 * @returns {Object} Resultado formateado con precioBase, precioFinal y desglose de factores.
 */
function calcularPrecio(service, barber, seasons, fecha, hora) {
  const [horas] = hora.split(':').map(Number);
  const precioBase = Number(service.precio);
  const factoresAplicados = [];

  // --------------------------------------------------------------------------
  // 1. Factor por categoría de experiencia del barbero
  //    Junior: 0% | Senior: +15% | Master: +30%
  // --------------------------------------------------------------------------
  const factoresBarbero = { Junior: 0, Senior: 0.15, Master: 0.30 };
  const factorBarbero = factoresBarbero[barber.categoria] || 0;
  factoresAplicados.push({
    nombre: `Barbero ${barber.categoria}`,
    tipo: 'categoria_barbero',
    descripcion: factorBarbero === 0
      ? `${barber.nombre} (Tarifa estándar)`
      : `${barber.nombre} (+${factorBarbero * 100}% experiencia)`,
    porcentaje: factorBarbero === 0 ? '0%' : `+${factorBarbero * 100}%`,
    impacto: precioBase * factorBarbero
  });

  // --------------------------------------------------------------------------
  // 2. Factor horario (Hora Pico vs Hora Valle vs Horario Regular)
  //    Se separa YYYY-MM-DD manualmente para crear la fecha en hora local
  //    y evitar desfases de día por zona horaria UTC.
  // --------------------------------------------------------------------------
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const fechaObj = new Date(anio, mes - 1, dia); // En JS los meses van de 0 (Ene) a 11 (Dic)
  const diaSemana = fechaObj.getDay();           // 0=Dom, 1=Lun, 2=Mar, 3=Mié, 4=Jue, 5=Vie, 6=Sáb

  const esFinDeSemana = (diaSemana === 5 || diaSemana === 6 || diaSemana === 0);
  const esHoraPicoTarde = horas >= 16;                  // 4:00 PM a 8:00 PM cualquier día
  const esHoraPicoFinde = esFinDeSemana && horas >= 14; // 2:00 PM a 8:00 PM de viernes a domingo
  let factorHorario = 0;

  if (esHoraPicoTarde || esHoraPicoFinde) {
    // Recargo del 20% por alta demanda
    factorHorario = 0.20;
    factoresAplicados.push({
      nombre: 'Hora Pico (Alta Demanda)',
      tipo: 'horario',
      descripcion: esHoraPicoTarde ? 'Horario tarde 4:00 PM–8:00 PM (+20% recargo)' : 'Fin de semana tarde (+20% recargo)',
      porcentaje: '+20%',
      impacto: precioBase * factorHorario
    });
  } else if (diaSemana >= 1 && diaSemana <= 3 && horas >= 10 && horas < 13) {
    // Descuento del 15% en horas de baja demanda (Lunes a Miércoles, 10:00 AM a 12:30 PM)
    factorHorario = -0.15;
    factoresAplicados.push({
      nombre: 'Hora Valle (Happy Hour)',
      tipo: 'horario',
      descripcion: 'Lunes a Miércoles 10:00 AM–12:30 PM (-15% descuento)',
      porcentaje: '-15%',
      impacto: precioBase * factorHorario
    });
  } else {
    // Resto de días/horas sin recargo ni descuento
    factoresAplicados.push({
      nombre: 'Horario Regular',
      tipo: 'horario',
      descripcion: 'Horario habitual sin recargo (0%)',
      porcentaje: '0%',
      impacto: 0
    });
  }

  // --------------------------------------------------------------------------
  // 3. Factor por temporada especial activa (Navidad, Vacaciones, Carnaval, etc.)
  // --------------------------------------------------------------------------
  let factorTemporada = 0;
  const temporada = seasons.find(s => {
    const inicio = new Date(s.fechaInicio); inicio.setHours(0, 0, 0, 0);
    const fin = new Date(s.fechaFin); fin.setHours(23, 59, 59, 999);
    return fechaObj >= inicio && fechaObj <= fin;
  });

  if (temporada) {
    factorTemporada = Number(temporada.factorPrecio);
    factoresAplicados.push({
      nombre: `Temporada: ${temporada.nombre}`,
      tipo: 'temporada',
      descripcion: `Del ${new Date(temporada.fechaInicio).toLocaleDateString('es-EC')} al ${new Date(temporada.fechaFin).toLocaleDateString('es-EC')}`,
      porcentaje: (factorTemporada >= 0 ? '+' : '') + (factorTemporada * 100).toFixed(0) + '%',
      impacto: precioBase * factorTemporada
    });
  }

  // --------------------------------------------------------------------------
  // 4. Cálculo compuesto final
  // --------------------------------------------------------------------------
  const precioFinal = precioBase * (1 + factorBarbero) * (1 + factorHorario) * (1 + factorTemporada);

  return {
    servicio: service.nombre,
    precioBase: precioBase.toFixed(2),
    barbero: `${barber.nombre} (${barber.categoria})`,
    fecha: `${DIAS[diaSemana]} ${dia}/${mes}/${anio}`,
    hora: formatoHora12(hora),
    factoresAplicados,
    precioFinal: precioFinal.toFixed(2),
    diferencia: (precioFinal - precioBase).toFixed(2)
  };
}

module.exports = { calcularPrecio, generarHoras, validarFechaHora, formatoHora12 };
