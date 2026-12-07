// Lógica única de precios dinámicos (la usan el cotizador del admin y las reservas del cliente)

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

// Genera los bloques de 30 min entre 10:00 y 20:00
function generarHoras() {
  const horas = [];
  for (let h = 10; h <= 20; h++) {
    horas.push(`${String(h).padStart(2, '0')}:00`);
    if (h < 20) horas.push(`${String(h).padStart(2, '0')}:30`);
  }
  return horas;
}

function formatoHora12(hora) {
  const [h, m] = hora.split(':').map(Number);
  const h12 = h > 12 ? h - 12 : h;
  return `${h12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

// Devuelve un mensaje de error (string) si fecha/hora no son válidas, o null si todo OK
function validarFechaHora(fecha, hora) {
  if (!fecha || !hora) return 'Debe indicar fecha y hora.';
  if (!generarHoras().includes(hora)) {
    return 'La hora debe estar entre 10:00 AM y 8:00 PM en bloques de 30 minutos.';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return 'Fecha inválida.';
  return null;
}

// service, barber: documentos de Mongoose; seasons: temporadas activas
function calcularPrecio(service, barber, seasons, fecha, hora) {
  const [horas, minutos] = hora.split(':').map(Number);
  const precioBase = Number(service.precio);
  const factoresAplicados = [];

  // 1. Categoría del barbero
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

  // 2. Horario (pico / valle)
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const fechaObj = new Date(anio, mes - 1, dia);
  const diaSemana = fechaObj.getDay();
  const esFinDeSemana = (diaSemana === 5 || diaSemana === 6 || diaSemana === 0);
  const esHoraPicoTarde = horas >= 16;
  const esHoraPicoFinde = esFinDeSemana && horas >= 14;
  let factorHorario = 0;

  if (esHoraPicoTarde || esHoraPicoFinde) {
    factorHorario = 0.20;
    factoresAplicados.push({
      nombre: 'Hora Pico (Alta Demanda)',
      tipo: 'horario',
      descripcion: esHoraPicoTarde ? 'Horario tarde 4:00 PM–8:00 PM (+20% recargo)' : 'Fin de semana tarde (+20% recargo)',
      porcentaje: '+20%',
      impacto: precioBase * factorHorario
    });
  } else if (diaSemana >= 1 && diaSemana <= 3 && horas >= 10 && horas < 13) {
    factorHorario = -0.15;
    factoresAplicados.push({
      nombre: 'Hora Valle (Happy Hour)',
      tipo: 'horario',
      descripcion: 'Lunes a Miércoles 10:00 AM–12:30 PM (-15% descuento)',
      porcentaje: '-15%',
      impacto: precioBase * factorHorario
    });
  } else {
    factoresAplicados.push({
      nombre: 'Horario Regular',
      tipo: 'horario',
      descripcion: 'Horario habitual sin recargo (0%)',
      porcentaje: '0%',
      impacto: 0
    });
  }

  // 3. Temporada especial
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
