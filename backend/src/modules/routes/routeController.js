const routeService = require('./routeService');

// Simple in-memory cache mapped by origin-dest-mode
const routeCache = new Map();

exports.getRoute = async (req, res, next) => {
  try {
    const { originLat, originLng, destLat, destLng, mode = 'driving' } = req.query;

    if (!originLat || !originLng || !destLat || !destLng) {
      return res.status(400).json({
        status: 'error',
        error: {
          code: 'MISSING_COORDINATES',
          message: 'originLat, originLng, destLat, and destLng are required query parameters.'
        }
      });
    }

    const oLat = parseFloat(originLat);
    const oLng = parseFloat(originLng);
    const dLat = parseFloat(destLat);
    const dLng = parseFloat(destLng);

    if (
      isNaN(oLat) || isNaN(oLng) || oLat < -90 || oLat > 90 || oLng < -180 || oLng > 180 ||
      isNaN(dLat) || isNaN(dLng) || dLat < -90 || dLat > 90 || dLng < -180 || dLng > 180
    ) {
      return res.status(400).json({
        status: 'error',
        error: {
          code: 'INVALID_COORDINATES',
          message: 'Coordinates must be valid numbers within realistic ranges.'
        }
      });
    }

    const cacheKey = `${oLat.toFixed(4)},${oLng.toFixed(4)}->${dLat.toFixed(4)},${dLng.toFixed(4)}-${mode}`;

    if (routeCache.has(cacheKey)) {
      console.log(`Serving route from cache: ${cacheKey}`);
      return res.status(200).json({
        status: 'success',
        data: routeCache.get(cacheKey)
      });
    }

    console.log(`Calculating new ${mode} route for ${cacheKey}...`);
    const result = await routeService.getRoute(oLat, oLng, dLat, dLng, mode);

    // Cache the result to prevent API spam (Keep up to 100 entries to prevent memory leak)
    if (routeCache.size > 100) {
      const firstKey = routeCache.keys().next().value;
      routeCache.delete(firstKey);
    }
    routeCache.set(cacheKey, result);

    return res.status(200).json({
      status: 'success',
      data: result
    });

  } catch (error) {
    next(error);
  }
};
