const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');

// Semua route review membutuhkan autentikasi token JWT
router.post('/upload', auth, upload.single('code'), reviewController.uploadReview);
router.get('/history', auth, reviewController.getHistory);
router.get('/:id', auth, reviewController.getDetail);
router.get('/:id/download', auth, reviewController.downloadReport);

module.exports = router;
