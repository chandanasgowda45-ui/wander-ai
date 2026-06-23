import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSafety } from '../context/SafetyContext';
import { useUserLocation } from '../context/LocationContext';
import { ShieldAlert, ShieldCheck, MapPin, Phone, Navigation, Loader2, X, AlertTriangle, LifeBuoy, Building2, Pill, CheckCircle2 } from 'lucide-react';

const SafetyGuardian = () => {
    const { triggerSOS, isEmergencyActive, stopEmergency, loading: apiLoading, notificationStatus } = useSafety();
    const { coords, addressString } = useUserLocation();
    const navigate = useNavigate();

    const [isCountingDown, setIsCountingDown] = useState(false);
    const [countdown, setCountdown] = useState(10);
    const [nearbyPOIs, setNearbyPOIs] = useState([]);
    const [poiLoading, setPoiLoading] = useState(false);

    // Phase 2: Countdown Logic
    useEffect(() => {
        let timer;
        if (isCountingDown && countdown > 0) {
            timer = setInterval(() => setCountdown(prev => prev - 1), 1000);
        } else if (isCountingDown && countdown === 0) {
            handleConfirmSOS();
        }
        return () => clearInterval(timer);
    }, [isCountingDown, countdown]);

    // Phase 4: Fetch Emergency Services
    useEffect(() => {
        if (isEmergencyActive && coords) {
            fetchEmergencyPOIs();
        }
    }, [isEmergencyActive, coords]);

    const fetchEmergencyPOIs = async () => {
        setPoiLoading(true);
        try {
            const categories = ['hospital', 'police', 'pharmacy'];
            const results = await Promise.all(categories.map(async (cat) => {
                const res = await fetch(`/api/v1/places/nearby?lat=${coords.lat}&lng=${coords.lng}&category=${cat}`);
                const payload = await res.json();
                return payload.status === 'success' ? payload.data.places : [];
            }));
            setNearbyPOIs(results.flat().slice(0, 4));
        } catch (err) { console.error(err); }
        finally { setPoiLoading(false); }
    };

    const handleConfirmSOS = async () => {
        setIsCountingDown(false);
        const result = await triggerSOS();
        if (!result.success) alert(result.message);
    };

    return (
        <div className="p-6 max-w-2xl mx-auto space-y-6">
            <div className="space-y-1">
                <h1 className="text-2xl font-black text-white flex items-center gap-2">
                    <ShieldAlert className={isEmergencyActive ? "text-rose-500 animate-pulse" : "text-travel-sky"} />
                    Safety Guardian
                </h1>
                <p className="text-slate-400 text-sm">Real-time emergency monitoring and local responder access.</p>
            </div>

            {!isEmergencyActive && !isCountingDown ? (
                <div className="glass-panel p-12 rounded-[3rem] flex flex-col items-center justify-center space-y-8 border-rose-500/20">
                    <button
                        onClick={() => { setIsCountingDown(true); setCountdown(10); }}
                        className="w-52 h-52 rounded-full border-[12px] border-rose-500/10 bg-rose-600 text-white font-black text-5xl shadow-[0_0_50px_rgba(225,29,72,0.3)] hover:scale-105 active:scale-95 transition-all flex items-center justify-center"
                    >
                        SOS
                    </button>
                    <div className="text-center space-y-2">
                        <p className="text-white font-bold">Press for immediate assistance</p>
                        <p className="text-slate-500 text-xs max-w-[200px]">This will notify local authorities and your emergency contacts with your live location.</p>
                    </div>
                </div>
            ) : isCountingDown ? (
                /* Phase 2: Full Screen Countdown Modal Overlay */
                <div className="fixed inset-0 z-[200] bg-slate-950 flex flex-col items-center justify-center p-8 space-y-12">
                    <div className="relative">
                        <div className="w-64 h-64 rounded-full border-8 border-rose-500/20 flex items-center justify-center">
                            <span className="text-8xl font-black text-white">{countdown}</span>
                        </div>
                        <div className="absolute inset-0 rounded-full border-8 border-rose-500 border-t-transparent animate-spin" />
                    </div>

                    <div className="text-center space-y-4">
                        <h2 className="text-3xl font-black text-white">Triggering SOS...</h2>
                        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                            <p className="text-xs font-bold text-slate-400 uppercase">Your Current Location</p>
                            <p className="text-sm text-white font-medium">{addressString || 'Locating...'}</p>
                            <p className="text-[10px] font-mono text-travel-sky">{coords?.lat.toFixed(5)}, {coords?.lng.toFixed(5)}</p>
                        </div>
                    </div>

                    <div className="flex flex-col w-full gap-4 max-w-sm">
                        <button onClick={handleConfirmSOS} className="w-full py-4 rounded-2xl bg-rose-600 text-white font-bold text-lg shadow-lg">SEND NOW</button>
                        <button onClick={() => setIsCountingDown(false)} className="w-full py-4 rounded-2xl bg-white/10 text-white font-bold border border-white/10 flex items-center justify-center gap-2">
                            <X className="w-5 h-5" /> CANCEL SOS
                        </button>
                    </div>
                </div>
            ) : (
                /* Phase 4: Emergency Dashboard */
                <div className="space-y-6 animate-fade-in">
                    <div className="p-6 rounded-3xl bg-rose-600 border border-rose-500 shadow-xl space-y-4">
                        <div className="flex justify-between items-start">
                            <div className="flex items-center gap-3">
                                <AlertTriangle className="w-8 h-8 text-white animate-bounce" />
                                <div>
                                    <h2 className="text-xl font-black text-white uppercase italic tracking-tighter">🚨 Emergency Active</h2>
                                    <p className="text-rose-100 text-[10px] font-bold">CONTACTS NOTIFIED • LIVE TRACKING ON</p>
                                </div>
                            </div>
                            <button onClick={stopEmergency} className="px-4 py-2 rounded-xl bg-white text-rose-600 font-bold text-xs">STOP EMERGENCY</button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-3 space-y-2 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                            <h3 className="text-[10px] font-black text-emerald-400 uppercase tracking-widest flex items-center gap-2">
                                <CheckCircle2 className="w-3 h-3" /> Safety Checklist
                            </h3>
                            <ul className="text-[11px] text-emerald-100 space-y-1">
                                <li>✅ Emergency Event Created</li>
                                <li>✅ GPS Location Captured</li>
                                <li>✅ {notificationStatus.length > 0 ? "Emergency Contacts Notified" : "Notifying Contacts..."}</li>
                            </ul>
                        </div>

                        <div className="p-5 rounded-3xl glass-panel border border-white/10 space-y-3">
                            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                <MapPin className="w-3 h-3" /> Current Location
                            </h3>
                            <p className="text-sm text-white font-bold leading-tight">{addressString}</p>
                            <div className="flex gap-4">
                                <div><p className="text-[9px] text-slate-500 font-bold">LAT</p><p className="text-xs text-travel-sky font-mono">{coords?.lat.toFixed(5)}</p></div>
                                <div><p className="text-[9px] text-slate-500 font-bold">LNG</p><p className="text-xs text-travel-sky font-mono">{coords?.lng.toFixed(5)}</p></div>
                            </div>
                        </div>

                        <div className="p-5 rounded-3xl glass-panel border border-white/10 space-y-3">
                            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Notified Contacts</h3>
                            <div className="space-y-2">
                                {notificationStatus.map((notif, i) => (
                                    <div key={i} className="flex justify-between items-center text-[11px]">
                                        <span className="text-white font-bold">{notif.contactName}</span>
                                        <span className="text-emerald-400 uppercase font-black">{notif.status}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-3 md:col-span-1">
                            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Nearest Support</h3>
                            {poiLoading ? (
                                <div className="flex justify-center p-8"><Loader2 className="animate-spin text-travel-sky" /></div>
                            ) : (
                                <div className="space-y-2">
                                    {nearbyPOIs.map((poi, idx) => (
                                        <div key={idx} className="p-3 rounded-2xl bg-white/5 border border-white/5 flex justify-between items-center">
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 rounded-xl bg-rose-500/10">
                                                    {poi.category === 'hospital' ? <LifeBuoy className="w-4 h-4 text-rose-400" /> : <Building2 className="w-4 h-4 text-travel-sky" />}
                                                </div>
                                                <div>
                                                    <p className="text-xs font-bold text-white truncate max-w-[120px]">{poi.name}</p>
                                                    <p className="text-[9px] text-slate-500">{poi.distanceMeters}m away</p>
                                                </div>
                                            </div>
                                            <div className="flex gap-2">
                                                <button onClick={() => window.open(`tel:${poi.phoneNumber || '112'}`)} className="p-2 rounded-lg bg-white/5 text-travel-sky border border-white/5"><Phone className="w-3.5 h-3.5" /></button>
                                                <button onClick={() => navigate('/', { state: { selectedPlace: poi } })} className="p-2 rounded-lg bg-travel-sky text-slate-950"><Navigation className="w-3.5 h-3.5 fill-slate-950" /></button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SafetyGuardian;