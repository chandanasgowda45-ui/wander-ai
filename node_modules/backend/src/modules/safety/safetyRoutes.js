const express = require('express');
const safetyController = require('./safetyController');
const { protect } = require('../../middleware/authMiddleware');

const router = express.Router();

// POST /api/v1/safety/sos
router.post('/sos', protect, safetyController.triggerSOS);

module.exports = router;