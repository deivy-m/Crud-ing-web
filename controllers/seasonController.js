// ============================================================================
// controllers/seasonController.js — CRUD de Temporadas Especiales
// Incluye validaciones en backend de rango de fechas, factor permitido y
// prevención de solapamiento entre temporadas activas.
// ============================================================================

const Season = require('../models/Season');

// Lista todas las temporadas ordenadas desde la fecha de inicio más reciente
exports.listSeasons = async (req, res) => {
  const seasons = await Season.find().sort({ fechaInicio: -1 });
  res.render('seasons/index', { seasons, user: req.session.userName });
};

// Muestra el formulario para registrar una nueva temporada
exports.getCreateForm = (req, res) => {
  res.render('seasons/create', { error: null });
};

/**
 * Crea una temporada validando en el servidor:
 * 1. Que fechaFin sea estrictamente mayor que fechaInicio.
 * 2. Que factorPrecio esté entre -0.50 (-50%) y 1.00 (+100%).
 * 3. Que el rango de fechas no se cruce con otra temporada activa.
 */
exports.createSeason = async (req, res) => {
  try {
    const { nombre, fechaInicio, fechaFin, factorPrecio } = req.body;

    // Validación 1: fecha de fin posterior a fecha de inicio
    if (new Date(fechaFin) <= new Date(fechaInicio)) {
      return res.render('seasons/create', {
        error: 'La fecha de fin debe ser posterior a la fecha de inicio'
      });
    }

    // Validación 2: factor numérico dentro del rango permitido
    const factor = parseFloat(factorPrecio);
    if (isNaN(factor) || factor < -0.5 || factor > 1.0) {
      return res.render('seasons/create', {
        error: 'El factor de precio debe estar entre -0.50 y 1.00'
      });
    }

    // Validación 3: evitar solapamiento con temporadas activas existentes
    const solapada = await Season.findOne({
      activo: true,
      $or: [
        { fechaInicio: { $lte: new Date(fechaFin) }, fechaFin: { $gte: new Date(fechaInicio) } }
      ]
    });
    if (solapada) {
      return res.render('seasons/create', {
        error: 'Las fechas se solapan con la temporada existente: ' + solapada.nombre
      });
    }

    await Season.create({ nombre, fechaInicio, fechaFin, factorPrecio: factor });
    res.redirect('/seasons');
  } catch (error) {
    res.render('seasons/create', { error: 'Error al crear temporada: ' + error.message });
  }
};

// Carga la temporada a editar en el formulario
exports.getEditForm = async (req, res) => {
  const season = await Season.findById(req.params.id);
  res.render('seasons/edit', { season, error: null });
};

// Actualiza una temporada aplicando las mismas validaciones (excluyéndose a sí misma en el solapamiento)
exports.updateSeason = async (req, res) => {
  try {
    const { nombre, fechaInicio, fechaFin, factorPrecio } = req.body;
    const seasonId = req.params.id;

    if (new Date(fechaFin) <= new Date(fechaInicio)) {
      const season = await Season.findById(seasonId);
      return res.render('seasons/edit', { season, error: 'La fecha de fin debe ser posterior a la fecha de inicio' });
    }

    const factor = parseFloat(factorPrecio);
    if (isNaN(factor) || factor < -0.5 || factor > 1.0) {
      const season = await Season.findById(seasonId);
      return res.render('seasons/edit', { season, error: 'El factor de precio debe estar entre -0.50 y 1.00' });
    }

    // Busca temporadas activas que se crucen excluyendo el _id actual ($ne)
    const solapada = await Season.findOne({
      _id: { $ne: seasonId },
      activo: true,
      fechaInicio: { $lte: new Date(fechaFin) },
      fechaFin: { $gte: new Date(fechaInicio) }
    });
    if (solapada) {
      const season = await Season.findById(seasonId);
      return res.render('seasons/edit', { season, error: 'Las fechas se solapan con: ' + solapada.nombre });
    }

    await Season.findByIdAndUpdate(seasonId, { nombre, fechaInicio, fechaFin, factorPrecio: factor });
    res.redirect('/seasons');
  } catch (error) {
    const season = await Season.findById(req.params.id);
    res.render('seasons/edit', { season, error: 'Error al actualizar: ' + error.message });
  }
};

// Elimina la temporada por su _id
exports.deleteSeason = async (req, res) => {
  await Season.findByIdAndDelete(req.params.id);
  res.redirect('/seasons');
};
