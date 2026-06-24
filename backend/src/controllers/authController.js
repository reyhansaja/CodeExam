const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
require('dotenv').config();

const register = async (req, res) => {
  try {
    const { nama, tanggal_lahir, asal_kampus, nim, email, password, konfirmasi_password } = req.body;

    // 1. Validasi field wajib
    if (!nama || !tanggal_lahir || !asal_kampus || !nim || !email || !password || !konfirmasi_password) {
      return res.status(400).json({ message: 'Semua field pendaftaran harus diisi.' });
    }

    // 2. Validasi konfirmasi password
    if (password !== konfirmasi_password) {
      return res.status(400).json({ message: 'Konfirmasi password tidak cocok.' });
    }

    // 3. Validasi kekuatan password minimal
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password minimal terdiri dari 6 karakter.' });
    }

    // 4. Periksa apakah email atau nim sudah terdaftar
    const existingEmail = await User.findOne({ where: { email } });
    if (existingEmail) {
      return res.status(400).json({ message: 'Email sudah terdaftar.' });
    }

    const existingNim = await User.findOne({ where: { nim } });
    if (existingNim) {
      return res.status(400).json({ message: 'NIM sudah terdaftar.' });
    }

    // 5. Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 6. Simpan user baru
    const newUser = await User.create({
      nama,
      tanggalLahir: tanggal_lahir,
      asalKampus: asal_kampus,
      nim,
      email,
      password: hashedPassword,
      role: 'student',
    });

    // 7. Buat token JWT
    const token = jwt.sign(
      { id: newUser.id, email: newUser.email, role: newUser.role, nama: newUser.nama },
      process.env.JWT_SECRET || 'super_secret_jwt_key_code_review_app_2026',
      { expiresIn: '1d' }
    );

    return res.status(201).json({
      message: 'Registrasi berhasil!',
      token,
      user: {
        id: newUser.id,
        nama: newUser.nama,
        email: newUser.email,
        role: newUser.role,
        nim: newUser.nim,
      },
    });
  } catch (error) {
    console.error('Error Register:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan sistem saat registrasi.', error: error.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Validasi input
    if (!email || !password) {
      return res.status(400).json({ message: 'Email dan password harus diisi.' });
    }

    // 2. Cari user berdasarkan email
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(400).json({ message: 'Email atau password salah.' });
    }

    // 3. Verifikasi password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Email atau password salah.' });
    }

    // 4. Buat token JWT
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, nama: user.nama },
      process.env.JWT_SECRET || 'super_secret_jwt_key_code_review_app_2026',
      { expiresIn: '1d' }
    );

    return res.status(200).json({
      message: 'Login berhasil!',
      token,
      user: {
        id: user.id,
        nama: user.nama,
        email: user.email,
        role: user.role,
        nim: user.nim,
      },
    });
  } catch (error) {
    console.error('Error Login:', error);
    return res.status(500).json({ message: 'Terjadi kesalahan sistem saat login.', error: error.message });
  }
};

module.exports = {
  register,
  login,
};
