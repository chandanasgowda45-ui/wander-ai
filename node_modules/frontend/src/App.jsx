import React from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Compass, MessageSquare, User, ShieldAlert, Signal, MapPinOff, Loader2 } from 'lucide-react';
import { useUserLocation } from './context/LocationContext.jsx';
import Dashboard from './pages/Dashboard';
import Chat from './pages/Chat';
import Login from './pages/Login';
import ProtectedRoute from './components/ProtectedRoute';
import SafetyGuardian from './pages/SafetyGuardian';


export default function App() {
  const location = useLocation();
  const { addressString, loading: locationLoading, errorMsg: locationError } = useUserLocation();

  return (
    <div className="flex flex-col min-h-screen text-slate-100 bg-travel-navyDark font-sans pb-20 md:pb-0 md:pl-64">

      {/* Dynamic Header (Top Status Bar) */}
      <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-800/40 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-travel-sky to-travel-trail flex items-center justify-center shadow-lg shadow-travel-sky/20">
            <span className="font-extrabold text-lg text-slate-950 font-sans tracking-tighter">W</span>
          </div>
          <div>
            <h1 className="font-bold text-sm tracking-tight text-white leading-none">WanderAI</h1>
            <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1 mt-1">
              {locationError ? (
                <><MapPinOff className="w-2.5 h-2.5 text-rose-400" /> {addressString}</>
              ) : locationLoading ? (
                <><Loader2 className="w-2.5 h-2.5 text-travel-trail animate-spin" /> Detecting location...</>
              ) : (
                <><Signal className="w-2.5 h-2.5 text-travel-trail fill-travel-trail animate-pulse" /> GPS Active • {addressString}</>
              )}
            </span>
          </div>
        </div>

        {/* Emergency Quick Trigger */}
        <Link
          to="/chat?emergency=true"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/30 text-rose-400 text-xs font-semibold tracking-wide transition-all duration-200"
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>SOS</span>
        </Link>
      </header>

      {/* Main Page Slot Container */}
      <main className="flex-1 w-full max-w-5xl mx-auto p-4 md:py-8">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route
            path="/safety-guardian"
            element={<SafetyGuardian />}
          />
          <Route
            path="/chat"
            element={<Chat />}
          />
          <Route path="/chat" element={
            <ProtectedRoute>
              <Chat />
            </ProtectedRoute>
          } />
          <Route path="/login" element={<Login />} />
        </Routes>
      </main>

      {/* BOTTOM NAVIGATION BAR (Mobile viewports) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden glass-panel border-t border-slate-850 py-2.5 px-6 flex justify-between items-center rounded-t-3xl">
        <Link
          to="/"
          className={`flex flex-col items-center gap-1 text-[10px] font-medium transition-all ${location.pathname === '/' ? 'text-travel-sky scale-105' : 'text-slate-450 hover:text-slate-200'
            }`}
        >
          <Compass className="w-5.5 h-5.5" />
          <span>Explore</span>
        </Link>

        <Link
          to="/chat"
          className={`flex flex-col items-center gap-1 text-[10px] font-medium transition-all ${location.pathname === '/chat' ? 'text-travel-sky scale-105' : 'text-slate-450 hover:text-slate-200'
            }`}
        >
          <MessageSquare className="w-5.5 h-5.5" />
          <span>AI Chat</span>
        </Link>

        <Link
          to="/login"
          className={`flex flex-col items-center gap-1 text-[10px] font-medium transition-all ${location.pathname === '/login' ? 'text-travel-sky scale-105' : 'text-slate-450 hover:text-slate-200'
            }`}
        >
          <User className="w-5.5 h-5.5" />
          <span>Profile</span>
        </Link>
      </nav>

      {/* SIDE NAVIGATION BAR (Desktop viewports) */}
      <aside className="hidden md:flex flex-col justify-between fixed top-0 left-0 bottom-0 z-40 w-64 glass-panel border-r border-slate-800/40 p-6">
        <div className="space-y-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-travel-sky to-travel-trail flex items-center justify-center shadow-lg shadow-travel-sky/20">
              <span className="font-extrabold text-xl text-slate-950">W</span>
            </div>
            <div>
              <span className="font-extrabold text-lg text-white tracking-tight">WanderAI</span>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Tourist Assistant</p>
            </div>
          </div>

          <div className="flex flex-col space-y-2">
            <Link
              to="/"
              className={`flex items-center gap-3 px-4 py-3 rounded-2xl font-semibold text-sm transition-all duration-200 ${location.pathname === '/'
                ? 'bg-gradient-to-r from-travel-sky/10 to-transparent border-l-4 border-travel-sky text-travel-sky'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
            >
              <Compass className="w-5 h-5" />
              <span>Explore Nearby</span>
            </Link>

            <Link
              to="/chat"
              className={`flex items-center gap-3 px-4 py-3 rounded-2xl font-semibold text-sm transition-all duration-200 ${location.pathname === '/chat'
                ? 'bg-gradient-to-r from-travel-sky/10 to-transparent border-l-4 border-travel-sky text-travel-sky'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
            >
              <MessageSquare className="w-5 h-5" />
              <span>AI Companion</span>
            </Link>

            <Link
              to="/login"
              className={`flex items-center gap-3 px-4 py-3 rounded-2xl font-semibold text-sm transition-all duration-200 ${location.pathname === '/login'
                ? 'bg-gradient-to-r from-travel-sky/10 to-transparent border-l-4 border-travel-sky text-travel-sky'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
            >
              <User className="w-5 h-5" />
              <span>User Profile</span>
            </Link>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/40 text-center space-y-2">
          <ShieldAlert className="w-8 h-8 text-rose-400 mx-auto fill-rose-500/10 animate-bounce" />
          <h4 className="font-bold text-xs text-white">Emergency Services</h4>
          <p className="text-[10px] text-slate-450 leading-normal">Need assistance? Tap SOS or write to our active AI emergency line.</p>
          <Link
            to="/chat?emergency=true"
            className="block w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors shadow-lg shadow-rose-650/20"
          >
            SOS Call Help
          </Link>
        </div>
      </aside>

    </div>
  );
}
