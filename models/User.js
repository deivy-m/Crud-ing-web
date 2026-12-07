// ============================================================================
// models/User.js — Modelo de Usuarios del sistema (Administradores y Clientes)
// Incluye encriptación automática de contraseñas con bcryptjs antes de guardar.
// ============================================================================

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  // Nombre completo mostrado en la barra superior y en el historial de citas
  nombre: { type: String, required: true },
  // Correo electrónico único usado como identificador de inicio de sesión
  email: { type: String, required: true, unique: true },
  // Contraseña almacenada siempre como hash bcrypt (nunca en texto plano)
  password: { type: String, required: true },
  // Rol del usuario: 'cliente' por defecto en el registro público; 'admin' solo por BD/script
  rol: { type: String, enum: ['admin', 'cliente'], default: 'cliente' }
});

// Hook pre-save: encripta la contraseña únicamente si es nueva o fue modificada
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Método de instancia: compara una contraseña ingresada en el login contra el hash guardado
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
