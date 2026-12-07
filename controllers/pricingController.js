const Service = require('../models/Service');
const Barber = require('../models/Barber');
const Season = require('../models/Season');
const PricingRule = require('../models/PricingRule');
const { calcularPrecio, validarFechaHora } = require('../utils/pricing');

async function renderCalculator(req, res, resultado, error) {
  const services = await Service.find({ activo: { $ne: false } }).sort({ nombre: 1 });
  const barbers = await Barber.find({ activo: true }).sort({ nombre: 1 });
  const seasons = await Season.find({ activo: true });
  const rules = await PricingRule.find({ activo: true }).populate('temporada');
  res.render('pricing/index', {
    services, barbers, seasons, rules, resultado, error,
    user: req.session ? req.session.userName : null
  });
}

exports.showPricingCalculator = async (req, res) => {
  try {
    await renderCalculator(req, res, null, null);
  } catch (error) {
    res.status(500).send('Error al cargar cotizador: ' + error.message);
  }
};

exports.calculateDynamicPrice = async (req, res) => {
  try {
    const { servicioId, barberId, fecha, hora } = req.body;
    if (!servicioId || !barberId) {
      return renderCalculator(req, res, null, 'Por favor complete todos los campos (Servicio, Barbero, Fecha y Hora).');
    }
    const errorFecha = validarFechaHora(fecha, hora);
    if (errorFecha) return renderCalculator(req, res, null, errorFecha);

    const service = await Service.findById(servicioId);
    const barber = await Barber.findById(barberId);
    if (!service || !barber) {
      return renderCalculator(req, res, null, 'Servicio o barbero no encontrado.');
    }

    const seasons = await Season.find({ activo: true });
    const resultado = calcularPrecio(service, barber, seasons, fecha, hora);
    await renderCalculator(req, res, resultado, null);
  } catch (error) {
    res.status(500).send('Error al calcular precio: ' + error.message);
  }
};
