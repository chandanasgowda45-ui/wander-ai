const express = require('express');
const aiController = require('./aiController');
// Assuming a protect middleware exists in your auth module
const { protect } = require('../auth/authController');

const router = express.Router();

router.post('/chat', protect, aiController.getChatResponse);
router.post('/recommendations', protect, aiController.getRecommendations);

module.exports = router;