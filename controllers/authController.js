// ============================================================================
// controllers/authController.js — Gestión de autenticación y sesiones
// ============================================================================

const User = require('../models/User');

// Muestra la vista de inicio de sesión
exports.getLogin = (req, res) => res.render('auth/login', { error: null });

// Muestra la vista de registro público
exports.getRegister = (req, res) => res.render('auth/register', { error: null });

/**
 * Registra un nuevo usuario en MongoDB.
 * Por seguridad, el registro público SIEMPRE asigna rol 'cliente'
 * (ignora cualquier intento de inyectar rol: 'admin' desde el cliente).
 */
exports.postRegister = async (req, res) => {
  try {
    const { nombre, email, password } = req.body;
    await User.create({ nombre, email, password, rol: 'cliente' });
    res.redirect('/auth/login');
  } catch (error) {
    res.render('auth/register', { error: 'Error al registrar usuario: ' + error.message });
  }
};

/**
 * Autentica al usuario verificando su correo y comparando el hash bcrypt de la contraseña.
 * Guarda userId, userName y rol en req.session y redirige según el rol:
 * - admin   -> /dashboard (panel de estadísticas)
 * - cliente -> /cliente   (catálogo y reservas)
 */
exports.postLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.render('auth/login', { error: 'Credenciales incorrectas' });
    }
    req.session.userId = user._id;
    req.session.userName = user.nombre;
    req.session.rol = user.rol;
    res.redirect(user.rol === 'admin' ? '/dashboard' : '/cliente');
  } catch (error) {
    res.render('auth/login', { error: 'Error en el servidor' });
  }
};

/**
 * Cierra la sesión destruyendo los datos en el servidor y redirigiendo al login.
 */
exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.redirect('/auth/login');
  });
};
