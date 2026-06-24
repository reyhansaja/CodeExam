const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Review = sequelize.define('Review', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'user_id',
  },
  filename: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  language: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  nilaiAkhir: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'nilai_akhir',
  },
  grade: {
    type: DataTypes.STRING(10),
    allowNull: false,
  },
  kompleksitasNilai: {
    type: DataTypes.INTEGER,
    field: 'kompleksitas_nilai',
  },
  kompleksitasParameter: {
    type: DataTypes.STRING(20),
    field: 'kompleksitas_parameter',
  },
  kompleksitasAnalisis: {
    type: DataTypes.TEXT,
    field: 'kompleksitas_analisis',
  },
  codeSmellsCount: {
    type: DataTypes.INTEGER,
    field: 'code_smells_count',
  },
  codeSmellsDetail: {
    type: DataTypes.JSONB,
    field: 'code_smells_detail',
  },
  plagiarismePersen: {
    type: DataTypes.INTEGER,
    field: 'plagiarisme_persen',
  },
  plagiarismeParameter: {
    type: DataTypes.STRING(20),
    field: 'plagiarisme_parameter',
  },
  plagiarismeDetail: {
    type: DataTypes.JSONB,
    field: 'plagiarisme_detail',
  },
  dokumentasiPersen: {
    type: DataTypes.INTEGER,
    field: 'dokumentasi_persen',
  },
  dokumentasiDetail: {
    type: DataTypes.JSONB,
    field: 'dokumentasi_detail',
  },
});

module.exports = Review;
