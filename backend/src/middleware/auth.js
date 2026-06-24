const jwt = require('jsonwebtoken');
require('dotenv').config();

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Akses ditolak. Token tidak disediakan atau tidak valid.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'super_secret_jwt_key_code_review_app_2026');
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ message: 'Sesi kedaluwarsa atau token tidak valid.' });
  }
};

module.exports = authMiddleware;
