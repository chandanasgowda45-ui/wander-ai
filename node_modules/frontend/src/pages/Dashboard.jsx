import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, Navigation, MapPin, Star, Loader2, MapPinOff, Heart, Bookmark, Sparkles, Utensils, ShieldCheck, ShieldAlert } from 'lucide-react';
import { useUserLocation } from '../context/LocationContext.jsx';
import { useAuth } from '../context/AuthContext';
import GoogleMapView from '../components/GoogleMap.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { coords, addressString, loading: locationLoading, errorMsg: locationError } = useUserLocation();
  const [loading, setLoading] = useState(true);
  const [places, setPlaces] = useState([]);
  const [aiRecommendations, setAiRecommendations] = useState(null);
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);

  const [activeCategory, setActiveCategory] = useState("");
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [activeRoute, setActiveRoute] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [travelMode, setTravelMode] = useState('driving');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);

  // Category array definitions
  const CATEGORIES = [
    { id: "", label: "✨ All", icon: "🌍" },
    { id: "attraction", label: "Attractions", icon: "🏛️" },
    { id: "restaurant", label: "Dining", icon: "🍔" },
    { id: "hospital", label: "Medical", icon: "🏥" },
    { id: "police", label: "Police", icon: "👮" }
  ];

  // Fetch nearby places when coordinates or category change
  useEffect(() => {
    if (coords) {
      fetchNearbyPlaces(coords.lat, coords.lng, activeCategory);
      if (activeCategory) {
        saveSearchHistory(CATEGORIES.find(c => c.id === activeCategory)?.label || activeCategory);
      }
    } else if (!locationLoading) {
      // No coords available (error state) — stop loading
      setLoading(false);
    }
  }, [coords, activeCategory, locationLoading]);

  // Proactive AI Recommendations Effect
  //useEffect(() => {
  //if (coords && user && !aiRecommendations && !recommendationsLoading) {
  //fetchAIRecommendations();
  //}
  //}, [coords, user]);

  const fetchAIRecommendations = async () => {
    setRecommendationsLoading(true);
    try {
      const res = await fetch('/api/v1/ai/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location: addressString,
          coords,
          preferences: {
            favorites: user.favoritePlaces,
            saved: user.savedAttractions,
            history: user.searchHistory
          }
        })
      });
      if (!res.ok) throw new Error();
      const payload = await res.json();
      setAiRecommendations(payload.data);
    } catch (err) {
      console.error("Proactive AI suggestions failed");
      setErrorMessage("Local wisdom unavailable (Offline)");
      setTimeout(() => setErrorMessage(null), 4000);
    }
    finally { setRecommendationsLoading(false); }
  };

  const fetchNearbyPlaces = async (lat, lng, cat) => {
    setLoading(true);
    try {
      let url = `/api/v1/places/nearby?lat=${lat}&lng=${lng}`;
      if (cat) url += `&category=${cat}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Could not fetch nearby places.");
      const payload = await res.json();
      setPlaces(payload.data.places);
      setErrorMessage(null);
    } catch (err) {
      console.error("Failed to fetch places:", err);
      setErrorMessage("Maps Sync Failed. Displaying offline locations.");
      setPlaces([]);
    } finally {
      setLoading(false);
    }
  };

  // Persistence Helpers
  const saveSearchHistory = async (query) => {
    try {
      await fetch('/api/v1/users/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      });
    } catch (err) { console.error("Search history sync failed"); }
  };

  const trackRecentDestination = async (place) => {
    try {
      await fetch('/api/v1/users/recent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(place)
      });
    } catch (err) { console.error("Recent destination sync failed"); }
  };

  const togglePersonalization = async (endpoint, item, action) => {
    setIsSaving(true);
    try {
      const res = await fetch(`/api/v1/users/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...item, actionType: action })
      });
      if (!res.ok) throw new Error("Failed to update profile.");
      setStatusMessage(`${item.name} updated in your log.`);
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err) {
      setErrorMessage("Update failed. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePlaceSelect = (place) => {
    setSelectedPlace(place);
    setActiveRoute(null);
    if (place) trackRecentDestination(place);
  };

  const saveCurrentRoute = async () => {
    if (!activeRoute || !selectedPlace) return;
    setIsSaving(true);
    try {
      const res = await fetch('/api/v1/users/routes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destinationName: selectedPlace.name,
          routeData: activeRoute,
          savedAt: new Date()
        })
      });
      if (!res.ok) throw new Error();
      setStatusMessage("Route saved successfully!");
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err) {
      setErrorMessage("Could not save route. Database unavailable.");
    } finally {
      setIsSaving(false);
    }
  };

  // Fetch route when "Start Navigation" is clicked or coords/mode changes while navigating
  const fetchRoute = async (place, mode = travelMode) => {
    if (!coords || !place) return;
    setRouteLoading(true);
    try {
      const pLat = place.coordinates.latitude ?? place.coordinates[1];
      const pLng = place.coordinates.longitude ?? place.coordinates[0];
      const url = `/api/v1/routes?originLat=${coords.lat}&originLng=${coords.lng}&destLat=${pLat}&destLng=${pLng}&mode=${mode}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Google Maps API error.");
      const payload = await res.json();
      setActiveRoute(payload.data);
      setErrorMessage(null);
    } catch (err) {
      console.error("Failed to fetch route:", err);
      setErrorMessage("Route calculation failed. Check your internet connection.");
    } finally {
      setRouteLoading(false);
    }
  };

  useEffect(() => {
    if (activeRoute && selectedPlace) {
      fetchRoute(selectedPlace, travelMode);
    }
  }, [coords, travelMode]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Toast Notifications */}
      {statusMessage && (
        <div className="fixed top-20 right-6 z-[100] p-4 rounded-2xl bg-travel-sky text-slate-950 font-bold text-xs shadow-2xl animate-bounce-in">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="fixed top-20 right-6 z-[100] p-4 rounded-2xl bg-rose-500 text-white font-bold text-xs shadow-2xl animate-bounce-in">
          {errorMessage}
        </div>
      )}

      {/* Location Error Banner */}
      {(locationLoading || locationError) && (
        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-semibold flex items-start gap-2">
          {locationLoading ? (
            <Loader2 className="w-4.5 h-4.5 animate-spin mt-0.5" />
          ) : (
            <MapPinOff className="w-4.5 h-4.5 flex-shrink-0 mt-0.5" />
          )}
          <div className="flex-1">
            <p>{locationLoading ? 'Detecting your location...' : (locationError || 'Unable to determine your location.')}</p>
          </div>
        </div>
      )}

      {/* Polished Hero Header */}
      <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-slate-900 to-slate-950 border border-white/5 p-8 mb-4 shadow-glass">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Compass className="w-64 h-64 text-travel-sky rotate-12" />
        </div>

        <div className="relative z-10 space-y-4 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-travel-sky/10 border border-travel-sky/20 text-travel-sky text-[10px] font-bold uppercase tracking-widest">
            <Sparkles className="w-3 h-3" />
            Smart Tourist Companion Active
          </div>

          <h2 className="text-3xl md:text-4xl font-black text-white leading-tight">
            Welcome back, {user?.name?.split(' ')[0] || 'Traveler'}!
            <span className="block text-travel-sky mt-1">Ready to explore {addressString?.split(',')[0] || 'your surroundings'}?</span>
          </h2>

          <p className="text-slate-400 text-sm leading-relaxed">
            {coords
              ? `We've detected you're in ${addressString?.split(',')[1] || 'your current area'}. Based on your history with ${user?.searchHistory?.[0] || 'local landmarks'}, we've prepared a personalized guide.`
              : 'Grant location access to activate your personalized AI guide and discover local gems.'}
          </p >

          <div className="flex gap-3 pt-2">
            <button
              onClick={() => navigate('/chat')}
              className="px-4 py-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[11px] font-bold flex items-center gap-2 hover:bg-rose-500/20 transition-all"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              AI Safety Check
            </button>
          </div>
        </div >
      </div >

      {/* Proactive Recommendations Dashboard */}
      {
        recommendationsLoading && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
            {[1, 2, 3].map(i => (
              <div key={i} className="p-5 rounded-3xl bg-white/3 border border-white/5 space-y-4 h-32">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-slate-800" />
                  <div className="h-3 w-24 bg-slate-800 rounded" />
                </div>
                <div className="space-y-2">
                  <div className="h-2 w-full bg-slate-850 rounded" />
                  <div className="h-2 w-2/3 bg-slate-850 rounded" />
                </div>
              </div>
            ))}
          </div>
        )
      }

      {
        aiRecommendations && !recommendationsLoading && (
          <div className="space-y-4 animate-scale-up">
            <div className="flex items-center justify-between px-2">
              <h3 className="text-[11px] font-black text-white uppercase tracking-widest flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-travel-sky" />
                Today's Personalized Curations
              </h3>
              <span className="text-[9px] font-bold text-slate-500 italic">Updated real-time via GPS</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Hidden Gems Column */}
              <div className="p-5 rounded-3xl bg-white/3 border border-white/5 space-y-4 hover:bg-white/5 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-amber-500/10 flex items-center justify-center">
                    <Star className="w-4.5 h-4.5 text-amber-500" />
                  </div>
                  <h4 className="font-bold text-xs text-white">Must Sees & Hidden Gems</h4>
                </div>
                <div className="space-y-2">
                  {aiRecommendations.attractions?.map((item, i) => (
                    <p key={i} className="text-[11px] text-slate-400 leading-relaxed">
                      <span className="text-amber-500 font-bold">✦ {item.name}:</span> {item.description}
                    </p>
                  ))}
                </div>
              </div>

              {/* Food Column */}
              <div className="p-5 rounded-3xl bg-white/3 border border-white/5 space-y-4 hover:bg-white/5 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-travel-sky/10 flex items-center justify-center">
                    <Utensils className="w-4.5 h-4.5 text-travel-sky" />
                  </div>
                  <h4 className="font-bold text-xs text-white">Curated Local Tastes</h4>
                </div>
                <div className="space-y-2">
                  {aiRecommendations.food?.map((item, i) => (
                    <p key={i} className="text-[11px] text-slate-400 leading-relaxed">
                      <span className="text-travel-sky font-bold">✦ {item.name}:</span> {item.reason}
                    </p>
                  ))}
                </div>
              </div>

              {/* Wisdom/Safety Column */}
              <div className="p-5 rounded-3xl bg-travel-sky/5 border border-travel-sky/10 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-rose-500/10 flex items-center justify-center">
                    <ShieldCheck className="w-4.5 h-4.5 text-rose-500" />
                  </div>
                  <h4 className="font-bold text-xs text-white">Local Wisdom</h4>
                </div>
                <div className="space-y-3">
                  <div className="p-3 rounded-2xl bg-slate-900/50 space-y-1">
                    <p className="text-[9px] font-black text-rose-400 uppercase tracking-tighter">Pro Safety Tip</p>
                    <p className="text-[11px] text-slate-300 italic">"{aiRecommendations.safetyTip}"</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-900/50 space-y-1">
                    <p className="text-[9px] font-black text-travel-sky uppercase tracking-tighter">Customs & Etiquette</p>
                    <p className="text-[11px] text-slate-300">{aiRecommendations.customs}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      }

      {/* Category Horizontal Carousel */}
      <div className="flex gap-2.5 overflow-x-auto no-scrollbar py-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all duration-200 border ${activeCategory === cat.id
              ? 'bg-gradient-to-r from-travel-sky to-travel-skyDark border-travel-sky shadow-lg shadow-travel-sky/20 text-slate-950 scale-[1.02]'
              : 'bg-white/5 border-white/5 text-slate-350 hover:bg-white/10 hover:text-white'
              }`}
          >
            <span>{cat.icon}</span>
            <span>{cat.label}</span>
          </button>
        ))}
      </div>

      {/* Layout Split: Desktop 2-Columns */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">

        {/* LEFT COLUMN: Map View (Takes 3/5 width on desktop) */}
        <div className="md:col-span-3 flex flex-col space-y-4">
          <div className="relative w-full h-[280px] md:h-[400px] rounded-3xl overflow-hidden border border-slate-800/40 shadow-glass">

            <GoogleMapView
              coords={coords}
              locationLoading={locationLoading}
              locationError={locationError}
              places={places}
              selectedPlace={selectedPlace}
              onPlaceSelect={handlePlaceSelect}
              routePoints={activeRoute?.polyline || []}
            />

          </div>
        </div>

        {/* RIGHT COLUMN: Nearby places lists (Takes 2/5 width on desktop) */}
        <div className="md:col-span-2 space-y-4">
          <h3 className="font-extrabold text-sm text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <span>📍 Nearest Locations</span>
            {loading && <Loader2 className="w-3.5 h-3.5 text-travel-sky animate-spin" />}
          </h3>

          <div className="space-y-3 max-h-[350px] md:max-h-[400px] overflow-y-auto pr-1 no-scrollbar">
            {loading || locationLoading ? (
              <div className="py-12 text-center space-y-2">
                <Loader2 className="w-8 h-8 text-travel-sky animate-spin mx-auto" />
                <p className="text-xs text-slate-450">{locationLoading ? 'Detecting GPS location...' : 'Scanning spatial listings...'}</p>
              </div>
            ) : !coords ? (
              <div className="py-12 text-center space-y-2 rounded-2xl bg-white/3 border border-white/5 p-6">
                <MapPinOff className="w-8 h-8 text-slate-650 mx-auto" />
                <p className="text-xs text-slate-450 font-medium">Enable location access to discover nearby places.</p>
              </div>
            ) : places.length === 0 ? (
              <div className="py-12 text-center space-y-2 rounded-2xl bg-white/3 border border-white/5 p-6">
                <MapPin className="w-8 h-8 text-slate-650 mx-auto" />
                <p className="text-xs text-slate-450 font-medium">No places matching this category found in range.</p>
              </div>
            ) : (
              places.map((place, idx) => (
                <div
                  key={idx}
                  onClick={() => handlePlaceSelect(place)}
                  className={`p-4 rounded-2xl cursor-pointer glass-card flex flex-col space-y-3.5 ${selectedPlace?.name === place.name ? 'border-travel-sky/40 bg-white/5' : ''
                    }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-slate-800 text-travel-sky tracking-wider">
                        {place.category}
                      </span>
                      <h4 className="font-bold text-sm text-white mt-1.5">{place.name}</h4>
                      <p className="text-[11px] text-slate-400 mt-1 leading-normal line-clamp-1">{place.address}</p>
                    </div>
                    <div className="flex items-center gap-1 text-amber-400 text-xs font-bold">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      <span>{place.rating}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/5 pt-3">
                    <span className="text-[10px] text-slate-450 font-bold tracking-tight flex items-center gap-1">
                      <Navigation className="w-3 h-3 text-travel-trail" />
                      {place.distanceMeters >= 1000
                        ? `${(place.distanceMeters / 1000).toFixed(1)} km away`
                        : `${place.distanceMeters}m away`}
                    </span>
                    <span className="text-[10px] text-travel-sky font-extrabold tracking-tight">
                      ⏱️ {place.estimatedTravelTimeMinutes} min walk
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* BOTTOM MODAL: Detailed POI view */}
      {
        selectedPlace && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-end md:items-center justify-center p-4">
            <div className="w-full max-w-md rounded-t-3xl md:rounded-3xl glass-panel p-6 space-y-4 border border-slate-800 shadow-2xl relative">
              <button
                onClick={() => { handlePlaceSelect(null); }}
                className="absolute top-4 right-4 text-xs font-bold px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
              >
                ✕ Close
              </button>

              <span className="text-[9px] font-extrabold uppercase px-2.5 py-1 rounded-md bg-slate-850 text-travel-sky tracking-wider">
                {selectedPlace.category}
              </span>

              <div className="flex gap-2 float-right">
                <button
                  disabled={isSaving}
                  onClick={() => togglePersonalization('favorites', selectedPlace, 'add')}
                  className="p-2 rounded-xl bg-white/5 border border-white/5 text-rose-400 hover:bg-rose-500/10 transition-colors disabled:opacity-50">
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Heart className="w-4 h-4" />}
                </button>
                <button
                  disabled={isSaving}
                  onClick={() => togglePersonalization('attractions', selectedPlace, 'add')}
                  className="p-2 rounded-xl bg-white/5 border border-white/5 text-travel-sky hover:bg-travel-sky/10 transition-colors disabled:opacity-50">
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bookmark className="w-4 h-4" />}
                </button>
              </div>

              <div className="space-y-1">
                <h3 className="font-extrabold text-xl text-white tracking-tight leading-snug">{selectedPlace.name}</h3>
                <p className="text-xs text-travel-trail font-bold flex items-center gap-1">
                  <Navigation className="w-3 h-3" />
                  {selectedPlace.distanceMeters} meters away ({selectedPlace.estimatedTravelTimeMinutes} min walk)
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white/3 border border-white/5">
                <p className="text-xs text-slate-300 leading-relaxed font-sans">{selectedPlace.description}</p>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between items-center text-slate-400 py-1.5 border-b border-white/5">
                  <span>📍 Street Address</span>
                  <span className="font-semibold text-white max-w-[200px] truncate">{selectedPlace.address}</span>
                </div>
                <div className="flex justify-between items-center text-slate-400 py-1.5">
                  <span>⭐ Place Rating</span>
                  <span className="font-extrabold text-amber-400 flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    {selectedPlace.rating}
                  </span>
                </div>
              </div>

              {!activeRoute ? (
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => fetchRoute(selectedPlace)}
                    disabled={routeLoading}
                    className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-travel-sky to-travel-skyDark hover:opacity-95 text-slate-950 font-bold text-xs tracking-wider transition-opacity shadow-lg shadow-travel-sky/15 flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {routeLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4 fill-slate-950" />}
                    {routeLoading ? 'Calculating...' : 'Start Navigation'}
                  </button>
                </div>
              ) : (
                <div className="pt-2 border-t border-white/5 space-y-3">
                  <div className="flex justify-between items-center">
                    <h4 className="font-bold text-sm text-travel-sky">Active Route</h4>
                    <div className="flex gap-1 p-1 bg-white/5 rounded-lg">
                      <button
                        onClick={() => setTravelMode('driving')}
                        className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${travelMode === 'driving' ? 'bg-travel-sky text-slate-950' : 'text-slate-400 hover:text-white'}`}
                      >
                        Driving
                      </button>
                      <button
                        onClick={() => setTravelMode('walking')}
                        className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${travelMode === 'walking' ? 'bg-travel-sky text-slate-950' : 'text-slate-400 hover:text-white'}`}
                      >
                        Walking
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-between items-center bg-white/5 p-3 rounded-xl">
                    <div className="text-center flex-1">
                      <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">Distance</span>
                      <span className="block text-sm font-extrabold text-white mt-0.5">{activeRoute.distanceText}</span>
                    </div>
                    <div className="w-px h-8 bg-white/10"></div>
                    <div className="text-center flex-1">
                      <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">Est. Time</span>
                      <span className="block text-sm font-extrabold text-travel-sky mt-0.5">{activeRoute.durationText}</span>
                    </div>
                  </div>

                  <button
                    disabled={isSaving}
                    onClick={saveCurrentRoute}
                    className="w-full py-2 rounded-xl bg-white/5 border border-white/10 text-[10px] font-bold text-slate-300 hover:text-white transition-colors disabled:opacity-50"
                  >
                    {isSaving ? 'Processing...' : '💾 Save This Route to History'}
                  </button>

                  <div className="max-h-32 overflow-y-auto no-scrollbar space-y-2 pr-1 border border-white/5 rounded-xl p-2 bg-slate-950/30">
                    {activeRoute.steps.map((step, idx) => (
                      <div key={idx} className="flex gap-3 text-xs p-2 hover:bg-white/5 rounded-lg transition-colors">
                        <div className="flex-shrink-0 w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-bold text-slate-400">
                          {idx + 1}
                        </div>
                        <div className="flex-1 space-y-0.5">
                          <p className="text-slate-300">{step.instruction.replace(/<[^>]*>?/gm, '')}</p>
                          <p className="text-[10px] font-bold text-travel-sky">{step.distanceText}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
              }
            </div >
          </div >
        )}

    </div >
  );
}
