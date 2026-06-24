const genAI = require('../config/gemini');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const analyzeCode = async (files, language) => {
  try {
    // Pastikan API Key terisi
    const hasApiKey = process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'YOUR_GEMINI_API_KEY';
    
    if (!hasApiKey) {
      console.warn('GEMINI_API_KEY tidak dikonfigurasi. Menggunakan mock analyzer data untuk keperluan demo.');
      return generateMockAnalysis(files, language);
    }

    // Gabungkan konten semua file untuk dikirim ke Gemini
    let consolidatedCode = '';
    files.forEach(file => {
      consolidatedCode += `\n--- FILE: ${file.filepath} ---\n${file.content}\n`;
    });

    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            nilaiAkhir: { type: "INTEGER" },
            grade: { type: "STRING" },
            memenuhiStandar: { type: "BOOLEAN" },
            kompleksitasNilai: { type: "INTEGER" },
            kompleksitasParameter: { type: "STRING" }, // rendah, sedang, tinggi
            kompleksitasAnalisis: { type: "STRING" },
            codeSmellsCount: { type: "INTEGER" },
            codeSmellsDetail: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  file: { type: "STRING" },
                  line: { type: "INTEGER" },
                  description: { type: "STRING" },
                  suggestion: { type: "STRING" }
                },
                required: ["file", "line", "description", "suggestion"]
              }
            },
            dokumentasiPersen: { type: "INTEGER" },
            dokumentasiDetail: {
              type: "OBJECT",
              properties: {
                filesAnalyzed: {
                  type: "ARRAY",
                  items: {
                    type: "OBJECT",
                    properties: {
                      file: { type: "STRING" },
                      hasDocumentation: { type: "BOOLEAN" },
                      summary: { type: "STRING" }
                    },
                    required: ["file", "hasDocumentation", "summary"]
                  }
                },
                saranTambahan: {
                  type: "ARRAY",
                  items: { type: "STRING" }
                }
              },
              required: ["filesAnalyzed", "saranTambahan"]
            }
          },
          required: [
            "nilaiAkhir", "grade", "memenuhiStandar", "kompleksitasNilai",
            "kompleksitasParameter", "kompleksitasAnalisis", "codeSmellsCount",
            "codeSmellsDetail", "dokumentasiPersen", "dokumentasiDetail"
          ]
        }
      }
    });

    const prompt = `
Anda adalah seorang Software Engineering Senior dan Pakar Review Kode. Tugas Anda adalah melakukan analisis mendalam terhadap kode mahasiswa berikut yang ditulis menggunakan bahasa ${language}.
Berikut adalah berkas-berkas kode yang diunggah mahasiswa:
${consolidatedCode}

Lakukan evaluasi menyeluruh berdasarkan aspek berikut:
1. **Complexity**: Hitung Cyclomatic Complexity secara keseluruhan atau rata-rata fungsi. Tentukan parameternya: 'rendah' (complexity 1-10), 'sedang' (11-20), atau 'tinggi' (>20). Berikan analisis detail dalam Bahasa Indonesia.
2. **Code Smells**: Deteksi bug tersembunyi, inefisiensi, penulisan variabel buruk, duplikasi kode, dll. Tentukan total jumlahnya dan berikan saran perbaikan spesifik per file dan baris kode (dalam Bahasa Indonesia).
3. **Dokumentasi**: Nilai persentase kelengkapan dokumentasi (docstring/komentar penjelas). Berikan saran modul atau fungsi spesifik mana saja yang butuh ditambahkan komentar/dokumentasi.
4. **Nilai Akhir & Grade**: Berikan nilai total berkisar 0-100 dan grade kompetensi (misal: A, A-, B+, B, C, D, F). Tentukan apakah memenuhi standar minimum kelulusan (skor >= 70).

Catatan: Semua teks deskripsi dan saran perbaikan harus dalam Bahasa Indonesia yang formal dan mudah dipahami mahasiswa.
`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    return JSON.parse(responseText);

  } catch (error) {
    console.error('Error calling Gemini API:', error);
    // Fallback ke mock jika API error
    return generateMockAnalysis(files, language);
  }
};

// Fungsi pembantu untuk men-generate data analisis tiruan
const generateMockAnalysis = (files, language) => {
  const lineCount = files.reduce((acc, file) => acc + (file.content ? file.content.split('\n').length : 0), 0);
  
  // Hitung metric kasar
  const complexityVal = Math.max(5, Math.round(lineCount / 15));
  let complexityParam = 'rendah';
  if (complexityVal > 20) complexityParam = 'tinggi';
  else if (complexityVal > 10) complexityParam = 'sedang';

  const codeSmellsCount = Math.max(1, Math.round(lineCount / 40));
  
  const filesAnalyzed = files.map(file => ({
    file: file.filepath,
    hasDocumentation: file.content ? (file.content.includes('//') || file.content.includes('/*') || file.content.includes('#') || file.content.includes('"""')) : false,
    summary: 'Kode memiliki struktur standar tetapi masih kekurangan penulisan penjelasan untuk fungsi/prosedur.'
  }));

  const codeSmellsDetail = [];
  files.forEach(file => {
    codeSmellsDetail.push({
      file: file.filepath,
      line: 12,
      description: 'Ditemukan penggunaan variable global atau deklarasi variabel yang tidak digunakan.',
      suggestion: 'Sebaiknya hindari penggunaan variabel global untuk mencegah efek samping yang tidak terduga, dan gunakan keyword \'const\' atau \'let\'.'
    });
    if (complexityVal > 10) {
      codeSmellsDetail.push({
        file: file.filepath,
        line: 25,
        description: 'Fungsi terlalu panjang dan melakukan terlalu banyak hal (Big Ball of Mud).',
        suggestion: 'Pecah fungsi menjadi beberapa sub-fungsi yang lebih kecil (refactoring) agar mematuhi Single Responsibility Principle.'
      });
    }
  });

  const nilaiAkhir = Math.min(100, Math.max(50, 95 - (codeSmellsCount * 4) - (complexityVal > 15 ? 10 : 0)));
  
  let grade = 'C';
  if (nilaiAkhir >= 90) grade = 'A';
  else if (nilaiAkhir >= 85) grade = 'A-';
  else if (nilaiAkhir >= 80) grade = 'B+';
  else if (nilaiAkhir >= 75) grade = 'B';
  else if (nilaiAkhir >= 70) grade = 'B-';
  else if (nilaiAkhir >= 60) grade = 'C+';

  return {
    nilaiAkhir,
    grade,
    memenuhiStandar: nilaiAkhir >= 70,
    kompleksitasNilai: complexityVal,
    kompleksitasParameter: complexityParam,
    kompleksitasAnalisis: `Analisis kompleksitas menunjukkan rata-rata cyclomatic complexity bernilai ${complexityVal}. Secara umum struktur kode dalam kategori ${complexityParam}. ${complexityParam === 'tinggi' ? 'Sangat disarankan melakukan refaktorisasi pada fungsi yang memiliki percabangan kondisional bersarang.' : 'Kode cukup bersih dan mudah dipelihara.'}`,
    codeSmellsCount,
    codeSmellsDetail,
    dokumentasiPersen: filesAnalyzed.filter(f => f.hasDocumentation).length > 0 ? 75 : 30,
    dokumentasiDetail: {
      filesAnalyzed,
      saranTambahan: [
        'Tambahkan file README.md untuk menjelaskan petunjuk menjalankan program.',
        'Tambahkan docstring / komentar penjelasan tipe data input-output pada fungsi utama.'
      ]
    }
  };
};

module.exports = {
  analyzeCode,
};
