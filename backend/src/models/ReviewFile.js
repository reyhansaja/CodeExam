const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const ReviewFile = sequelize.define('ReviewFile', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  reviewId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'review_id',
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: 'user_id',
  },
  filepath: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
});

module.exports = ReviewFile;
