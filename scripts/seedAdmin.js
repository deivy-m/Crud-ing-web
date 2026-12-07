// Uso: node scripts/seedAdmin.js correo@ejemplo.com
// Convierte un usuario existente en administrador.
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

(async () => {
  const email = process.argv[2];
  if (!email) { console.log('Indique el correo: node scripts/seedAdmin.js correo@ejemplo.com'); process.exit(1); }
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const r = await User.updateOne({ email }, { $set: { rol: 'admin' } });
  console.log(r.matchedCount ? `✅ ${email} ahora es admin` : '❌ No existe un usuario con ese correo');
  await mongoose.disconnect();
})();
