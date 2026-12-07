// ============================================================================
// scripts/seedAdmin.js — Utilidad de consola para asignar rol administrador
// Uso: node scripts/seedAdmin.js correo@ejemplo.com
// ============================================================================

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

(async () => {
  // Toma el correo pasado como argumento en la línea de comandos
  const email = process.argv[2];
  if (!email) {
    console.log('Indique el correo: node scripts/seedAdmin.js correo@ejemplo.com');
    process.exit(1);
  }

  // Conecta a MongoDB y actualiza únicamente el campo 'rol' del usuario encontrado
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const r = await User.updateOne({ email }, { $set: { rol: 'admin' } });
  console.log(r.matchedCount ? `✅ ${email} ahora es admin` : '❌ No existe un usuario con ese correo');
  await mongoose.disconnect();
})();
