import React, { useState } from 'react';
import { User, Mail, Lock, LogIn, CheckCircle, UserPlus, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { user, isAuthenticated, login, signup, logout, loading } = useAuth();
  
  const [isLoginView, setIsLoginView] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setIsSubmitting(true);
    
    let result;
    if (isLoginView) {
      result = await login(email, password);
    } else {
      result = await signup(name, email, password);
    }
    
    if (!result.success) {
      setErrorMsg(result.error);
    }
    
    setIsSubmitting(false);
  };

  if (loading) {
    return (
      <div className="w-full max-w-sm mx-auto py-12 flex justify-center">
        <Loader2 className="w-8 h-8 text-travel-sky animate-spin" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm mx-auto py-12">
      
      {isAuthenticated && user ? (
        // Premium Profile Card once logged in
        <div className="glass-panel rounded-3xl p-6 border border-slate-800 shadow-glass text-center space-y-4 animate-scale-up">
          <div className="w-16 h-16 rounded-full bg-travel-trail/10 border border-travel-trail/20 flex items-center justify-center mx-auto">
            <CheckCircle className="w-8 h-8 text-travel-trail" />
          </div>
          
          <div className="space-y-1">
            <h3 className="font-extrabold text-xl text-white tracking-tight">{user.name}</h3>
            <p className="text-xs text-slate-400 font-semibold">{user.email}</p>
          </div>

          <div className="p-4 rounded-2xl bg-white/3 border border-white/5 space-y-2 text-xs text-left">
            <div className="flex justify-between items-center text-slate-400 py-1 border-b border-white/5">
              <span>Account ID:</span>
              <span className="font-semibold text-white truncate max-w-[150px]">{user._id}</span>
            </div>
            <div className="flex justify-between items-center text-slate-400 py-1 border-b border-white/5">
              <span>Language Preference:</span>
              <span className="font-semibold text-white uppercase">{user.preferredLanguage || 'en'}</span>
            </div>
            <div className="flex justify-between items-center text-slate-400 py-1">
              <span>Member Since:</span>
              <span className="font-semibold text-travel-sky">
                {new Date(user.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>

          <button 
            onClick={logout}
            className="w-full py-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 text-slate-350 hover:text-white font-bold text-xs tracking-wider transition-colors"
          >
            Logout Profile
          </button>
        </div>
      ) : (
        // Standard Sign-in / Sign-up Panel
        <div className="glass-panel rounded-3xl p-6 border border-slate-800 shadow-glass space-y-6 animate-fade-in">
          
          <div className="text-center space-y-1">
            <h3 className="font-extrabold text-2xl text-white tracking-tight">
              {isLoginView ? 'Access Profile' : 'Create Profile'}
            </h3>
            <p className="text-xs text-slate-450 leading-relaxed font-sans">
              {isLoginView 
                ? 'Login to access your multi-day plans, personalized AI guidelines, and saved logs.' 
                : 'Join WanderAI to save routes, itineraries, and chat logs securely.'}
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center gap-2 text-rose-400 text-xs font-bold">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {!isLoginView && (
              <div className="space-y-1.5 animate-fade-in">
                <label className="text-[10px] uppercase font-extrabold tracking-widest text-slate-400">Full Name</label>
                <div className="relative">
                  <span className="absolute left-4 top-3.5 text-slate-500">
                    <User className="w-4 h-4" />
                  </span>
                  <input 
                    type="text" 
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Tourist Name"
                    className="w-full pl-11 pr-4 py-3.5 rounded-2xl glass-input text-xs text-white placeholder-slate-650"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[10px] uppercase font-extrabold tracking-widest text-slate-400">Email Address</label>
              <div className="relative">
                <span className="absolute left-4 top-3.5 text-slate-500">
                  <Mail className="w-4 h-4" />
                </span>
                <input 
                  type="email" 
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tourist@wanderai.com"
                  className="w-full pl-11 pr-4 py-3.5 rounded-2xl glass-input text-xs text-white placeholder-slate-650"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] uppercase font-extrabold tracking-widest text-slate-400">Security Password</label>
              <div className="relative">
                <span className="absolute left-4 top-3.5 text-slate-500">
                  <Lock className="w-4 h-4" />
                </span>
                <input 
                  type="password" 
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-11 pr-4 py-3.5 rounded-2xl glass-input text-xs text-white placeholder-slate-650"
                  minLength="6"
                />
              </div>
            </div>

            <button 
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-travel-sky to-travel-skyDark hover:opacity-95 text-slate-950 font-bold text-xs tracking-wider transition-opacity shadow-lg shadow-travel-sky/15 flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                isLoginView ? <LogIn className="w-4 h-4 fill-slate-950" /> : <UserPlus className="w-4 h-4 fill-slate-950" />
              )}
              {isSubmitting ? 'Authenticating...' : (isLoginView ? 'Sign In Profile' : 'Create Account')}
            </button>

          </form>

          <div className="text-center pt-2 border-t border-white/5">
            <button 
              type="button"
              onClick={() => {
                setIsLoginView(!isLoginView);
                setErrorMsg("");
              }}
              className="text-[10px] text-slate-450 hover:text-white transition-colors font-bold underline underline-offset-4"
            >
              {isLoginView 
                ? "Don't have a profile? Register on your mobile app setup in seconds." 
                : "Already have an account? Sign in here."}
            </button>
          </div>

        </div>
      )}

    </div>
  );
}
