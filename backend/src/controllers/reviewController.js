const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');
const { Review, ReviewFile, User } = require('../models');
const plagiarismService = require('../services/plagiarismService');
const analyzerService = require('../services/analyzerService');
const reportService = require('../services/reportService');

const uploadReview = async (req, res) => {
  let tempFilePath = null;
  try {
    const { language } = req.body;
    const userId = req.user.id;

    if (!req.file) {
      return res.status(400).json({ message: 'Berkas kode sumber harus diunggah.' });
    }

    tempFilePath = req.file.path;
    const originalName = req.file.originalname;
    const ext = path.extname(originalName).toLowerCase();

    if (!language) {
      // Hapus file sementara
      if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
      return res.status(400).json({ message: 'Bahasa pemrograman harus dipilih.' });
    }

    // List file kode yang diekstraksi/dibaca
    let filesToAnalyze = [];

    if (ext === '.zip') {
      try {
        const zip = new AdmZip(tempFilePath);
        const zipEntries = zip.getEntries();
        
        const allowedExtensions = [
          '.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.cpp', '.c', '.cs', '.go', '.php', '.html', '.css'
        ];

        zipEntries.forEach(entry => {
          // Lewati folder dan directory khusus/dependencies
          const isIgnoredDir = entry.entryName.includes('node_modules/') || 
                             entry.entryName.includes('.git/') || 
                             entry.entryName.includes('venv/') || 
                             entry.entryName.includes('__pycache__/') ||
                             entry.entryName.includes('dist/') ||
                             entry.entryName.includes('build/');

          if (!entry.isDirectory && !isIgnoredDir) {
            const fileExt = path.extname(entry.entryName).toLowerCase();
            if (allowedExtensions.includes(fileExt)) {
              filesToAnalyze.push({
                filepath: entry.entryName,
                content: entry.getData().toString('utf8'),
              });
            }
          }
        });
      } catch (err) {
        if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
        return res.status(400).json({ message: 'Gagal mengekstrak berkas ZIP.', error: err.message });
      }
    } else if (ext === '.rar') {
      if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
      return res.status(400).json({ 
        message: 'Format RAR tidak didukung penuh secara native di server. Silakan gunakan format .zip atau unggah berkas kode satuan (.js, .py, dll).' 
      });
    } else {
      // File satuan
      try {
        const content = fs.readFileSync(tempFilePath, 'utf8');
        filesToAnalyze.push({
          filepath: originalName,
          content: content,
        });
      } catch (err) {
        if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
        return res.status(500).json({ message: 'Gagal membaca berkas kode.', error: err.message });
      }
    }

    if (filesToAnalyze.length === 0) {
      if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
      return res.status(400).json({ 
        message: 'Tidak ditemukan berkas kode sumber yang didukung dalam unggahan Anda.' 
      });
    }

    // 1. Jalankan deteksi plagiarisme
    const plagiarismResult = await plagiarismService.checkPlagiarism(filesToAnalyze, userId);

    // 2. Jalankan analisis kode oleh Gemini AI
    const analysisResult = await analyzerService.analyzeCode(filesToAnalyze, language);

    // 3. Simpan review ke tabel Reviews
    const newReview = await Review.create({
      userId,
      filename: originalName,
      language,
      nilaiAkhir: analysisResult.nilaiAkhir,
      grade: analysisResult.grade,
      kompleksitasNilai: analysisResult.kompleksitasNilai,
      kompleksitasParameter: analysisResult.kompleksitasParameter,
      kompleksitasAnalisis: analysisResult.kompleksitasAnalisis,
      codeSmellsCount: analysisResult.codeSmellsCount,
      codeSmellsDetail: analysisResult.codeSmellsDetail,
      plagiarismePersen: plagiarismResult.persen,
      plagiarismeParameter: plagiarismResult.parameter,
      plagiarismeDetail: {
        persen: plagiarismResult.persen,
        parameter: plagiarismResult.parameter,
        detail: plagiarismResult.detail,
      },
      dokumentasiPersen: analysisResult.dokumentasiPersen,
      dokumentasiDetail: analysisResult.dokumentasiDetail,
    });

    // 4. Simpan setiap file berkas kode untuk basis data plagiarism check di masa depan
    const fileRecords = filesToAnalyze.map(file => ({
      reviewId: newReview.id,
      userId,
      filepath: file.filepath,
      content: file.content,
    }));
    await ReviewFile.bulkCreate(fileRecords);

    // Hapus file lokal sementara
    if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);

    return res.status(201).json({
      message: 'Analisis dan review kode selesai dilakukan!',
      review: newReview,
    });

  } catch (error) {
    console.error('Error Upload Review:', error);
    // Hapus file sementara jika masih ada
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }
    return res.status(500).json({ message: 'Terjadi kesalahan sistem saat memproses review kode.', error: error.message });
  }
};

const getHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const history = await Review.findAll({
      where: { userId },
      order: [['createdAt', 'DESC']],
    });

    return res.status(200).json(history);
  } catch (error) {
    console.error('Error Get History:', error);
    return res.status(500).json({ message: 'Gagal mengambil riwayat review.', error: error.message });
  }
};

const getDetail = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const review = await Review.findOne({
      where: { id },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['nama', 'nim', 'asalKampus', 'email'],
        }
      ]
    });

    if (!review) {
      return res.status(404).json({ message: 'Hasil review tidak ditemukan.' });
    }

    // Pastikan user hanya bisa melihat kodenya sendiri (atau jika admin kelak)
    if (review.userId !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Anda tidak memiliki hak akses untuk melihat review ini.' });
    }

    return res.status(200).json(review);
  } catch (error) {
    console.error('Error Get Detail:', error);
    return res.status(500).json({ message: 'Gagal mengambil detail review.', error: error.message });
  }
};

const downloadReport = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const review = await Review.findOne({ where: { id } });

    if (!review) {
      return res.status(404).json({ message: 'Hasil review tidak ditemukan.' });
    }

    if (review.userId !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Anda tidak memiliki hak akses untuk mengunduh laporan ini.' });
    }

    const user = await User.findByPk(review.userId);

    const pdfBuffer = await reportService.generatePdfReport(review, user);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=LaporanReview_${review.id}.pdf`);
    return res.send(pdfBuffer);

  } catch (error) {
    console.error('Error Download Report:', error);
    return res.status(500).json({ message: 'Gagal mengunduh laporan PDF.', error: error.message });
  }
};

module.exports = {
  uploadReview,
  getHistory,
  getDetail,
  downloadReport,
};
