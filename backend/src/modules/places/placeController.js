const placesService = require('./placesService');

exports.getNearbyPlaces = async (req, res, next) => {
  try {
    const { lat, lng, radius = 5000, category } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        status: 'error',
        error: {
          code: 'MISSING_COORDINATES',
          message: 'Both latitude (lat) and longitude (lng) are required query parameters.'
        }
      });
    }

    const userLat = parseFloat(lat);
    const userLng = parseFloat(lng);
    const maxRadius = parseInt(radius, 10);

    if (isNaN(userLat) || isNaN(userLng) || userLat < -90 || userLat > 90 || userLng < -180 || userLng > 180) {
      return res.status(400).json({
        status: 'error',
        error: {
          code: 'INVALID_COORDINATES',
          message: 'Latitude must be between -90 and 90, Longitude between -180 and 180.'
        }
      });
    }

    console.log(`Fetching real nearby places for user coordinate [${userLat}, ${userLng}]...`);

    const result = await placesService.getRealNearbyPlaces(userLat, userLng, maxRadius, category);

    return res.status(200).json({
      status: 'success',
      data: {
        places: result.places,
        count: result.places.length,
        source: result.source
      }
    });

  } catch (error) {
    next(error);
  }
};
