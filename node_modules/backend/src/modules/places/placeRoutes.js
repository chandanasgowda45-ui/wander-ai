const express = require('express');
const router = express.Router();
const placeController = require('./placeController');

// Nearby attractions endpoint (GET /api/v1/places/nearby?lat=...&lng=...&category=...)
router.get('/nearby', placeController.getNearbyPlaces);

module.exports = router;
