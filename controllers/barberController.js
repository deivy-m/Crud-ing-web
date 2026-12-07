// ============================================================================
// controllers/barberController.js — CRUD de Barberos con validación de dato sensible
// Implementa en backend el algoritmo oficial Módulo 10 de cédula ecuatoriana,
// validación de formato/unicidad de correo y protección contra borrado con citas activas.
// ============================================================================

const Barber = require('../models/Barber');

/**
 * VALIDACIÓN EN BACK-END DE DATO SENSIBLE: CÉDULA ECUATORIANA
 * Algoritmo oficial de módulo 10 utilizado por el Registro Civil de Ecuador.
 * Se ejecuta estrictamente en el servidor antes de guardar en MongoDB.
 */
function validarCedulaEcuatoriana(cedula) {
  if (!cedula || typeof cedula !== 'string') return false;

  // 1. Debe contener exactamente 10 dígitos numéricos
  const limpia = cedula.trim();
  if (!/^\d{10}$/.test(limpia)) {
    return false;
  }

  // 2. Los dos primeros dígitos representan el código de provincia (01 a 24, o 30 ecuatorianos en el exterior)
  const provincia = parseInt(limpia.substring(0, 2), 10);
  if (!((provincia >= 1 && provincia <= 24) || provincia === 30)) {
    return false;
  }

  // 3. El tercer dígito debe ser menor a 6 para personas naturales
  const tercerDigito = parseInt(limpia.charAt(2), 10);
  if (tercerDigito >= 6) {
    return false;
  }

  // 4. Algoritmo Módulo 10: multiplica los primeros 9 dígitos por coeficientes alternos [2,1,2,1...]
  const coeficientes = [2, 1, 2, 1, 2, 1, 2, 1, 2];
  let suma = 0;

  for (let i = 0; i < 9; i++) {
    let valor = parseInt(limpia.charAt(i), 10) * coeficientes[i];
    // Si el producto es mayor o igual a 10, se resta 9 (equivale a sumar sus dígitos)
    if (valor >= 10) {
      valor -= 9;
    }
    suma += valor;
  }

  // El décimo dígito verificador debe coincidir con la diferencia a la decena superior
  const digitoVerificadorCalculado = (10 - (suma % 10)) % 10;
  const digitoVerificadorReal = parseInt(limpia.charAt(9), 10);

  return digitoVerificadorCalculado === digitoVerificadorReal;
}

// Validación auxiliar de formato estándar de correo electrónico
function validarEmail(email) {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

// GET /barbers — Lista todos los barberos ordenados alfabéticamente
exports.listBarbers = async (req, res) => {
  try {
    const barbers = await Barber.find().sort({ nombre: 1 });
    res.render('barbers/index', { barbers, user: req.session.userName });
  } catch (error) {
    res.status(500).render('services/index', {
      services: [],
      user: req.session.userName,
      error: 'Error al listar barberos: ' + error.message
    });
  }
};

// GET /barbers/new — Muestra formulario vacío para registrar barbero
exports.getCreateForm = (req, res) => {
  res.render('barbers/create', { error: null, data: {} });
};

// POST /barbers — Valida cédula, unicidad, email y categoría antes de insertar
exports.createBarber = async (req, res) => {
  const { nombre, cedula, email, telefono, categoria } = req.body;
  const formData = { nombre, cedula, email, telefono, categoria };

  try {
    // 1. Validación de cédula ecuatoriana (algoritmo Módulo 10)
    if (!validarCedulaEcuatoriana(cedula)) {
      return res.render('barbers/create', {
        error: '🚨 [Error Back-End]: La cédula "' + (cedula || '') + '" no es válida según el algoritmo de verificación del Registro Civil ecuatoriano (módulo 10).',
        data: formData
      });
    }

    // 2. Evita duplicados de cédula en MongoDB
    const cedulaExistente = await Barber.findOne({ cedula: cedula.trim() });
    if (cedulaExistente) {
      return res.render('barbers/create', {
        error: '🚨 [Error Back-End]: Ya existe un barbero registrado con la cédula ' + cedula,
        data: formData
      });
    }

    // 3. Validación de formato de email
    if (!validarEmail(email)) {
      return res.render('barbers/create', {
        error: 'El formato del correo electrónico no es válido (ejemplo@dominio.com).',
        data: formData
      });
    }

    // 4. Evita duplicados de correo electrónico
    const emailExistente = await Barber.findOne({ email: email.toLowerCase().trim() });
    if (emailExistente) {
      return res.render('barbers/create', {
        error: 'Ya existe un barbero registrado con el correo ' + email,
        data: formData
      });
    }

    // 5. Verifica que la categoría pertenezca a los 3 niveles válidos
    const categoriasValidas = ['Junior', 'Senior', 'Master'];
    if (!categoriasValidas.includes(categoria)) {
      return res.render('barbers/create', {
        error: 'La categoría debe ser Junior, Senior o Master.',
        data: formData
      });
    }

    // Inserta el barbero normalizando espacios y minúsculas en el correo
    await Barber.create({
      nombre: nombre.trim(),
      cedula: cedula.trim(),
      email: email.toLowerCase().trim(),
      telefono: telefono.trim(),
      categoria
    });

    res.redirect('/barbers');
  } catch (error) {
    res.render('barbers/create', {
      error: 'Error al registrar barbero: ' + error.message,
      data: formData
    });
  }
};

// GET /barbers/edit/:id — Carga los datos del barbero en el formulario de edición
exports.getEditForm = async (req, res) => {
  try {
    const barber = await Barber.findById(req.params.id);
    if (!barber) return res.redirect('/barbers');
    res.render('barbers/edit', { barber, error: null });
  } catch (error) {
    res.redirect('/barbers');
  }
};

// POST /barbers/update/:id — Revalida cédula y correo (excluyendo al barbero actual con $ne) y actualiza
exports.updateBarber = async (req, res) => {
  const { nombre, cedula, email, telefono, categoria } = req.body;
  const barberId = req.params.id;

  try {
    if (!validarCedulaEcuatoriana(cedula)) {
      const barber = await Barber.findById(barberId);
      return res.render('barbers/edit', {
        barber: { ...barber.toObject(), nombre, cedula, email, telefono, categoria },
        error: '🚨 [Error Back-End]: La cédula "' + cedula + '" es inválida según el algoritmo del Registro Civil.'
      });
    }

    const cedulaExistente = await Barber.findOne({ cedula: cedula.trim(), _id: { $ne: barberId } });
    if (cedulaExistente) {
      const barber = await Barber.findById(barberId);
      return res.render('barbers/edit', {
        barber: { ...barber.toObject(), nombre, cedula, email, telefono, categoria },
        error: '🚨 [Error Back-End]: Ya existe otro barbero registrado con esa cédula.'
      });
    }

    if (!validarEmail(email)) {
      const barber = await Barber.findById(barberId);
      return res.render('barbers/edit', {
        barber: { ...barber.toObject(), nombre, cedula, email, telefono, categoria },
        error: 'El formato del email no es válido.'
      });
    }

    const emailExistente = await Barber.findOne({ email: email.toLowerCase().trim(), _id: { $ne: barberId } });
    if (emailExistente) {
      const barber = await Barber.findById(barberId);
      return res.render('barbers/edit', {
        barber: { ...barber.toObject(), nombre, cedula, email, telefono, categoria },
        error: 'Ya existe otro barbero registrado con ese email.'
      });
    }

    await Barber.findByIdAndUpdate(barberId, {
      nombre: nombre.trim(),
      cedula: cedula.trim(),
      email: email.toLowerCase().trim(),
      telefono: telefono.trim(),
      categoria
    });

    res.redirect('/barbers');
  } catch (error) {
    const barber = await Barber.findById(barberId);
    res.render('barbers/edit', { barber, error: 'Error al actualizar: ' + error.message });
  }
};

/**
 * POST /barbers/delete/:id — Elimina al barbero únicamente si no tiene citas activas
 * (pendientes o confirmadas) asignadas.
 */
exports.deleteBarber = async (req, res) => {
  try {
    const Appointment = require('../models/Appointment');
    const activas = await Appointment.countDocuments({
      barbero: req.params.id,
      estado: { $in: ['pendiente', 'confirmada'] }
    });
    if (activas > 0) {
      return res.status(400).send('No se puede eliminar: el barbero tiene citas activas. <a href="/barbers">Volver</a>');
    }
    await Barber.findByIdAndDelete(req.params.id);
    res.redirect('/barbers');
  } catch (error) {
    res.redirect('/barbers');
  }
};
