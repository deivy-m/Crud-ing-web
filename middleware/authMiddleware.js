// ============================================================================
// middleware/authMiddleware.js — Verifica que exista una sesión activa
// ============================================================================

/**
 * Middleware de autenticación básica.
 * Comprueba si el usuario inició sesión (req.session.userId);
 * si no está autenticado, lo redirige a la pantalla de login.
 */
module.exports = (req, res, next) => {
  if (req.session && req.session.userId) {
    return next();
  }
  return res.redirect('/auth/login');
};
