const express = require('express');
const itineraryController = require('./itineraryController');
const { protect } = require('../auth/authController');

const router = express.Router();

router.use(protect); // All itinerary routes are protected

router.post('/generate', itineraryController.generateItinerary);
router.route('/')
    .get(itineraryController.getMyItineraries)
    .post(itineraryController.saveItinerary);
router.delete('/:id', itineraryController.deleteItinerary);

module.exports = router;