// Control de acceso por rol (se asume sesión iniciada)
exports.soloAdmin = (req, res, next) => {
  if (!req.session || !req.session.userId) return res.redirect('/auth/login');
  if (req.session.rol !== 'admin') return res.redirect('/cliente');
  next();
};

exports.soloCliente = (req, res, next) => {
  if (!req.session || !req.session.userId) return res.redirect('/auth/login');
  if (req.session.rol !== 'cliente') return res.redirect('/dashboard');
  next();
};
