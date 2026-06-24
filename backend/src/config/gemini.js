const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY') {
  console.warn('Peringatan: GEMINI_API_KEY belum dikonfigurasi di file .env. Pastikan Anda menyediakannya sebelum melakukan review.');
}

const genAI = new GoogleGenerativeAI(apiKey || 'dummy-key');

module.exports = genAI;
