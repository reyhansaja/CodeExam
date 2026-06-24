const PDFDocument = require('pdfkit');

const generatePdfReport = (review, user) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4', bufferPages: true });
      const buffers = [];

      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => {
        const pdfData = Buffer.concat(buffers);
        resolve(pdfData);
      });
      doc.on('error', (err) => reject(err));

      // Palette warna premium
      const colors = {
        primary: '#1E3A8A',     // Navy Blue
        secondary: '#4B5563',   // Slate Gray
        success: '#10B981',     // Emerald Green
        warning: '#F59E0B',     // Amber Yellow
        danger: '#EF4444',      // Rose Red
        bgCard: '#F3F4F6',      // Light Gray
        text: '#1F2937',        // Charcoal Dark
        white: '#FFFFFF'
      };

      // --- HEADER BANNER ---
      doc.rect(0, 0, 595.28, 100).fill(colors.primary);
      doc.fillColor(colors.white)
         .fontSize(20)
         .font('Helvetica-Bold')
         .text('LAPORAN REVIEW KODE MAHASISWA', 50, 35, { align: 'left' });
      doc.fontSize(10)
         .font('Helvetica')
         .text('Sistem Analisis Kode & Deteksi Plagiarisme Otomatis', 50, 60, { align: 'left' });

      // --- INFORMASI MAHASISWA ---
      doc.y = 120;
      doc.fillColor(colors.text)
         .fontSize(12)
         .font('Helvetica-Bold')
         .text('PROFIL SUBMISSION:', 50, doc.y);

      doc.moveTo(50, doc.y + 5).lineTo(545, doc.y + 5).strokeColor(colors.secondary).lineWidth(0.5).stroke();
      doc.y += 15;

      const profileY = doc.y;
      doc.fontSize(10)
         .font('Helvetica-Bold')
         .fillColor(colors.secondary)
         .text('Nama:', 50, profileY)
         .text('NIM:', 50, profileY + 15)
         .text('Asal Kampus:', 50, profileY + 30)
         .text('File Unggahan:', 320, profileY)
         .text('Bahasa:', 320, profileY + 15)
         .text('Tanggal Review:', 320, profileY + 30);

      const reviewDate = new Date(review.createdAt).toLocaleDateString('id-ID', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      doc.font('Helvetica')
         .fillColor(colors.text)
         .text(user.nama || '-', 130, profileY)
         .text(user.nim || '-', 130, profileY + 15)
         .text(user.asalKampus || '-', 130, profileY + 30)
         .text(review.filename || '-', 420, profileY)
         .text(review.language.toUpperCase() || '-', 420, profileY + 15)
         .text(reviewDate, 420, profileY + 30);

      // --- CARD RINGKASAN METRIK ---
      doc.y = profileY + 55;
      doc.fontSize(12)
         .font('Helvetica-Bold')
         .fillColor(colors.text)
         .text('RINGKASAN METRIK ANALISIS', 50, doc.y);
      doc.moveTo(50, doc.y + 5).lineTo(545, doc.y + 5).strokeColor(colors.secondary).lineWidth(0.5).stroke();
      doc.y += 15;

      // Desain Grid Card (5 Kolom Card Kecil)
      const startX = 50;
      const cardWidth = 92;
      const cardHeight = 70;
      const spacing = 8;
      const cardY = doc.y;

      // Card 1: Nilai Akhir
      doc.rect(startX, cardY, cardWidth, cardHeight).fill(colors.bgCard);
      doc.fillColor(colors.primary).fontSize(8).font('Helvetica-Bold').text('NILAI AKHIR', startX + 5, cardY + 10, { width: cardWidth - 10, align: 'center' });
      doc.fontSize(16).text(`${review.nilaiAkhir}/100`, startX + 5, cardY + 25, { width: cardWidth - 10, align: 'center' });
      doc.fontSize(9).fillColor(review.nilaiAkhir >= 70 ? colors.success : colors.danger)
         .text(`Grade: ${review.grade}`, startX + 5, cardY + 48, { width: cardWidth - 10, align: 'center' });

      // Card 2: Kompleksitas
      const x2 = startX + cardWidth + spacing;
      doc.rect(x2, cardY, cardWidth, cardHeight).fill(colors.bgCard);
      doc.fillColor(colors.primary).fontSize(8).font('Helvetica-Bold').text('KOMPLEKSITAS', x2 + 5, cardY + 10, { width: cardWidth - 10, align: 'center' });
      doc.fontSize(16).text(review.kompleksitasNilai.toString(), x2 + 5, cardY + 25, { width: cardWidth - 10, align: 'center' });
      const compColor = review.kompleksitasParameter === 'rendah' ? colors.success : (review.kompleksitasParameter === 'sedang' ? colors.warning : colors.danger);
      doc.fontSize(9).fillColor(compColor).text(review.kompleksitasParameter.toUpperCase(), x2 + 5, cardY + 48, { width: cardWidth - 10, align: 'center' });

      // Card 3: Plagiarisme
      const x3 = x2 + cardWidth + spacing;
      doc.rect(x3, cardY, cardWidth, cardHeight).fill(colors.bgCard);
      doc.fillColor(colors.primary).fontSize(8).font('Helvetica-Bold').text('PLAGIARISME', x3 + 5, cardY + 10, { width: cardWidth - 10, align: 'center' });
      doc.fontSize(16).text(`${review.plagiarismePersen}%`, x3 + 5, cardY + 25, { width: cardWidth - 10, align: 'center' });
      const plagColor = review.plagiarismeParameter === 'aman' ? colors.success : (review.plagiarismeParameter === 'menengah' ? colors.warning : colors.danger);
      doc.fontSize(9).fillColor(plagColor).text(review.plagiarismeParameter.toUpperCase(), x3 + 5, cardY + 48, { width: cardWidth - 10, align: 'center' });

      // Card 4: Code Smells
      const x4 = x3 + cardWidth + spacing;
      doc.rect(x4, cardY, cardWidth, cardHeight).fill(colors.bgCard);
      doc.fillColor(colors.primary).fontSize(8).font('Helvetica-Bold').text('CODE SMELLS', x4 + 5, cardY + 10, { width: cardWidth - 10, align: 'center' });
      doc.fontSize(16).text(review.codeSmellsCount.toString(), x4 + 5, cardY + 25, { width: cardWidth - 10, align: 'center' });
      doc.fontSize(9).fillColor(review.codeSmellsCount > 5 ? colors.danger : colors.success).text(review.codeSmellsCount > 5 ? 'PERLU FIX' : 'AMAN', x4 + 5, cardY + 48, { width: cardWidth - 10, align: 'center' });

      // Card 5: Dokumentasi
      const x5 = x4 + cardWidth + spacing;
      doc.rect(x5, cardY, cardWidth, cardHeight).fill(colors.bgCard);
      doc.fillColor(colors.primary).fontSize(8).font('Helvetica-Bold').text('DOKUMENTASI', x5 + 5, cardY + 10, { width: cardWidth - 10, align: 'center' });
      doc.fontSize(16).text(`${review.dokumentasiPersen}%`, x5 + 5, cardY + 25, { width: cardWidth - 10, align: 'center' });
      doc.fontSize(9).fillColor(review.dokumentasiPersen >= 75 ? colors.success : (review.dokumentasiPersen >= 40 ? colors.warning : colors.danger))
         .text(review.dokumentasiPersen >= 75 ? 'LENGKAP' : 'MINIM', x5 + 5, cardY + 48, { width: cardWidth - 10, align: 'center' });

      // --- SECTION: DETAIL ANALISIS KOMPLEKSITAS ---
      doc.y = cardY + cardHeight + 25;
      doc.fontSize(11)
         .font('Helvetica-Bold')
         .fillColor(colors.primary)
         .text('1. DETAIL ANALISIS KOMPLEKSITAS (CYCLOMATIC)', 50, doc.y);
      doc.moveTo(50, doc.y + 5).lineTo(545, doc.y + 5).strokeColor(colors.primary).lineWidth(0.5).stroke();
      doc.y += 12;

      doc.fontSize(10)
         .font('Helvetica')
         .fillColor(colors.text)
         .text(review.kompleksitasAnalisis || 'Tidak ada analisis kompleksitas.', 50, doc.y, { width: 495, align: 'justify' });

      // --- SECTION: DETEKSI PLAGIARISME ---
      doc.y += 25;
      doc.fontSize(11)
         .font('Helvetica-Bold')
         .fillColor(colors.primary)
         .text('2. INDIKASI DAN DETAIL DETEKSI PLAGIARISME', 50, doc.y);
      doc.moveTo(50, doc.y + 5).lineTo(545, doc.y + 5).strokeColor(colors.primary).lineWidth(0.5).stroke();
      doc.y += 12;

      const plagDesc = `Persentase kecocokan tertinggi proyek ini terhadap database repositori mahasiswa lain sebesar ${review.plagiarismePersen}%. Status indikasi: ${review.plagiarismeParameter.toUpperCase()}.`;
      doc.fontSize(10)
         .font('Helvetica')
         .fillColor(colors.text)
         .text(plagDesc, 50, doc.y, { width: 495 });
      doc.y += 10;

      if (review.plagiarismeDetail && review.plagiarismeDetail.detail && review.plagiarismeDetail.detail.length > 0) {
        doc.font('Helvetica-Bold').text('File yang terindikasi plagiarisme:', 50, doc.y);
        doc.y += 10;
        
        review.plagiarismeDetail.detail.forEach((item, index) => {
          if (doc.y > 720) { doc.addPage(); doc.y = 50; }
          doc.font('Helvetica-Bold').fontSize(9).text(`${index + 1}. Kemiripan ${item.similarity}%`, 60, doc.y);
          doc.font('Helvetica').fontSize(9)
             .text(`   - File Saya: ${item.myFile}`, 60, doc.y + 11)
             .text(`   - Pembanding: ${item.matchedFile} (oleh ${item.matchedUser} - NIM ${item.matchedUserNim} dari ${item.matchedUserKampus})`, 60, doc.y + 22);
          doc.y += 38;
        });
      } else {
        doc.font('Helvetica-Oblique').text('Aman. Tidak ada file kode yang memiliki kemiripan signifikan dengan mahasiswa lain.', 60, doc.y);
        doc.y += 15;
      }

      // --- SECTION: CODE SMELLS & SARAN AI ---
      if (doc.y > 600) { doc.addPage(); doc.y = 50; } else { doc.y += 15; }
      
      doc.fontSize(11)
         .font('Helvetica-Bold')
         .fillColor(colors.primary)
         .text('3. CODE SMELLS & REKOMENDASI PERBAIKAN AI', 50, doc.y);
      doc.moveTo(50, doc.y + 5).lineTo(545, doc.y + 5).strokeColor(colors.primary).lineWidth(0.5).stroke();
      doc.y += 12;

      if (review.codeSmellsDetail && review.codeSmellsDetail.length > 0) {
        review.codeSmellsDetail.forEach((smell, index) => {
          if (doc.y > 700) { doc.addPage(); doc.y = 50; }
          
          doc.rect(50, doc.y, 495, 45).fill(colors.bgCard);
          doc.fillColor(colors.text)
             .fontSize(9)
             .font('Helvetica-Bold')
             .text(`[${index + 1}] File: ${smell.file} (Baris: ${smell.line})`, 60, doc.y + 8)
             .font('Helvetica')
             .text(`Masalah: ${smell.description}`, 60, doc.y + 20, { width: 475 })
             .fillColor(colors.primary)
             .font('Helvetica-Bold')
             .text(`Saran AI: ${smell.suggestion}`, 60, doc.y + 32, { width: 475 });
          
          doc.y += 55;
        });
      } else {
        doc.font('Helvetica-Oblique').text('Luar biasa! Tidak terdeteksi adanya code smells kritis pada berkas kode Anda.', 60, doc.y);
        doc.y += 20;
      }

      // --- SECTION: EVALUASI DOKUMENTASI KODE ---
      if (doc.y > 620) { doc.addPage(); doc.y = 50; } else { doc.y += 10; }

      doc.fontSize(11)
         .font('Helvetica-Bold')
         .fillColor(colors.primary)
         .text('4. EVALUASI DOKUMENTASI DAN KOMENTAR KODE', 50, doc.y);
      doc.moveTo(50, doc.y + 5).lineTo(545, doc.y + 5).strokeColor(colors.primary).lineWidth(0.5).stroke();
      doc.y += 12;

      doc.fillColor(colors.text).font('Helvetica').fontSize(10);
      
      if (review.dokumentasiDetail && review.dokumentasiDetail.filesAnalyzed) {
        doc.text('Analisis Kelengkapan Dokumentasi File:', 50, doc.y);
        doc.y += 12;
        
        review.dokumentasiDetail.filesAnalyzed.forEach((item) => {
          if (doc.y > 720) { doc.addPage(); doc.y = 50; }
          doc.font('Helvetica-Bold').fontSize(9).text(`- File: ${item.file}`, 60, doc.y);
          doc.font('Helvetica').fontSize(9)
             .text(`  Status: ${item.hasDocumentation ? 'Memiliki Dokumentasi' : 'Tanpa Dokumentasi'} | Penilaian: ${item.summary}`, 60, doc.y + 11);
          doc.y += 26;
        });

        if (review.dokumentasiDetail.saranTambahan && review.dokumentasiDetail.saranTambahan.length > 0) {
          doc.y += 5;
          doc.font('Helvetica-Bold').fontSize(9).text('Rekomendasi Penambahan Dokumentasi oleh AI:', 50, doc.y);
          doc.y += 12;
          
          review.dokumentasiDetail.saranTambahan.forEach((saran) => {
            if (doc.y > 720) { doc.addPage(); doc.y = 50; }
            doc.font('Helvetica').fontSize(9).text(`* ${saran}`, 60, doc.y);
            doc.y += 12;
          });
        }
      } else {
        doc.text('Data evaluasi dokumentasi tidak lengkap.', 50, doc.y);
        doc.y += 15;
      }

      // --- FOOTER ---
      const pages = doc.bufferedPageRange();
      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);
        doc.rect(50, 790, 495, 0.5).fill(colors.secondary);
        doc.fillColor(colors.secondary)
           .fontSize(8)
           .text('Laporan ini dibuat secara otomatis oleh Platform Review Kode Mahasiswa - DeepMind Antigravity AI Engine.', 50, 795, { align: 'left' })
           .text(`Halaman ${i + 1} dari ${pages.count}`, 450, 795, { align: 'right' });
      }

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = {
  generatePdfReport,
};
