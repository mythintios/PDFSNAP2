const express = require('express');
const router = express.Router();
const multer = require('multer');
const pdfController = require('../controllers/pdfController');

// Use disk storage to handle larger files better and avoid RAM issues.
// 'uploads/' directory should exist (checked in analysis).
const upload = multer({ dest: 'uploads/' });

// POST /secure-pdf
router.post('/secure-pdf', upload.single('pdf'), pdfController.securePdf);

// POST /unlock-pdf
router.post('/unlock-pdf', upload.single('pdf'), pdfController.unlockPdf);

module.exports = router;