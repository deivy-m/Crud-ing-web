const User = require('../models/User');

exports.getLogin = (req, res) => res.render('auth/login', { error: null });
exports.getRegister = (req, res) => res.render('auth/register', { error: null });

exports.postRegister = async (req, res) => {
  try {
    const { nombre, email, password } = req.body;
    // El registro público siempre crea clientes (el rol admin se asigna con scripts/seedAdmin.js)
    await User.create({ nombre, email, password, rol: 'cliente' });
    res.redirect('/auth/login');
  } catch (error) {
    res.render('auth/register', { error: 'Error al registrar usuario: ' + error.message });
  }
};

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

exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.redirect('/auth/login');
  });
};