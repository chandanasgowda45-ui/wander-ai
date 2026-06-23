const express = require('express');
const aiController = require('./aiController');

const router = express.Router();

// Authentication middleware disabled for stabilization/testing
// router.use(authMiddleware.protect);

router.post('/chat', aiController.getChatResponse);

module.exports = router;