// Polyline decoding algorithm (Standard Google Maps encoding)
function decodePolyline(str) {
  let index = 0, lat = 0, lng = 0;
  const coordinates = [];
  while (index < str.length) {
    let b, shift = 0, result = 0;
    do {
      b = str.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = ((result & 1) ? ~(result >> 1) : (result >> 1));
    lat += dlat;

    shift = 0, result = 0;
    do {
      b = str.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = ((result & 1) ? ~(result >> 1) : (result >> 1));
    lng += dlng;

    coordinates.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return coordinates;
}

// Strip HTML tags from Google instructions
function stripHtml(html) {
  return html.replace(/<[^>]*>?/gm, '');
}

async function fetchFromGoogleDirections(originLat, originLng, destLat, destLng, mode, apiKey) {
  const gMode = mode === 'walking' ? 'walking' : 'driving';
  const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${originLat},${originLng}&destination=${destLat},${destLng}&mode=${gMode}&key=${apiKey}`;

  const response = await fetch(url, {
    headers: {
      'User-Agent': 'WanderAI/1.0 (https://github.com/your-repo)',
      'Accept': 'application/json'
    }
  });
  const data = await response.json();

  if (data.status !== 'OK') {
    throw new Error(`Google Directions API Error: ${data.status} - ${data.error_message || ''}`);
  }

  const route = data.routes[0];
  const leg = route.legs[0];

  const steps = leg.steps.map(step => ({
    instruction: stripHtml(step.html_instructions),
    distanceText: step.distance.text
  }));

  return {
    distanceText: leg.distance.text,
    durationText: leg.duration.text,
    distanceMeters: leg.distance.value,
    durationSeconds: leg.duration.value,
    mode: gMode,
    polyline: decodePolyline(route.overview_polyline.points),
    steps,
    source: 'google'
  };
}

async function fetchFromOSRM(originLat, originLng, destLat, destLng, mode) {
  const osrmMode = mode === 'walking' ? 'foot' : 'driving';
  // Note: OSRM uses Longitude,Latitude order
  const url = `http://router.project-osrm.org/route/v1/${osrmMode}/${originLng},${originLat};${destLng},${destLat}?steps=true&geometries=polyline&overview=full`;

  const response = await fetch(url, {
    headers: {
      'User-Agent': 'WanderAI/1.0',
      'Accept': 'application/json'
    }
  });
  const data = await response.json();

  if (data.code !== 'Ok') {
    throw new Error(`OSRM API Error: ${data.code} - ${data.message || ''}`);
  }

  const route = data.routes[0];
  const distanceMeters = route.distance;
  const durationSeconds = route.duration;

  // Format distance
  let distanceText = '';
  if (distanceMeters >= 1000) {
    distanceText = (distanceMeters / 1000).toFixed(1) + ' km';
  } else {
    distanceText = Math.round(distanceMeters) + ' m';
  }

  // Format duration
  let durationText = '';
  const minutes = Math.round(durationSeconds / 60);
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    durationText = `${hours} hr ${mins} min`;
  } else {
    durationText = `${minutes > 0 ? minutes : 1} min`;
  }

  const steps = route.legs[0].steps
    .filter(step => step.maneuver && step.maneuver.type !== 'arrive')
    .map(step => {
      let instruction = step.name ? `Head towards ${step.name}` : 'Continue straight';
      if (step.maneuver.type === 'turn') {
        instruction = `Turn ${step.maneuver.modifier} onto ${step.name || 'unnamed road'}`;
      }
      return {
        instruction,
        distanceText: Math.round(step.distance) + ' m'
      };
    });

  return {
    distanceText,
    durationText,
    distanceMeters,
    durationSeconds,
    mode: mode === 'walking' ? 'walking' : 'driving',
    polyline: decodePolyline(route.geometry),
    steps,
    source: 'osrm'
  };
}

exports.getRoute = async (originLat, originLng, destLat, destLng, mode = 'driving') => {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  const isGoogleKeyValid = apiKey && apiKey.length > 20 && !apiKey.includes('your_google_maps_api_key_here');

  let result = null;

  if (isGoogleKeyValid) {
    try {
      console.log(`Attempting Google Directions API for ${mode} route...`);
      result = await fetchFromGoogleDirections(originLat, originLng, destLat, destLng, mode, apiKey);
    } catch (error) {
      console.error('Google Directions API failed:', error.message);
    }
  }

  if (!result) {
    try {
      console.log(`Falling back to OSRM API for ${mode} route...`);
      result = await fetchFromOSRM(originLat, originLng, destLat, destLng, mode);
    } catch (error) {
      console.error('OSRM API failed:', error.message);
      throw new Error('Unable to calculate route from any provider.');
    }
  }

  return result;
};
