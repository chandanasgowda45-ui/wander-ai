import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Bookmark, Heart, Map, History, Trash2, MapPin, ShieldAlert, Sparkles, Users } from 'lucide-react';

export default function Personalization() {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState('saved');
    const isDemo = sessionStorage.getItem('wanderai_demo') === 'true';

    const renderList = (items, type) => {
        if (!items || items.length === 0) {
            return (
                <div className="py-12 text-center space-y-3 bg-white/3 rounded-3xl border border-dashed border-white/10">
                    <MapPin className="w-10 h-10 text-slate-700 mx-auto" />
                    <p className="text-sm text-slate-500 font-medium">No {type} found yet.</p>
                </div>
            );
        }

        return (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {items.map((item, idx) => (
                    <div key={idx} className="p-4 rounded-2xl glass-card space-y-2 relative group">
                        <h4 className="font-bold text-white text-sm">{item.name || item.destinationName || item}</h4>
                        <p className="text-[11px] text-slate-400 line-clamp-1">{item.address || 'Saved Search/Route'}</p>
                        {item.savedAt && <p className="text-[9px] text-travel-sky font-bold uppercase">{new Date(item.savedAt).toLocaleDateString()}</p>}
                    </div>
                ))}
            </div>
        );
    };

    return (
        <div className="space-y-8 animate-fade-in pb-12">
            {isDemo && (
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-500 text-[10px] font-bold uppercase tracking-widest">
                    <Sparkles className="w-3 h-3" />
                    Judging Mode Active
                </div>
            )}
            <div className="space-y-1">
                <h2 className="text-2xl font-extrabold text-white tracking-tight">Your Travel Log</h2>
                <p className="text-slate-400 text-sm">Manage your saved points of interest and navigation history.</p>
            </div>

            <div className="flex gap-2 overflow-x-auto no-scrollbar">
                {[
                    { id: 'saved', label: 'Saved', icon: Bookmark },
                    { id: 'favorites', label: 'Favorites', icon: Heart },
                    { id: 'routes', label: 'Routes', icon: Map },
                    { id: 'groups', label: 'Buddy Groups', icon: Users },
                    { id: 'incidents', label: 'Incidents', icon: ShieldAlert },
                    { id: 'history', label: 'Searches', icon: History },
                ].map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-5 py-3 rounded-2xl text-xs font-bold flex items-center gap-2.5 transition-all border ${activeTab === tab.id
                            ? 'bg-white/10 border-travel-sky/50 text-white'
                            : 'bg-white/5 border-transparent text-slate-400 hover:text-white'
                            }`}
                    >
                        <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-travel-sky' : ''}`} />
                        {tab.label}
                    </button>
                ))}
            </div>

            <div className="min-h-[400px]">
                {activeTab === 'saved' && renderList(user?.savedAttractions, 'saved attractions')}
                {activeTab === 'favorites' && renderList(user?.favoritePlaces, 'favorite places')}
                {activeTab === 'routes' && renderList(user?.savedRoutes, 'saved routes')}
                {activeTab === 'groups' && (
                    <div className="space-y-4">
                        {user?.savedGroupPlans?.map((plan, i) => (
                            <div key={i} className="p-5 rounded-3xl glass-card border border-white/5 space-y-2">
                                <div className="flex justify-between items-center">
                                    <h4 className="text-sm font-bold text-white">{plan.title}</h4>
                                    <span className="text-[10px] font-bold text-travel-sky">{plan.memberCount} Buddies</span>
                                </div>
                                <p className="text-[11px] text-slate-400">{plan.location} • {plan.date}</p>
                            </div>
                        ))}
                        {(!user?.savedGroupPlans || user.savedGroupPlans.length === 0) && (
                            <div className="py-12 text-center text-xs text-slate-500 italic">No group plans found. Start Buddy Mode to collaborate.</div>
                        )}
                    </div>
                )}
                {activeTab === 'incidents' && (
                    <div className="space-y-4">
                        {user?.emergencyIncidents?.map((inc, i) => (
                            <div key={i} className="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/10 flex justify-between items-center">
                                <div>
                                    <h4 className="text-sm font-bold text-rose-300 uppercase">{inc.type} Report</h4>
                                    <p className="text-[11px] text-slate-400">{inc.location}</p>
                                </div>
                                <span className="text-[10px] font-mono text-slate-500">{new Date(inc.timestamp).toLocaleString()}</span>
                            </div>
                        ))}
                        {(!user?.emergencyIncidents || user.emergencyIncidents.length === 0) && (
                            <div className="py-12 text-center text-xs text-slate-500 italic">No emergency incidents recorded.</div>
                        )}
                    </div>
                )}
                {activeTab === 'history' && (
                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Recent Queries</h3>
                            <button
                                onClick={async () => {
                                    await fetch('/api/v1/users/history', {
                                        method: 'DELETE',
                                        headers: {
                                        }
                                    });
                                    window.location.reload();
                                }}
                                className="text-[10px] text-rose-400 font-bold flex items-center gap-1 hover:underline"
                            >
                                <Trash2 className="w-3 h-3" /> Clear All
                            </button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {user?.searchHistory?.map((q, i) => (
                                <span key={i} className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/5 text-[11px] text-slate-300 font-medium">
                                    {q}
                                </span>
                            ))}
                        </div>
                        {(!user?.searchHistory || user.searchHistory.length === 0) && (
                            <div className="py-12 text-center text-xs text-slate-500 italic">No search history recorded yet.</div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}