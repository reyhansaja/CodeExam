const { ReviewFile, User, Review } = require('../models');
const { Op } = require('sequelize');

function sanitizeCode(code, filepath = '') {
  if (!code) return '';
  let sanitized = code;
  const ext = filepath.split('.').pop().toLowerCase();

  if (['js', 'jsx', 'ts', 'tsx', 'java', 'cpp', 'c', 'cs', 'go', 'php'].includes(ext)) {
    // Hapus multi-line comments
    sanitized = sanitized.replace(/\/\*[\s\S]*?\*\//g, '');
    // Hapus single-line comments
    sanitized = sanitized.replace(/\/\/.*$/gm, '');
  } else if (ext === 'py') {
    // Hapus multi-line comments
    sanitized = sanitized.replace(/"""[\s\S]*?"""/g, '');
    sanitized = sanitized.replace(/'''[\s\S]*?'''/g, '');
    // Hapus single-line comments
    sanitized = sanitized.replace(/#.*$/gm, '');
  }

  // Hapus semua spasi, tab, newlines
  sanitized = sanitized.replace(/\s+/g, '');
  return sanitized;
}

function getNGrams(text, n = 9) {
  const nGrams = new Set();
  if (text.length < n) {
    if (text.length > 0) nGrams.add(text);
    return nGrams;
  }
  for (let i = 0; i <= text.length - n; i++) {
    nGrams.add(text.substring(i, i + n));
  }
  return nGrams;
}

function calculateJaccard(setA, setB) {
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersectionCount = 0;
  for (const item of setA) {
    if (setB.has(item)) {
      intersectionCount++;
    }
  }
  const unionCount = setA.size + setB.size - intersectionCount;
  return unionCount === 0 ? 0 : (intersectionCount / unionCount);
}

const checkPlagiarism = async (uploadedFiles, currentUserId) => {
  try {
    // Ambil semua file source code yang pernah diunggah oleh mahasiswa lain
    const otherFiles = await ReviewFile.findAll({
      where: {
        userId: {
          [Op.ne]: currentUserId,
        },
      },
      include: [
        {
          model: User,
          as: 'uploader',
          attributes: ['nama', 'nim', 'asalKampus'],
        },
        {
          model: Review,
          as: 'review',
          attributes: ['filename'],
        }
      ],
    });

    if (otherFiles.length === 0) {
      return {
        persen: 0,
        parameter: 'aman',
        detail: [],
      };
    }

    let maxSimilarity = 0;
    const matches = [];

    // Bandingkan setiap file baru dengan file di DB
    for (const file of uploadedFiles) {
      const sanitizedSource = sanitizeCode(file.content, file.filepath);
      const sourceNGrams = getNGrams(sanitizedSource, 9);

      for (const dbFile of otherFiles) {
        const sanitizedDb = sanitizeCode(dbFile.content, dbFile.filepath);
        const dbNGrams = getNGrams(sanitizedDb, 9);

        const similarity = Math.round(calculateJaccard(sourceNGrams, dbNGrams) * 100);

        if (similarity > 10) { // Kemiripan di atas 10% dicatat
          matches.push({
            myFile: file.filepath,
            matchedFile: dbFile.filepath,
            matchedUser: dbFile.uploader ? dbFile.uploader.nama : 'Mahasiswa Lain',
            matchedUserNim: dbFile.uploader ? dbFile.uploader.nim : '-',
            matchedUserKampus: dbFile.uploader ? dbFile.uploader.asalKampus : '-',
            matchedReviewFilename: dbFile.review ? dbFile.review.filename : 'Project',
            similarity: similarity,
          });

          if (similarity > maxSimilarity) {
            maxSimilarity = similarity;
          }
        }
      }
    }

    // Urutkan kecocokan dari persen tertinggi
    matches.sort((a, b) => b.similarity - a.similarity);

    // Kategori: Aman (< 20%), Menengah (20% - 60%), Berat (> 60%)
    let parameter = 'aman';
    if (maxSimilarity > 60) {
      parameter = 'berat';
    } else if (maxSimilarity >= 20) {
      parameter = 'menengah';
    }

    return {
      persen: maxSimilarity,
      parameter,
      detail: matches.slice(0, 10), // Batasi 10 relasi kecocokan teratas
    };
  } catch (error) {
    console.error('Error plagiarism check:', error);
    return {
      persen: 0,
      parameter: 'aman',
      detail: [],
      error: error.message,
    };
  }
};

module.exports = {
  checkPlagiarism,
  sanitizeCode,
  getNGrams,
  calculateJaccard,
};
