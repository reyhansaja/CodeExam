const express = require('express');
const cors = require('cors');
const sequelize = require('./config/db');
require('./models'); // Load model & relasinya
const authRoutes = require('./routes/authRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routing
app.use('/api/auth', authRoutes);
app.use('/api/reviews', reviewRoutes);

// Health Check / Endpoint Utama
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Backend Code Review REST API is running!',
    timestamp: new Date()
  });
});

// Middleware Penanganan Error (Error Handler)
app.use((err, req, res, next) => {
  console.error(err.stack);
  
  // Penanganan error khusus Multer (misal file size limit)
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'Ukuran file terlalu besar. Batas maksimal adalah 10MB.' });
  }

  return res.status(500).json({
    message: 'Terjadi kesalahan internal pada server.',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// Sinkronisasi Database dan Menjalankan Server
const startServer = async () => {
  try {
    // Sinkronisasi tabel ke PostgreSQL database (create tables if they don't exist)
    await sequelize.authenticate();
    console.log('Koneksi ke PostgreSQL database berhasil terhubung.');
    
    await sequelize.sync({ force: false }); // Ubah ke true jika ingin drop & recreate tables pada restart
    console.log('Sinkronisasi model database berhasil dilakukan.');

    app.listen(PORT, () => {
      console.log(`Server sedang berjalan di port http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Gagal menghubungkan database atau menyalakan server:', error);
    process.exit(1);
  }
};

startServer();
