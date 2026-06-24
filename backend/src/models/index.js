const User = require('./User');
const Review = require('./Review');
const ReviewFile = require('./ReviewFile');

// Setup Associations
User.hasMany(Review, { foreignKey: 'userId', as: 'reviews', onDelete: 'CASCADE' });
Review.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Review.hasMany(ReviewFile, { foreignKey: 'reviewId', as: 'files', onDelete: 'CASCADE' });
ReviewFile.belongsTo(Review, { foreignKey: 'reviewId', as: 'review' });

User.hasMany(ReviewFile, { foreignKey: 'userId', as: 'uploadedFiles', onDelete: 'CASCADE' });
ReviewFile.belongsTo(User, { foreignKey: 'userId', as: 'uploader' });

module.exports = {
  User,
  Review,
  ReviewFile,
};
