import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { MessageSquare, Send, Globe, ShieldAlert, Languages, User, Cpu, Navigation, Phone, LifeBuoy, CreditCard, Landmark, Search, Mic, MicOff, Volume2 } from 'lucide-react';
import { useUserLocation } from '../context/LocationContext.jsx';

export default function Chat() {
  const location = useLocation();
  const navigate = useNavigate();
  const { coords, addressString } = useUserLocation();
  const messagesEndRef = useRef(null);

  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [emergencyType, setEmergencyType] = useState(null);
  const [nearbyPOIs, setNearbyPOIs] = useState([]);
  const [chatError, setChatError] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'assistant',
      text: 'Hello traveler! 🌍 I am your WanderAI companion. I can help you with translations or safety info here. If you need a full trip plan, try my dedicated Itinerary Planner page!',
      timestamp: new Date()
    }
  ]);
  const [translateTarget, setTranslateTarget] = useState("en");
  const [emergencyAlert, setEmergencyAlert] = useState(false);

  // Check for SOS triggers in the routing search params
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('emergency') === 'true') {
      setEmergencyAlert(true);
      if (coords) {
        fetchEmergencyPOIs(coords.lat, coords.lng);
      }

      const locationInfo = coords
        ? `Your GPS coordinates are ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)} (${addressString}).`
        : 'GPS coordinates are not available. Please enable location permissions.';

      setMessages(prev => [
        ...prev,
        {
          sender: 'system',
          text: `🚨 SOS Emergency mode activated. ${locationInfo} I am finding safe points of interest now.`,
          timestamp: new Date()
        },
        {
          sender: 'assistant',
          text: 'I have compiled nearby medical support locations and translated an emergency assistance card below. Please stay calm, I am here to help.',
          timestamp: new Date(),
          emergencyCard: {
            english: "Excuse me, I need medical assistance. Please call an ambulance."
          }
        }
      ]);
    }
  }, [location.search, coords, addressString]);

  const fetchEmergencyPOIs = async (lat, lng) => {
    try {
      // Consolidated fetch for Hospitals, Police, Pharmacies, and Embassies
      const categories = ['hospital', 'police', 'pharmacy', 'embassy'];
      const results = await Promise.all(categories.map(async (cat) => {
        const res = await fetch(`/api/v1/places/nearby?lat=${lat}&lng=${lng}&category=${cat}`);
        if (!res.ok) return [];
        const payload = await res.json();
        return payload.status === 'success' ? payload.data.places : [];
      }));
      setNearbyPOIs(results.flat().slice(0, 5));
    } catch (err) {
      console.error("Emergency POI fetch failed", err);
    }
  };

  const handleEmergencyTypeSelect = async (type) => {
    setEmergencyType(type);
    const timestamp = new Date();

    // Save Incident to MongoDB via Backend
    try {
      await fetch('/api/v1/users/incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          location: addressString,
          coords,
          timestamp
        })
      });
    } catch (err) { console.error("Persistence failed", err); }

    setMessages(prev => [
      ...prev,
      {
        sender: 'user',
        text: `I am experiencing a ${type} emergency.`,
        timestamp
      }
    ]);

    // Trigger specialized AI response
    await getAIResponse(`CRITICAL: User selected emergency type: ${type}. Provide immediate local protocols for ${addressString}.`);
  };

  const speakText = (text, lang = 'en-US') => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel(); // Stop any current speech
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    window.speechSynthesis.speak(utterance);
  };

  const startVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US'; // Default recognition to English
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInputMessage(transcript);

      const userMessage = {
        sender: 'user',
        text: transcript,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, userMessage]);
      getAIResponse(transcript, true); // Pass flag to speak response
    };

    recognition.start();
  };

  const getAIResponse = async (msg, shouldSpeak = false) => {
    const isDemo = location.state?.demoMode;
    const demoCity = location.state?.activeScenario || 'Tokyo';

    if (isDemo) {
      setIsLoading(true);
      setTimeout(() => {
        const mockText = `Hello! In ${demoCity}, I recommend checking out the local heritage sites. For your question: "${msg}", the station is just 200m away.`;
        const mockTranslation = translateTarget === 'ja' ? "駅はどこですか？ (Where is the station?)" : "C'est ici.";

        setMessages(prev => [...prev, {
          sender: 'assistant',
          text: mockText,
          translation: mockTranslation,
          timestamp: new Date()
        }]);

        if (shouldSpeak) speakText(mockText, 'en-US');
        setIsLoading(false);
      }, 1000);
      return;
    }

    setIsLoading(true);
    setChatError(false);
    try {
      const res = await fetch('/api/v1/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: msg,
          coords,
          addressString,
          isEmergency: emergencyAlert,
          emergencyType
        })
      });
      if (!res.ok) throw new Error("OpenAI Service Unavailable");

      const payload = await res.json();
      if (payload.status === 'success') {
        const { text, translation, emergencyCard } = payload.data;
        setMessages(prev => [...prev, {
          sender: 'assistant',
          text,
          translation,
          emergencyCard,
          timestamp: new Date()
        }]);

        if (shouldSpeak) {
          speakText(text, 'en-US');
          if (translation) {
            const langMap = { ka: 'kn-IN', hi: 'hi-IN', ta: 'ta-IN', te: 'te-IN', en: 'en-US' };
            const targetLang = langMap[translateTarget] || 'en-US';
            // Delay translation speech slightly for better clarity
            setTimeout(() => speakText(translation, targetLang), 1500);
          }
        }
      }
    } catch (err) {
      console.error("AI Communication failed", err);
      setChatError(true);
      setMessages(prev => [...prev, {
        sender: 'system',
        text: "AI Connection failed. If this is an emergency, please use the manual SOS buttons or dial local emergency services directly.",
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Autoscroll chat bubbles
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const userMessage = {
      sender: 'user',
      text: inputMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage("");
    await getAIResponse(inputMessage);
  };

  return (
    <div className="flex flex-col h-[80vh] max-h-[600px] rounded-3xl overflow-hidden border border-slate-800/40 shadow-glass">

      {/* Header panel */}
      <div className="p-4 glass-panel border-b border-slate-850 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-travel-sky/10 border border-travel-sky/20 flex items-center justify-center">
            <MessageSquare className="w-5 h-5 text-travel-sky" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-white">AI Travel Assistant</h3>
            <span className="text-[10px] text-slate-400 font-medium">Equipped with real-time translation filters</span>
          </div>
        </div>

        {/* Translation drop selector */}
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/3 border border-white/5 text-xs text-slate-350">
          <Languages className="w-3.5 h-3.5" />
          <select
            value={translateTarget}
            onChange={(e) => setTranslateTarget(e.target.value)}
            className="bg-transparent outline-none cursor-pointer font-bold text-slate-200 text-[11px]"
          >
            <option value="en" className="bg-slate-900 text-slate-200">🇺🇸 English</option>
            <option value="ka" className="bg-slate-900 text-slate-200">🇮🇳 Kannada</option>
            <option value="hi" className="bg-slate-900 text-slate-200">🇮🇳 Hindi</option>
            <option value="ta" className="bg-slate-900 text-slate-200">🇮🇳 Tamil</option>
            <option value="te" className="bg-slate-900 text-slate-200">🇮🇳 Telugu</option>
          </select>
        </div>
      </div>

      {/* Bubble Thread Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar bg-slate-950/40">

        {emergencyAlert && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-350 text-xs flex items-start gap-2.5 shadow-lg">
            <ShieldAlert className="w-5 h-5 flex-shrink-0 animate-pulse mt-0.5" />
            <div className="space-y-3 w-full">
              <h4 className="font-extrabold text-rose-300">SOS Emergency Mode Active</h4>

              {!emergencyType ? (
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {[
                    { id: 'medical', label: 'Medical', icon: LifeBuoy },
                    { id: 'theft', label: 'Theft', icon: CreditCard },
                    { id: 'passport', label: 'Lost Passport', icon: Landmark },
                    { id: 'child', label: 'Lost Child', icon: Search },
                  ].map(btn => (
                    <button
                      key={btn.id}
                      onClick={() => handleEmergencyTypeSelect(btn.id)}
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/30 hover:bg-rose-500/40 transition-colors text-[10px] font-bold text-white"
                    >
                      <btn.icon className="w-3.5 h-3.5" />
                      {btn.label}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="leading-normal">Protocol for <strong>{emergencyType.toUpperCase()}</strong> initiated at {addressString}.</p>
              )}

              {nearbyPOIs.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-rose-500/20">
                  <span className="text-[9px] font-black uppercase text-rose-300">Nearest Emergency Support:</span>
                  <div className="space-y-2">
                    {nearbyPOIs.map((poi, i) => (
                      <div key={i} className="p-2.5 rounded-xl bg-slate-900/60 border border-white/5 flex justify-between items-center">
                        <div className="max-w-[150px]">
                          <p className="font-bold text-white truncate">{poi.name}</p>
                          <p className="text-[9px] text-slate-400">{poi.distanceMeters}m • {poi.category}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => window.open(`tel:${poi.phoneNumber || '119'}`)}
                            className="p-1.5 rounded-lg bg-white/5 text-travel-sky hover:bg-white/10"
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => navigate('/', { state: { selectedPlace: poi } })}
                            className="p-1.5 rounded-lg bg-travel-sky text-slate-950 hover:opacity-80"
                          >
                            <Navigation className="w-3.5 h-3.5 fill-slate-950" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {isLoading && (
          <div className="flex items-center gap-2 p-3 bg-white/5 rounded-2xl w-fit">
            <div className="flex gap-1">
              <div className="w-1.5 h-1.5 bg-travel-sky rounded-full animate-bounce"></div>
              <div className="w-1.5 h-1.5 bg-travel-sky rounded-full animate-bounce [animation-delay:-.15s]"></div>
              <div className="w-1.5 h-1.5 bg-travel-sky rounded-full animate-bounce [animation-delay:-.3s]"></div>
            </div>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex items-start gap-2.5 max-w-[85%] ${msg.sender === 'user' ? 'ml-auto flex-row-reverse' : ''
              }`}
          >

            {/* Avatar icons */}
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-slate-950 font-bold text-xs ${msg.sender === 'user'
              ? 'bg-travel-sky'
              : msg.sender === 'system'
                ? 'bg-rose-500 text-white'
                : 'bg-travel-trail'
              }`}>
              {msg.sender === 'user' ? <User className="w-4 h-4 fill-slate-950" /> : <Cpu className="w-4 h-4 text-slate-950" />}
            </div>

            <div className={`p-4 rounded-2xl space-y-2 text-xs leading-normal shadow-sm ${msg.sender === 'user'
              ? 'bg-gradient-to-tr from-travel-sky/15 to-travel-sky/25 border border-travel-sky/20 text-slate-100 rounded-tr-none'
              : msg.sender === 'system'
                ? 'bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-tl-none font-bold'
                : 'bg-white/3 border border-white/5 text-slate-200 rounded-tl-none'
              }`}>
              <p>{msg.text}</p>

              {/* Specialized emergency card attachment */}
              {msg.emergencyCard && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/25 space-y-2 mt-3">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] font-extrabold uppercase bg-rose-500 text-white px-2 py-0.5 rounded">Show Local Responders:</span>
                    <button
                      onClick={() => speakText(msg.emergencyCard.kannada, 'ja-JP')}
                      className="p-1 rounded-md bg-white/10 hover:bg-white/20 text-white transition-colors"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="font-extrabold text-white text-sm tracking-tight leading-relaxed">{msg.emergencyCard.kannada}</p>
                </div>
              )}

              {/* Translation sub-logs */}
              {msg.translation && (
                <div className="p-3 rounded-xl bg-travel-sky/10 border border-travel-sky/15 mt-3 space-y-1">
                  <span className="text-[9px] font-extrabold uppercase text-travel-sky flex items-center gap-1">
                    <Globe className="w-3 h-3" />
                    Translated kannada Card:
                  </span>
                  <p className="font-semibold text-slate-150">{msg.translation}</p>
                </div>
              )}
            </div>

          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input controls form */}
      <form onSubmit={handleSendMessage} className="p-3 glass-panel border-t border-slate-850 flex gap-2">
        <button
          type="button"
          onClick={startVoiceInput}
          className={`p-3 rounded-2xl transition-all ${isListening ? 'bg-rose-500 text-white animate-pulse shadow-lg shadow-rose-500/20' : 'bg-white/5 text-slate-400 hover:text-white border border-white/5'}`}
        >
          {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>
        <input
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder="Ask AI, translate text, or ask for emergency guidelines..."
          className="flex-1 px-4 py-3 rounded-2xl glass-input text-xs text-white placeholder-slate-500"
        />
        <button
          type="submit"
          className="p-3 rounded-2xl bg-gradient-to-r from-travel-sky to-travel-skyDark hover:opacity-95 text-slate-950 font-bold transition-all shadow-md flex items-center justify-center"
        >
          <Send className="w-4 h-4 fill-slate-950" />
        </button>
      </form>

    </div>
  );
}
