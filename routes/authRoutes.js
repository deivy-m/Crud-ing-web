// ============================================================================
// routes/authRoutes.js — Rutas de autenticación (login, registro y logout)
// Montado en app.js bajo el prefijo /auth
// ============================================================================

const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

router.get('/login', authController.getLogin);         // Muestra formulario de login
router.post('/login', authController.postLogin);       // Procesa credenciales e inicia sesión
router.get('/register', authController.getRegister);   // Muestra formulario de registro de cliente
router.post('/register', authController.postRegister); // Crea cuenta nueva con rol 'cliente'
router.get('/logout', authController.logout);          // Destruye la sesión actual

module.exports = router;
