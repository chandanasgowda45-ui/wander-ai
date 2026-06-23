import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { MapPin, Calendar, DollarSign, Users, Briefcase, Loader2, Save, RefreshCw, ChevronRight, Map as MapIcon } from 'lucide-react';
import { useUserLocation } from '../context/LocationContext';

export default function ItineraryPlanner() {
    const navigate = useNavigate();
    const location = useLocation();
    const { coords, addressString } = useUserLocation();
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [statusMessage, setStatusMessage] = useState(null);
    const [errorMessage, setErrorMessage] = useState(null);
    const [formData, setFormData] = useState({
        city: '',
        days: 3,
        budget: 'Mid-range',
        style: 'Balanced',
        interests: 'History, Food, Art',
        groupType: 'Solo',
        transport: 'Public Transport'
    });

    const isDemo = location.state?.demoMode;

    const handleGenerate = async (e) => {
        e.preventDefault();

        if (isDemo) {
            setLoading(true);
            setTimeout(() => {
                setResult({
                    title: `${formData.city || 'Tokyo'} Explorer (DEMO)`,
                    summary: "A perfectly balanced journey curated for your demo preferences.",
                    days: [
                        {
                            day: 1,
                            schedule: [
                                { time: "09:00", activity: "Morning Landmark Visit", location: formData.city, estimatedTravelTime: "15 min", cost: "Free" },
                                { time: "13:00", activity: "Local Culinary Tour", location: formData.city, estimatedTravelTime: "10 min", cost: "$25" }
                            ],
                            meals: { breakfast: "Local Bakery", lunch: "Street Food Market", dinner: "High-rated Izakaya" }
                        }
                    ],
                    budgetBreakdown: { "Food": "$100", "Transport": "$30", "Sightseeing": "$50" }
                });
                setLoading(false);
            }, 1000);
            return;
        }

        setLoading(true);
        try {
            const res = await fetch('/api/v1/itineraries/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...formData, interests: formData.interests.split(','), coords, addressString })
            });
            if (!res.ok) throw new Error("Plan generation failed.");
            const payload = await res.json();
            setResult(payload.data);
        } catch (err) {
            console.error("OpenAI failed, falling back to Demo Plan");
            setErrorMessage("Cloud sync failed. Generating offline fallback plan...");
            // Fallback demo data to save the presentation
            setResult({ title: `${formData.city} (Offline Plan)`, summary: "Fallback plan used due to connectivity issues.", days: [], budgetBreakdown: {} });
        }
        finally { setLoading(false); }
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            const res = await fetch('/api/v1/itineraries', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...formData, interests: formData.interests.split(','), plan: result, title: result.title })
            });
            if (!res.ok) throw new Error();
            setStatusMessage("Itinerary saved to your Travel Log!");
            setTimeout(() => setStatusMessage(null), 3000);
        } catch (err) {
            setErrorMessage("Save failed. Please check login status.");
            setTimeout(() => setErrorMessage(null), 3000);
        } finally { setIsSaving(false); }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-20 animate-fade-in">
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

            {/* Demo Badge */}
            {isDemo && (
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-500 text-[10px] font-bold uppercase tracking-widest mb-4">
                    <Sparkles className="w-3 h-3" />
                    Judging Mode Active
                </div>
            )}

            <div className="space-y-1">
                <h2 className="text-3xl font-extrabold text-white tracking-tight">AI Itinerary Planner</h2>
                <p className="text-slate-400 text-sm">Craft personalized journeys in seconds with WanderAI.</p>
            </div>

            {loading ? (
                <div className="glass-panel p-12 rounded-3xl border border-slate-800 space-y-8 animate-pulse">
                    <div className="h-6 w-1/3 bg-slate-800 rounded mx-auto" />
                    <div className="space-y-4">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="h-20 w-full bg-white/5 rounded-2xl border border-white/5" />
                        ))}
                    </div>
                    <p className="text-center text-[10px] text-slate-500 font-bold uppercase">Crafting your custom journey...</p>
                </div>
            ) : !result ? (
                <form onSubmit={handleGenerate} className="glass-panel p-8 rounded-3xl border border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Destination City</label>
                        <div className="relative">
                            <MapPin className="absolute left-4 top-3.5 w-4 h-4 text-slate-500" />
                            <input required value={formData.city} onChange={e => setFormData({ ...formData, city: e.target.value })} className="w-full pl-11 pr-4 py-3 rounded-2xl glass-input text-xs text-white" placeholder="e.g. Tokyo, Japan" />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Duration (Days)</label>
                        <div className="relative">
                            <Calendar className="absolute left-4 top-3.5 w-4 h-4 text-slate-500" />
                            <input type="number" min="1" max="14" value={formData.days} onChange={e => setFormData({ ...formData, days: e.target.value })} className="w-full pl-11 pr-4 py-3 rounded-2xl glass-input text-xs text-white" />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Budget Level</label>
                        <select value={formData.budget} onChange={e => setFormData({ ...formData, budget: e.target.value })} className="w-full px-4 py-3 rounded-2xl glass-input text-xs text-white outline-none">
                            <option>Budget</option><option>Mid-range</option><option>Luxury</option>
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Travel Style</label>
                        <select value={formData.style} onChange={e => setFormData({ ...formData, style: e.target.value })} className="w-full px-4 py-3 rounded-2xl glass-input text-xs text-white outline-none">
                            <option>Relaxed</option><option>Balanced</option><option>Fast-paced</option>
                        </select>
                    </div>

                    <div className="md:col-span-2 space-y-2">
                        <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Interests (Comma separated)</label>
                        <input value={formData.interests} onChange={e => setFormData({ ...formData, interests: e.target.value })} className="w-full px-4 py-3 rounded-2xl glass-input text-xs text-white" placeholder="Food, Museums, Hiking..." />
                    </div>

                    <button disabled={loading} type="submit" className="md:col-span-2 py-4 rounded-2xl bg-travel-sky text-slate-950 font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50">
                        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Generate Custom Plan'}
                    </button>
                </form>
            ) : (
                <div className="space-y-6 animate-scale-up">
                    <div className="flex justify-between items-center">
                        <button onClick={() => setResult(null)} className="text-xs text-slate-400 hover:text-white flex items-center gap-1 font-bold">
                            <RefreshCw className="w-3 h-3" /> New Plan
                        </button>
                        <button onClick={handleSave} disabled={isSaving} className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-travel-sky font-bold flex items-center gap-2 hover:bg-white/10 transition-colors disabled:opacity-50">
                            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                            {isSaving ? 'Saving...' : 'Save to History'}
                        </button>
                    </div>

                    <div className="glass-panel p-8 rounded-3xl border border-slate-800 space-y-8">
                        <div className="space-y-2 text-center">
                            <h3 className="text-2xl font-bold text-white">{result.title}</h3>
                            <p className="text-sm text-slate-400 italic">{result.summary}</p>
                        </div>

                        {result.days.map((day, dIdx) => (
                            <div key={dIdx} className="space-y-4 pt-6 border-t border-white/5">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-travel-sky text-slate-950 flex items-center justify-center font-bold text-sm">D{day.day}</div>
                                    <h4 className="text-lg font-bold text-white">Daily Exploration</h4>
                                </div>

                                <div className="grid grid-cols-1 gap-3">
                                    {day.schedule.map((item, iIdx) => (
                                        <div key={iIdx} className="p-4 rounded-2xl bg-white/3 border border-white/5 flex gap-4 items-start">
                                            <span className="text-xs font-bold text-travel-sky mt-0.5">{item.time}</span>
                                            <div className="space-y-1">
                                                <p className="text-sm font-bold text-white">{item.activity}</p>
                                                <p className="text-[11px] text-slate-400">{item.location} • {item.estimatedTravelTime} travel</p>
                                            </div>
                                            <div className="ml-auto flex flex-col items-end gap-2">
                                                <span className="text-[10px] font-bold text-slate-500">{item.cost}</span>
                                                <button
                                                    onClick={() => navigate('/', {
                                                        state: {
                                                            selectedPlace: { name: item.activity, address: item.location, category: 'attraction', rating: 5.0, distanceMeters: 0, estimatedTravelTimeMinutes: 0, coordinates: coords }
                                                        }
                                                    })}
                                                    className="p-1.5 rounded-lg bg-travel-sky/10 hover:bg-travel-sky/20 text-travel-sky transition-colors"
                                                >
                                                    <MapIcon className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="p-4 rounded-2xl bg-slate-900/50 border border-white/5 grid grid-cols-3 gap-4 text-center">
                                    <div className="space-y-1"><p className="text-[9px] font-bold text-slate-500 uppercase">Breakfast</p><p className="text-[11px] text-slate-300 truncate">{day.meals.breakfast}</p></div>
                                    <div className="space-y-1"><p className="text-[9px] font-bold text-slate-500 uppercase">Lunch</p><p className="text-[11px] text-slate-300 truncate">{day.meals.lunch}</p></div>
                                    <div className="space-y-1"><p className="text-[9px] font-bold text-slate-500 uppercase">Dinner</p><p className="text-[11px] text-slate-300 truncate">{day.meals.dinner}</p></div>
                                </div>
                            </div>
                        ))}

                        <div className="p-6 rounded-2xl bg-travel-sky/5 border border-travel-sky/10 space-y-4">
                            <h4 className="text-xs font-bold text-travel-sky uppercase tracking-widest">Budget Estimation</h4>
                            <div className="flex flex-wrap gap-6 justify-between text-white font-medium text-xs">
                                {Object.entries(result.budgetBreakdown).map(([k, v]) => <p key={k}><span className="text-slate-500 capitalize">{k}:</span> {v}</p>)}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}