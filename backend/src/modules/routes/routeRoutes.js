const express = require('express');
const router = express.Router();
const routeController = require('./routeController');

// Route calculation endpoint (GET /api/v1/routes?originLat=...&originLng=...&destLat=...&destLng=...&mode=...)
router.get('/', routeController.getRoute);

module.exports = router;
