import React, { createContext, useState, useContext, useEffect } from 'react';

const LocationContext = createContext();

export function LocationProvider({ children }) {
  const [coords, setCoords] = useState(null);
  const [addressString, setAddressString] = useState("Detecting...");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!navigator.geolocation) {
      setErrorMsg("Geolocation is not supported by your browser.");
      setAddressString("Location Unavailable");
      setLoading(false);
      return;
    }

    const handleSuccess = async (position) => {
      const { latitude, longitude } = position.coords;
      console.log("LOCATION RECEIVED:", latitude, longitude);
      setCoords({
        lat: latitude,
        lng: longitude
      });
      try {
        // Reverse Geocoding using Nominatim API
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10&addressdetails=1`,
          {
            headers: {
              'Accept-Language': 'en-US,en;q=0.9',
              'User-Agent': 'WanderAI-Travel-App/1.0'
            }
          }
        );
        const data = await response.json();

        let city = data.address.city || data.address.town || data.address.village || data.address.county || "Unknown City";
        let state = data.address.state || "";
        let country = data.address.country || "Unknown Country";

        const parts = [city, state, country].filter(Boolean);
        setAddressString(parts.join(', '));
        setErrorMsg("");
      } catch (err) {
        console.error("Failed to reverse geocode:", err);
        setAddressString("Coordinates Detected"); // Fallback if API fails
      } finally {
        setLoading(false);
      }
    };

    const handleError = (error) => {
      console.error("Geolocation Error:", error);
      switch (error.code) {
        case error.PERMISSION_DENIED:
          setErrorMsg("Location permission denied by user.");
          break;
        case error.POSITION_UNAVAILABLE:
          setErrorMsg("Location information is unavailable.");
          break;
        case error.TIMEOUT:
          setErrorMsg("The request to get user location timed out.");
          break;
        default:
          setErrorMsg("An unknown error occurred getting location.");
          break;
      }
      setAddressString("Location Disabled");
      setLoading(false);
    };

    navigator.geolocation.watchPosition(
      handleSuccess,
      handleError,
      {
        enableHighAccuracy: true,
        timeout: 30000,
        maximumAge: 0
      }
    );
  }, []);

  return (
    <LocationContext.Provider value={{ coords, addressString, loading, errorMsg }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useUserLocation() {
  return useContext(LocationContext);
}
