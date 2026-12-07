// ============================================================================
// controllers/pricingRuleController.js — CRUD de Reglas de Precio
// Demuestra manejo de claves foráneas (PricingRule.temporada -> Season._id)
// mediante dropdowns dinámicos cargados desde MongoDB y .populate().
// ============================================================================

const PricingRule = require('../models/PricingRule');
const Season = require('../models/Season');

// Lista todas las reglas resolviendo la referencia 'temporada' con .populate()
exports.listRules = async (req, res) => {
  const rules = await PricingRule.find().populate('temporada').sort({ tipo: 1 });
  res.render('pricing-rules/index', { rules, user: req.session.userName });
};

// Carga las temporadas activas para poblar el <select> relacional del formulario
exports.getCreateForm = async (req, res) => {
  const seasons = await Season.find({ activo: true }).sort({ nombre: 1 });
  res.render('pricing-rules/create', { seasons, error: null });
};

/**
 * Crea una regla validando:
 * 1. Rango de factor entre -0.50 y 1.00.
 * 2. Si el tipo es 'temporada', exige seleccionar una temporada válida del dropdown.
 */
exports.createRule = async (req, res) => {
  try {
    const { nombre, tipo, condicion, factor, descripcion, temporada } = req.body;

    // Validación de rango del factor
    const factorNum = parseFloat(factor);
    if (isNaN(factorNum) || factorNum < -0.5 || factorNum > 1.0) {
      const seasons = await Season.find({ activo: true });
      return res.render('pricing-rules/create', {
        seasons, error: 'El factor debe estar entre -0.50 y 1.00'
      });
    }

    // Validación de clave foránea obligatoria para reglas de tipo temporada
    if (tipo === 'temporada' && (!temporada || temporada === '')) {
      const seasons = await Season.find({ activo: true });
      return res.render('pricing-rules/create', {
        seasons, error: 'Debe seleccionar una temporada para reglas de tipo "temporada"'
      });
    }

    const data = { nombre, tipo, condicion, factor: factorNum, descripcion, activo: true };
    if (tipo === 'temporada' && temporada) {
      data.temporada = temporada;
    }

    await PricingRule.create(data);
    res.redirect('/pricing-rules');
  } catch (error) {
    const seasons = await Season.find({ activo: true });
    res.render('pricing-rules/create', { seasons, error: 'Error al crear regla: ' + error.message });
  }
};

// Carga la regla y las temporadas activas para el formulario de edición
exports.getEditForm = async (req, res) => {
  const rule = await PricingRule.findById(req.params.id);
  const seasons = await Season.find({ activo: true }).sort({ nombre: 1 });
  res.render('pricing-rules/edit', { rule, seasons, error: null });
};

// Actualiza la regla manteniendo las validaciones de factor y clave foránea
exports.updateRule = async (req, res) => {
  try {
    const { nombre, tipo, condicion, factor, descripcion, temporada } = req.body;
    const ruleId = req.params.id;

    const factorNum = parseFloat(factor);
    if (isNaN(factorNum) || factorNum < -0.5 || factorNum > 1.0) {
      const rule = await PricingRule.findById(ruleId);
      const seasons = await Season.find({ activo: true });
      return res.render('pricing-rules/edit', { rule, seasons, error: 'Factor fuera de rango' });
    }

    if (tipo === 'temporada' && (!temporada || temporada === '')) {
      const rule = await PricingRule.findById(ruleId);
      const seasons = await Season.find({ activo: true });
      return res.render('pricing-rules/edit', { rule, seasons, error: 'Seleccione una temporada' });
    }

    // Si dejó de ser tipo 'temporada', limpia la referencia (null)
    const data = { nombre, tipo, condicion, factor: factorNum, descripcion };
    if (tipo === 'temporada' && temporada) {
      data.temporada = temporada;
    } else {
      data.temporada = null;
    }

    await PricingRule.findByIdAndUpdate(ruleId, data);
    res.redirect('/pricing-rules');
  } catch (error) {
    const rule = await PricingRule.findById(req.params.id);
    const seasons = await Season.find({ activo: true });
    res.render('pricing-rules/edit', { rule, seasons, error: 'Error: ' + error.message });
  }
};

// Elimina la regla de precio por su _id
exports.deleteRule = async (req, res) => {
  await PricingRule.findByIdAndDelete(req.params.id);
  res.redirect('/pricing-rules');
};
