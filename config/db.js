// ============================================================================
// config/db.js — Conexión a la base de datos MongoDB Atlas mediante Mongoose
// ============================================================================

const mongoose = require('mongoose');

/**
 * Conecta la aplicación a MongoDB Atlas usando la cadena definida en MONGO_URI.
 * Si la conexión falla, detiene el proceso para evitar que el servidor corra sin BD.
 */
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Base de datos MongoDB conectada exitosamente');
  } catch (error) {
    console.error('❌ Error al conectar a MongoDB:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
