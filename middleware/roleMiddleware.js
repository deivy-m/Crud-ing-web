// ============================================================================
// middleware/roleMiddleware.js — Control de acceso basado en roles (RBAC)
// Separa estrictamente las rutas del administrador de las rutas del cliente.
// ============================================================================

/**
 * Permite el paso únicamente a usuarios autenticados con rol 'admin'.
 * - Sin sesión: redirige al login.
 * - Si es cliente: lo devuelve a su panel (/cliente).
 */
exports.soloAdmin = (req, res, next) => {
  if (!req.session || !req.session.userId) return res.redirect('/auth/login');
  if (req.session.rol !== 'admin') return res.redirect('/cliente');
  next();
};

/**
 * Permite el paso únicamente a usuarios autenticados con rol 'cliente'.
 * - Sin sesión: redirige al login.
 * - Si es admin: lo devuelve a su panel (/dashboard).
 */
exports.soloCliente = (req, res, next) => {
  if (!req.session || !req.session.userId) return res.redirect('/auth/login');
  if (req.session.rol !== 'cliente') return res.redirect('/dashboard');
  next();
};
