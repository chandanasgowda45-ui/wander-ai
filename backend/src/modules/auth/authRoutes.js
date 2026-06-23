const express = require('express');
const authController = require('./authController');
const authMiddleware = require('../../middleware/authMiddleware');

const router = express.Router();

router.post('/signup', authController.signup);
router.post('/login', authController.login);
router.get('/profile', authMiddleware.protect, authController.getProfile);

module.exports = router;
