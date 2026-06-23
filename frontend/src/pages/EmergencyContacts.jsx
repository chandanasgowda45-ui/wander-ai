import React, { useState, useEffect } from 'react';
import { UserPlus, Trash2, ShieldCheck, Phone, Mail, Loader2, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function EmergencyContacts() {
    const { user } = useAuth();
    const [contacts, setContacts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [newContact, setNewContact] = useState({ name: '', phone: '', relationship: '', isPrimary: false });

    useEffect(() => { fetchContacts(); }, []);

    const fetchContacts = async () => {
        try {
            const res = await fetch('/api/v1/users/contacts');
            const data = await res.json();
            setContacts(data.data || []);
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!/^\+?[\d\s-]{10,}$/.test(newContact.phone)) return alert("Invalid phone format");

        setIsSubmitting(true);
        try {
            await fetch('/api/v1/users/contacts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newContact)
            });
            setNewContact({ name: '', phone: '', relationship: '', isPrimary: false });
            fetchContacts();
        } catch (err) { console.error(err); }
        finally { setIsSubmitting(false); }
    };

    const handleDelete = async (id) => {
        try {
            await fetch(`/api/v1/users/contacts/${id}`, { method: 'DELETE' });
            fetchContacts();
        } catch (err) { console.error(err); }
    };

    return (
        <div className="max-w-2xl mx-auto space-y-8 pb-20 animate-fade-in">
            <div className="space-y-1">
                <h2 className="text-2xl font-black text-white tracking-tight">Emergency Circle</h2>
                <p className="text-slate-400 text-sm">People WanderAI will notify instantly during an SOS event.</p>
            </div>

            <form onSubmit={handleAdd} className="glass-panel p-6 rounded-3xl border border-white/10 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-500 uppercase">Full Name</label>
                    <input required value={newContact.name} onChange={e => setNewContact({ ...newContact, name: e.target.value })} className="w-full px-4 py-3 rounded-2xl glass-input text-xs text-white" placeholder="Contact Name" />
                </div>
                <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-500 uppercase">Phone (Intl Format)</label>
                    <input required value={newContact.phone} onChange={e => setNewContact({ ...newContact, phone: e.target.value })} className="w-full px-4 py-3 rounded-2xl glass-input text-xs text-white" placeholder="+1 555 000 0000" />
                </div>
                <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-500 uppercase">Relationship</label>
                    <input value={newContact.relationship} onChange={e => setNewContact({ ...newContact, relationship: e.target.value })} className="w-full px-4 py-3 rounded-2xl glass-input text-xs text-white" placeholder="e.g. Spouse" />
                </div>
                <div className="flex items-end pb-1">
                    <label className="flex items-center gap-3 cursor-pointer">
                        <input type="checkbox" checked={newContact.isPrimary} onChange={e => setNewContact({ ...newContact, isPrimary: e.target.checked })} className="w-5 h-5 rounded-lg border-white/10 bg-white/5 checked:bg-travel-sky" />
                        <span className="text-xs text-white font-bold">Mark as Primary</span>
                    </label>
                </div>
                <button disabled={isSubmitting} className="md:col-span-2 py-4 rounded-2xl bg-travel-sky text-slate-950 font-bold text-xs flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50">
                    {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                    Add to Security Circle
                </button>
            </form>

            <div className="space-y-3">
                <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">Saved Contacts ({contacts.length})</h3>
                {loading ? (
                    <div className="py-12 flex justify-center"><Loader2 className="animate-spin text-travel-sky" /></div>
                ) : contacts.length === 0 ? (
                    <div className="p-12 text-center rounded-3xl border border-dashed border-white/10 text-slate-500 text-xs italic">No contacts added yet. SOS will only alert authorities.</div>
                ) : (
                    <div className="grid grid-cols-1 gap-3">
                        {contacts.map((c, i) => (
                            <div key={i} className="p-4 rounded-2xl bg-white/3 border border-white/5 flex justify-between items-center group">
                                <div className="flex items-center gap-4">
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${c.isPrimary ? 'bg-travel-sky text-slate-950' : 'bg-white/5 text-slate-400'}`}>
                                        {c.name.charAt(0)}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <p className="text-sm font-bold text-white">{c.name}</p>
                                            {c.isPrimary && <Star className="w-3 h-3 text-travel-sky fill-travel-sky" />}
                                        </div>
                                        <p className="text-[11px] text-slate-400">{c.relationship} • {c.phone}</p>
                                    </div>
                                </div>
                                <button onClick={() => handleDelete(c._id)} className="p-2 rounded-lg hover:bg-rose-500/10 text-slate-600 hover:text-rose-400 transition-colors">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}