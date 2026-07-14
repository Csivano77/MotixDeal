import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CarListing } from '../types';
import { GarageScreen } from './GarageScreen';
import { 
  User, Mail, Phone, Building2, Lock, Shield, LogOut, 
  Users, BarChart3, Star, Heart, MessageSquare, PhoneCall, 
  Eye, RefreshCw, EyeOff, CheckCircle2, ChevronRight, Award,
  ChevronDown, ChevronUp, Clock, Smartphone, Copy, Check, ExternalLink
} from 'lucide-react';

interface UserProfile {
  id: string;
  email: string;
  nome: string;
  telefono: string;
  concessionaria: string;
  role: 'user' | 'admin';
  favorites: string[];
  followedDealers: string[];
  comparisons: string[];
}

interface BrandModelStat {
  model: string;
  count: number;
  avgPrice: number;
}

interface BrandStatItem {
  brand: string;
  count: number;
  avgPrice: number;
  models: BrandModelStat[];
}

interface AdminStats {
  totalUsers: number;
  adminUsers: number;
  regularUsers: number;
  totalFavorites: number;
  totalFollows: number;
  totalCars: number;
  brandStatsList: BrandStatItem[];
  viewStats: {
    totalViews: number;
    dealerPageClicks: number;
    callsStarted: number;
    whatsappStarted: number;
    leadsSent: number;
    anonymousVisits: number;
    registeredVisits: number;
    totalPlatformSeconds: number;
    platformSessionCount: number;
    totalFeedSeconds: number;
    totalFeedCount: number;
    feedItemStayStats: Record<string, { totalSeconds: number; viewCount: number }>;
  };
  users: Array<{
    id: string;
    email: string;
    nome: string;
    telefono: string;
    concessionaria: string;
    role: string;
    favorites: string[];
    followedDealers: string[];
  }>;
  fuelStats: Record<string, number>;
}

interface ProfileScreenProps {
  currentUser: UserProfile | null;
  onLoginSuccess: (user: UserProfile) => void;
  onLogout: () => void;
  onUpdateUser: (updated: UserProfile) => void;
  showToast: (msg: string) => void;
  listings?: CarListing[];
  favoritedIds: string[];
  onToggleFavorite: (id: string) => void;
  onNavigateToFeedWithCar: (carId: string) => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  currentUser,
  onLoginSuccess,
  onLogout,
  onUpdateUser,
  showToast,
  listings = [],
  favoritedIds,
  onToggleFavorite,
  onNavigateToFeedWithCar,
}) => {
  const [isLoginView, setIsLoginView] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [activeSegment, setActiveSegment] = useState<'garage' | 'settings'>('garage');

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nome, setNome] = useState('');
  const [telefono, setTelefono] = useState('');
  const [concessionaria, setConcessionaria] = useState('');
  const [isRegisterAdmin, setIsRegisterAdmin] = useState(false);

  // Edit Profile mode
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editNome, setEditNome] = useState('');
  const [editTelefono, setEditTelefono] = useState('');
  const [editConcessionaria, setEditConcessionaria] = useState('');

  // Admin Dashboard Mode
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null);
  const [loadingAdminStats, setLoadingAdminStats] = useState(false);
  const [expandedBrands, setExpandedBrands] = useState<Record<string, boolean>>({});
  
  // CRM API Export States
  const [selectedDealerApi, setSelectedDealerApi] = useState<string>('dealer-1');
  const [copiedApiField, setCopiedApiField] = useState<string | null>(null);

  // Extract all unique real dealers from listings (both default mocks and newly loaded from upstream API)
  const realDealers = useMemo(() => {
    const dealerMap = new Map<string, { id: string; nome: string }>();
    
    // Seed standard base dealers
    const defaultDealers = [
      { id: 'dealer-1', nome: 'AutoLuxe Milano' },
      { id: 'dealer-2', nome: 'Scuderia Roma' },
      { id: 'dealer-3', nome: 'GT Performance Torino' },
      { id: 'dealer-4', nome: 'Stock Italia Premium' }
    ];

    defaultDealers.forEach(d => {
      dealerMap.set(d.id, { id: d.id, nome: d.nome });
    });

    // Dynamically expand with any real dealer loaded from platform listings
    listings.forEach((car) => {
      if (car.dealer && car.dealer.id) {
        dealerMap.set(car.dealer.id, {
          id: car.dealer.id,
          nome: car.dealer.nome || car.dealer.name || 'Concessionaria Partner'
        });
      }
    });

    return Array.from(dealerMap.values());
  }, [listings]);

  const toggleBrandExpand = (brand: string) => {
    setExpandedBrands(prev => ({
      ...prev,
      [brand]: !prev[brand]
    }));
  };

  useEffect(() => {
    if (currentUser) {
      setEditNome(currentUser.nome);
      setEditTelefono(currentUser.telefono);
      setEditConcessionaria(currentUser.concessionaria);
    }
  }, [currentUser]);

  // Load Admin Stats if panel is opened
  const loadAdminStats = async () => {
    setLoadingAdminStats(true);
    try {
      const res = await fetch('/api/admin/stats');
      if (res.ok) {
        const data = await res.json();
        setAdminStats(data);
      } else {
        showToast('Errore nel caricamento delle statistiche admin');
      }
    } catch (err) {
      console.error(err);
      showToast('Impossibile contattare il server stats');
    } finally {
      setLoadingAdminStats(false);
    }
  };

  useEffect(() => {
    if (showAdminPanel) {
      loadAdminStats();
    }
  }, [showAdminPanel]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      showToast('Inserisci email e password');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (res.ok) {
        onLoginSuccess(data);
        showToast(`Benvenuto, ${data.nome}!`);
      } else {
        showToast(data.error || 'Credenziali errate');
      }
    } catch (err) {
      console.error(err);
      showToast('Errore di connessione al server');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !nome) {
      showToast('Compila tutti i campi obbligatori');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          nome,
          telefono,
          concessionaria,
          role: isRegisterAdmin ? 'admin' : 'user'
        }),
      });

      const data = await res.json();
      if (res.ok) {
        onLoginSuccess(data);
        showToast('Registrazione completata con successo!');
      } else {
        showToast(data.error || 'Errore durante la registrazione');
      }
    } catch (err) {
      console.error(err);
      showToast('Errore di connessione al server');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setLoading(true);
    try {
      const res = await fetch('/api/auth/update-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          nome: editNome,
          telefono: editTelefono,
          concessionaria: editConcessionaria,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        onUpdateUser(data);
        setIsEditingProfile(false);
        showToast('Profilo aggiornato e salvato nel DB cloud!');
      } else {
        showToast(data.error || 'Errore aggiornamento');
      }
    } catch (err) {
      console.error(err);
      showToast('Errore di connessione al server');
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerSimulatedVisit = async (metric: 'totalViews' | 'dealerPageClicks' | 'callsStarted' | 'whatsappStarted' | 'leadsSent' | 'anonymousVisits' | 'registeredVisits') => {
    try {
      const res = await fetch('/api/stats/increment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ metric }),
      });
      if (res.ok) {
        showToast(`Simulazione registrata: ${metric}`);
        loadAdminStats();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="w-full h-full bg-white flex flex-col text-neutral-800 overflow-y-auto font-sans pb-10">
      
      {/* Header Overlay */}
      <div className="px-5 pt-8 pb-4 bg-white border-b border-neutral-100 flex justify-between items-center shrink-0">
        <h1 className="text-neutral-900 font-black text-base tracking-tighter font-sans uppercase italic">
          MOTIX<span className="text-neutral-400">ACCOUNT</span>
        </h1>
        {currentUser && (
          <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-100 px-3 py-1 rounded-full">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[9px] font-mono font-bold uppercase text-emerald-600">DB Cloud Sync</span>
          </div>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col justify-start">
        <AnimatePresence mode="wait">
          {!currentUser ? (
            /* ================================= UNAUTHENTICATED: LOGIN / SIGNUP ================================= */
            <motion.div
              key="auth-forms"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex flex-col gap-5 w-full"
            >
              <div className="text-center space-y-1 mb-2">
                <div className="mx-auto w-10 h-10 rounded-2xl bg-neutral-100 border border-neutral-200 flex items-center justify-center text-neutral-800 mb-2">
                  <Shield size={20} className="text-neutral-700" />
                </div>
                <h2 className="text-xl font-black uppercase italic tracking-tighter text-neutral-900">
                  {isLoginView ? 'Accedi al tuo Profilo' : 'Registrati su Motix'}
                </h2>
                <p className="text-[11px] text-neutral-500 max-w-xs mx-auto leading-relaxed">
                  {isLoginView 
                    ? 'Inserisci le tue credenziali per sincronizzare i tuoi concessionari preferiti, garage e confronti nel database cloud.' 
                    : 'Crea un account per salvare in modo permanente le tue preferenze, condividere preventivi e sbloccare analisi.'}
                </p>
              </div>

              {/* Login / SignUp Switch Tab Header */}
              <div className="grid grid-cols-2 bg-neutral-100 p-1.5 rounded-xl border border-neutral-200 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsLoginView(true)}
                  className={`py-2 text-[10px] uppercase font-black tracking-widest rounded-lg transition duration-200 cursor-pointer ${
                    isLoginView ? 'bg-white text-neutral-900 shadow-sm font-black border border-neutral-200/50' : 'text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  Accedi
                </button>
                <button
                  type="button"
                  onClick={() => setIsLoginView(false)}
                  className={`py-2 text-[10px] uppercase font-black tracking-widest rounded-lg transition duration-200 cursor-pointer ${
                    !isLoginView ? 'bg-white text-neutral-900 shadow-sm font-black border border-neutral-200/50' : 'text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  Registrati
                </button>
              </div>

              {/* Form elements */}
              {isLoginView ? (
                /* Login Form */
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div className="space-y-3 text-left">
                    <div className="relative">
                      <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        type="email"
                        placeholder="Email aziendale"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-white border border-neutral-200 rounded-xl py-3 pl-11 pr-4 text-xs text-neutral-800 placeholder-neutral-400 focus:outline-none focus:border-neutral-400 transition-all font-medium"
                        required
                      />
                    </div>
                    <div className="relative">
                      <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-white border border-neutral-200 rounded-xl py-3 pl-11 pr-11 text-xs text-neutral-800 placeholder-neutral-400 focus:outline-none focus:border-neutral-400 transition-all font-medium"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 transition"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[9px] font-mono text-neutral-400 hover:text-neutral-600 cursor-pointer transition">
                      Password dimenticata?
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-neutral-900 hover:bg-neutral-800 text-white font-black py-3.5 rounded-xl text-xs uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {loading ? (
                      <div className="w-4 h-4 rounded-full border border-white border-t-transparent animate-spin" />
                    ) : (
                      'Entra nel Profilo'
                    )}
                  </button>

                  {/* Seed Account helpful tips */}
                  <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-3.5 text-left space-y-1 font-mono">
                    <span className="text-[8px] font-black uppercase text-amber-600 block">Dati Accesso Demo / Test</span>
                    <p className="text-[9px] text-neutral-600 leading-normal">
                      • <b className="text-neutral-800">Email:</b> demo@motix.it | <b className="text-neutral-800">Pass:</b> demo (User)<br />
                      • <b className="text-neutral-800">Email:</b> soundworks2005@gmail.com | <b className="text-neutral-800">Pass:</b> admin (Admin)
                    </p>
                  </div>
                </form>
              ) : (
                /* Registration Form */
                <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                  <div className="space-y-2.5 text-left">
                    <div className="relative">
                      <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        type="text"
                        placeholder="Nome e Cognome *"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        className="w-full bg-white border border-neutral-200 rounded-xl py-3 pl-11 pr-4 text-xs text-neutral-800 placeholder-neutral-400 focus:outline-none focus:border-neutral-400 transition-all font-medium"
                        required
                      />
                    </div>
                    <div className="relative">
                      <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        type="email"
                        placeholder="Indirizzo Email *"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-white border border-neutral-200 rounded-xl py-3 pl-11 pr-4 text-xs text-neutral-800 placeholder-neutral-400 focus:outline-none focus:border-neutral-400 transition-all font-medium"
                        required
                      />
                    </div>
                    <div className="relative">
                      <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        type="tel"
                        placeholder="Numero di Telefono"
                        value={telefono}
                        onChange={(e) => setTelefono(e.target.value)}
                        className="w-full bg-white border border-neutral-200 rounded-xl py-3 pl-11 pr-4 text-xs text-neutral-800 placeholder-neutral-400 focus:outline-none focus:border-neutral-400 transition-all font-medium"
                      />
                    </div>
                    <div className="relative">
                      <Building2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        type="text"
                        placeholder="Nome Concessionaria"
                        value={concessionaria}
                        onChange={(e) => setConcessionaria(e.target.value)}
                        className="w-full bg-white border border-neutral-200 rounded-xl py-3 pl-11 pr-4 text-xs text-neutral-800 placeholder-neutral-400 focus:outline-none focus:border-neutral-400 transition-all font-medium"
                      />
                    </div>
                    <div className="relative">
                      <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Scegli Password *"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-white border border-neutral-200 rounded-xl py-3 pl-11 pr-11 text-xs text-neutral-800 placeholder-neutral-400 focus:outline-none focus:border-neutral-400 transition-all font-medium"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>

                    {/* Admin Registration Checkbox */}
                    <label className="flex items-center gap-2.5 p-3 rounded-xl bg-neutral-50 border border-neutral-200 cursor-pointer select-none mt-2">
                      <input
                        type="checkbox"
                        checked={isRegisterAdmin}
                        onChange={(e) => setIsRegisterAdmin(e.target.checked)}
                        className="accent-neutral-900 w-4 h-4 border-neutral-300"
                      />
                      <div className="text-left leading-tight">
                        <span className="text-[10px] font-black uppercase text-neutral-800 block">Registrati come Amministratore</span>
                        <span className="text-[8px] text-neutral-500 font-medium block">Abilita il pannello delle statistiche complete aziendali</span>
                      </div>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-neutral-900 hover:bg-neutral-800 text-white font-black py-3.5 rounded-xl text-xs uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-1"
                  >
                    {loading ? (
                      <div className="w-4 h-4 rounded-full border border-white border-t-transparent animate-spin" />
                    ) : (
                      'Crea Account Pro'
                    )}
                  </button>
                </form>
              )}
            </motion.div>
          ) : showAdminPanel ? (
            /* ================================= ADMIN DASHBOARD VIEW ================================= */
            <motion.div
              key="admin-dashboard"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="flex flex-col gap-5 w-full text-left"
            >
              {/* Back Button */}
              <button
                onClick={() => setShowAdminPanel(false)}
                className="self-start text-[10px] font-bold uppercase tracking-widest text-neutral-500 hover:text-neutral-800 flex items-center gap-1 bg-white px-3 py-1.5 rounded-xl border border-neutral-200 cursor-pointer mb-2 shadow-sm"
              >
                ← Torna al Profilo
              </button>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Shield className="text-amber-600" size={18} />
                  <h2 className="text-xl font-black uppercase italic tracking-tighter text-neutral-900">Pannello Admin Motix</h2>
                </div>
                <p className="text-[11px] text-neutral-500">Dettagli statistici completi sul parco auto, preferiti, interazioni e utenti.</p>
              </div>

              {loadingAdminStats ? (
                <div className="py-20 flex flex-col items-center justify-center gap-3">
                  <RefreshCw className="animate-spin text-neutral-400" size={24} />
                  <span className="text-[10px] uppercase font-bold tracking-widest text-neutral-400">Calcolo statistiche...</span>
                </div>
              ) : adminStats ? (
                <div className="space-y-5">
                  {/* KPI Stats Grid */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-neutral-50 border border-neutral-200 p-3 rounded-2xl flex flex-col justify-between">
                      <div>
                        <span className="text-[9px] text-neutral-500 font-extrabold uppercase tracking-widest block mb-0.5">Auto in Piattaforma</span>
                        <span className="text-2xl font-black font-mono text-neutral-900">{adminStats.totalCars || 0}</span>
                      </div>
                      <span className="text-[8px] text-amber-600 font-bold uppercase mt-1">Parco auto attivo</span>
                    </div>

                    <div className="bg-neutral-50 border border-neutral-200 p-3 rounded-2xl flex flex-col justify-between">
                      <div>
                        <span className="text-[9px] text-neutral-500 font-extrabold uppercase tracking-widest block mb-0.5">Visite Utenti Anonimi</span>
                        <span className="text-2xl font-black font-mono text-neutral-900">{adminStats.viewStats?.anonymousVisits || 0}</span>
                      </div>
                      <span className="text-[8px] text-neutral-500 font-bold uppercase mt-1">Visitatori non registrati</span>
                    </div>

                    <div className="bg-neutral-50 border border-neutral-200 p-3 rounded-2xl flex flex-col justify-between">
                      <div>
                        <span className="text-[9px] text-neutral-500 font-extrabold uppercase tracking-widest block mb-0.5">Media Permanenza App</span>
                        <span className="text-xl font-black font-mono text-emerald-600">
                          {(() => {
                            const secs = adminStats.viewStats?.platformSessionCount > 0 
                              ? Math.round(adminStats.viewStats.totalPlatformSeconds / adminStats.viewStats.platformSessionCount) 
                              : 0;
                            if (secs === 0) return '0s';
                            if (secs < 60) return `${secs}s`;
                            return `${Math.floor(secs / 60)}m ${secs % 60}s`;
                          })()}
                        </span>
                      </div>
                      <span className="text-[8px] text-neutral-500 font-bold uppercase mt-1">Tempo medio sessione</span>
                    </div>

                    <div className="bg-neutral-50 border border-neutral-200 p-3 rounded-2xl flex flex-col justify-between">
                      <div>
                        <span className="text-[9px] text-neutral-500 font-extrabold uppercase tracking-widest block mb-0.5">Permanenza Media Feed</span>
                        <span className="text-xl font-black font-mono text-amber-600">
                          {(() => {
                            const secs = adminStats.viewStats?.totalFeedCount > 0 
                              ? Math.round(adminStats.viewStats.totalFeedSeconds / adminStats.viewStats.totalFeedCount) 
                              : 0;
                            return `${secs}s`;
                          })()}
                        </span>
                      </div>
                      <span className="text-[8px] text-neutral-500 font-bold uppercase mt-1">Focus su singola auto</span>
                    </div>
                  </div>

                  {/* Interazioni Leads Stats */}
                  <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-4 space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-widest text-neutral-800 border-b border-neutral-200 pb-2">
                      Statistiche Reali Leads & Interazioni
                    </h3>
                    <div className="space-y-2 font-mono text-xs">
                      <div className="flex justify-between items-center bg-white p-2.5 rounded-xl border border-neutral-200">
                        <span className="text-neutral-500 flex items-center gap-1.5">
                          <Eye size={12} className="text-neutral-700" /> Visualizzazioni Feed
                        </span>
                        <span className="font-bold text-neutral-900">{adminStats.viewStats?.totalViews || 0}</span>
                      </div>
                      
                      <div className="flex justify-between items-center bg-white p-2.5 rounded-xl border border-neutral-200">
                        <span className="text-neutral-500 flex items-center gap-1.5">
                          <Users size={12} className="text-neutral-400" /> Visite Totali Anonime
                        </span>
                        <span className="font-bold text-amber-600">{adminStats.viewStats?.anonymousVisits || 0}</span>
                      </div>

                      <div className="flex justify-between items-center bg-white p-2.5 rounded-xl border border-neutral-200">
                        <span className="text-neutral-500 flex items-center gap-1.5">
                          <Shield size={12} className="text-amber-600" /> Visite Utenti Registrati
                        </span>
                        <span className="font-bold text-neutral-900">{adminStats.viewStats?.registeredVisits || 0}</span>
                      </div>

                      <div className="flex justify-between items-center bg-white p-2.5 rounded-xl border border-neutral-200">
                        <span className="text-neutral-500 flex items-center gap-1.5">
                          <Building2 size={12} className="text-neutral-700" /> Click Pagine Concessionari
                        </span>
                        <span className="font-bold text-neutral-900">{adminStats.viewStats?.dealerPageClicks || 0}</span>
                      </div>

                      <div className="flex justify-between items-center bg-white p-2.5 rounded-xl border border-neutral-200">
                        <span className="text-neutral-500 flex items-center gap-1.5">
                          <PhoneCall size={12} className="text-sky-600" /> Chiamate in Uscita
                        </span>
                        <span className="font-bold text-sky-600">{adminStats.viewStats?.callsStarted || 0}</span>
                      </div>

                      <div className="flex justify-between items-center bg-white p-2.5 rounded-xl border border-neutral-200">
                        <span className="text-neutral-500 flex items-center gap-1.5">
                          <MessageSquare size={12} className="text-emerald-600" /> Messaggi WhatsApp Inviati
                        </span>
                        <span className="font-bold text-emerald-600">{adminStats.viewStats?.whatsappStarted || 0}</span>
                      </div>

                      <div className="flex justify-between items-center bg-white p-2.5 rounded-xl border border-neutral-200">
                        <span className="text-neutral-500 flex items-center gap-1.5">
                          <Mail size={12} className="text-purple-600" /> Lead Moduli Contatto Inviati
                        </span>
                        <span className="font-bold text-purple-600">{adminStats.viewStats?.leadsSent || 0}</span>
                      </div>
                    </div>
                  </div>

                  {/* Brand & Model Spaccato list */}
                  <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-4 space-y-3">
                    <div className="border-b border-neutral-200 pb-2 flex justify-between items-center">
                      <h3 className="text-xs font-black uppercase tracking-widest text-neutral-800">
                        Le 5 Marche Più Presenti
                      </h3>
                      <span className="text-[8px] uppercase tracking-wider font-extrabold text-neutral-400">Spaccato Modello</span>
                    </div>

                    <p className="text-[10px] text-neutral-500 leading-relaxed">
                      Clicca su una marca per visualizzare lo spaccato per modello con numero di auto e prezzo medio.
                    </p>

                    <div className="space-y-2 mt-2">
                      {adminStats.brandStatsList?.slice(0, 5).map((item) => {
                        const isExpanded = !!expandedBrands[item.brand];
                        return (
                          <div key={item.brand} className="border border-neutral-200 rounded-xl bg-white overflow-hidden shadow-sm">
                            {/* Main Brand row */}
                            <button
                              onClick={() => toggleBrandExpand(item.brand)}
                              className="w-full flex justify-between items-center p-3 text-left hover:bg-neutral-50 transition"
                            >
                              <div className="flex items-center gap-2">
                                {isExpanded ? <ChevronDown size={14} className="text-amber-600" /> : <ChevronRight size={14} className="text-neutral-400" />}
                                <span className="font-bold text-sm text-neutral-800 uppercase tracking-tight">{item.brand}</span>
                              </div>
                              <div className="flex items-center gap-3 text-xs font-mono">
                                <span className="text-neutral-500 font-bold">{item.count} auto</span>
                                <span className="text-amber-600 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-100">
                                  Media €{item.avgPrice.toLocaleString('it-IT')}
                                </span>
                              </div>
                            </button>

                            {/* Expandable Model breakdown list */}
                            <AnimatePresence initial={false}>
                              {isExpanded && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.2 }}
                                  className="border-t border-neutral-200 bg-neutral-50/50"
                                >
                                  <div className="p-2.5 space-y-1.5 font-mono text-[10px]">
                                    <div className="grid grid-cols-3 text-neutral-400 font-bold border-b border-neutral-150 pb-1 px-2 uppercase tracking-widest text-[8px]">
                                      <span>Modello</span>
                                      <span className="text-center">Quantità</span>
                                      <span className="text-right">Prezzo Medio</span>
                                    </div>
                                    {item.models?.map((m) => (
                                      <div key={m.model} className="grid grid-cols-3 text-neutral-600 py-1 px-2 border-b border-neutral-100 last:border-0 hover:bg-neutral-100/50 rounded transition">
                                        <span className="font-sans font-bold text-neutral-800 truncate">{m.model}</span>
                                        <span className="text-center font-bold">{m.count} auto</span>
                                        <span className="text-right text-amber-600 font-bold">€{m.avgPrice.toLocaleString('it-IT')}</span>
                                      </div>
                                    ))}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Single Feed stay times Leaderboard */}
                  <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-4 space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-widest text-neutral-800 border-b border-neutral-200 pb-2">
                      Tempi di Permanenza Feed Live
                    </h3>
                    <p className="text-[10px] text-neutral-500 leading-relaxed">
                      Statistiche reali di focus per ogni singola scheda veicolo (tempo di lettura/interazione nel feed).
                    </p>

                    <div className="space-y-2 max-h-[220px] overflow-y-auto mt-2 pr-1 font-mono text-[10px]">
                      <div className="grid grid-cols-3 text-neutral-400 font-bold border-b border-neutral-200 pb-1.5 px-1 uppercase tracking-widest text-[8px]">
                        <span>Veicolo / Feed</span>
                        <span className="text-center">Visualizzazioni</span>
                        <span className="text-right">Durata Media</span>
                      </div>
                      
                      {(() => {
                        const statsObj = (adminStats.viewStats?.feedItemStayStats || {}) as Record<string, { totalSeconds: number; viewCount: number }>;
                        const entries = Object.entries(statsObj);
                        if (entries.length === 0) {
                           return <div className="text-center py-4 text-neutral-400">Nessun dato di permanenza registrato</div>;
                        }
                        
                        return entries
                          .map(([carInfo, detail]) => ({
                            carInfo,
                            views: detail.viewCount,
                            avgSeconds: detail.viewCount > 0 ? Math.round(detail.totalSeconds / detail.viewCount) : 0
                          }))
                          .sort((a, b) => b.avgSeconds - a.avgSeconds)
                          .map((entry, index) => (
                            <div key={entry.carInfo} className="grid grid-cols-3 py-2 px-1 border-b border-neutral-100 hover:bg-neutral-100/50 rounded transition items-center">
                              <span className="text-neutral-800 font-sans font-bold truncate">
                                {index + 1}. {entry.carInfo}
                              </span>
                              <span className="text-center text-neutral-500 font-bold">{entry.views} focus</span>
                              <span className="text-right text-emerald-600 font-bold">{entry.avgSeconds}s spent</span>
                            </div>
                          ));
                      })()}
                    </div>
                  </div>

                  {/* Fuel & Brand Visual Data distribution */}
                  <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-4 space-y-4">
                    <h3 className="text-xs font-black uppercase tracking-widest text-neutral-800 border-b border-neutral-200 pb-2">
                      Distribuzione Alimentazione Stock
                    </h3>
                    <div className="space-y-2.5">
                      {Object.entries(adminStats.fuelStats).map(([fuel, count]) => {
                        const fuelValues = Object.values(adminStats.fuelStats) as number[];
                        const maxCount = Math.max(...fuelValues);
                        const numCount = Number(count);
                        const percentage = maxCount > 0 ? (numCount / maxCount) * 100 : 0;
                        return (
                          <div key={fuel} className="space-y-1">
                            <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest">
                              <span className="text-neutral-600">{fuel}</span>
                              <span className="font-mono text-neutral-800">{count} auto</span>
                            </div>
                            <div className="h-1.5 w-full bg-neutral-200 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-neutral-700 rounded-full" 
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Registered Users List database details */}
                  <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-4 space-y-3.5">
                    <h3 className="text-xs font-black uppercase tracking-widest text-neutral-800 border-b border-neutral-200 pb-2 flex justify-between items-center">
                      <span>Anagrafica Utenti Sincronizzati</span>
                      <span className="text-[9px] font-mono font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-100">DB LIVE</span>
                    </h3>
                    
                    <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                      {adminStats.users.map((user) => (
                        <div key={user.id} className="bg-white p-3 rounded-xl border border-neutral-200 flex flex-col gap-1.5 font-mono text-[10px] shadow-sm">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-neutral-800 text-xs">{user.nome}</span>
                            <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded ${
                              user.role === 'admin' ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-neutral-100 text-neutral-600'
                            }`}>
                              {user.role}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-1 text-neutral-500">
                            <div>• Email: {user.email}</div>
                            <div>• Tel: {user.telefono || 'N/D'}</div>
                            <div className="col-span-2">• Azienda: {user.concessionaria || 'N/D'}</div>
                            <div>• Pref: {user.favorites?.length || 0} Garage</div>
                            <div>• Seguiti: {user.followedDealers?.length || 0} Dealers</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Dealer Real API Table Section */}
                  <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-4 space-y-3.5 animate-fade-in">
                    <div className="border-b border-neutral-200 pb-2">
                      <h3 className="text-xs font-black uppercase tracking-widest text-neutral-800 flex justify-between items-center">
                        <span>API Concessionarie Reali</span>
                        <span className="text-[8px] bg-emerald-900 text-white font-mono px-2 py-0.5 rounded font-black tracking-widest">LIVE ENDPOINTS</span>
                      </h3>
                      <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-widest mt-1">Esportazione per ogni dealer in piattaforma</p>
                    </div>
                    <p className="text-[10px] text-neutral-500 leading-relaxed">
                      Utilizza questi link diretti per configurare form contatti e commenti nel CRM esterno di ciascun dealer presente in piattaforma.
                    </p>

                    <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                      {realDealers.map((d) => {
                        const origin = typeof window !== 'undefined' ? window.location.origin : '';
                        const leadsUrl = `${origin}/api/export/leads?dealerId=${d.id}`;
                        const commentsUrl = `${origin}/api/export/comments?dealerId=${d.id}`;
                        
                        return (
                          <div key={d.id} className="bg-white p-3.5 rounded-xl border border-neutral-200 space-y-3 shadow-sm">
                            <div className="flex justify-between items-center border-b border-neutral-100 pb-1.5">
                              <span className="font-extrabold text-neutral-800 text-[11px] uppercase tracking-wider">{d.nome}</span>
                              <span className="text-[9px] font-mono bg-neutral-100 text-neutral-700 px-2 py-0.5 rounded border border-neutral-200">{d.id}</span>
                            </div>
                            
                            <div className="space-y-2">
                              {/* Leads Row */}
                              <div className="space-y-1">
                                <div className="flex justify-between items-center text-[8px] font-black tracking-widest uppercase text-emerald-700">
                                  <span>API Leads (Form Contatti)</span>
                                  <button
                                    onClick={() => {
                                      navigator.clipboard.writeText(leadsUrl);
                                      setCopiedApiField(`leads-${d.id}`);
                                      setTimeout(() => setCopiedApiField(null), 2000);
                                    }}
                                    className="text-neutral-400 hover:text-neutral-700 transition"
                                    title="Copia"
                                  >
                                    {copiedApiField === `leads-${d.id}` ? (
                                      <span className="text-[8px] text-emerald-600 font-bold uppercase tracking-wider flex items-center gap-0.5"><Check size={8} /> Copiato</span>
                                    ) : (
                                      <Copy size={10} />
                                    )}
                                  </button>
                                </div>
                                <div className="bg-neutral-50 rounded p-1.5 font-mono text-[9px] text-neutral-600 truncate select-all">
                                  {leadsUrl}
                                </div>
                              </div>

                              {/* Comments Row */}
                              <div className="space-y-1">
                                <div className="flex justify-between items-center text-[8px] font-black tracking-widest uppercase text-blue-700">
                                  <span>API Commenti Auto</span>
                                  <button
                                    onClick={() => {
                                      navigator.clipboard.writeText(commentsUrl);
                                      setCopiedApiField(`comments-${d.id}`);
                                      setTimeout(() => setCopiedApiField(null), 2000);
                                    }}
                                    className="text-neutral-400 hover:text-neutral-700 transition"
                                    title="Copia"
                                  >
                                    {copiedApiField === `comments-${d.id}` ? (
                                      <span className="text-[8px] text-emerald-600 font-bold uppercase tracking-wider flex items-center gap-0.5"><Check size={8} /> Copiato</span>
                                    ) : (
                                      <Copy size={10} />
                                    )}
                                  </button>
                                </div>
                                <div className="bg-neutral-50 rounded p-1.5 font-mono text-[9px] text-neutral-600 truncate select-all">
                                  {commentsUrl}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* CRM API Export Section */}
                  <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-4 space-y-4">
                    <div className="border-b border-neutral-200 pb-2">
                      <h3 className="text-xs font-black uppercase tracking-widest text-neutral-800 flex justify-between items-center">
                        <span>Configurazione API CRM Esterno</span>
                        <span className="text-[8px] bg-neutral-900 text-white font-mono px-2 py-0.5 rounded font-black tracking-widest">JSON API</span>
                      </h3>
                      <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-widest mt-1">Connettori in uscita per l'esportazione</p>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1">Seleziona Concessionaria (Dealer)</label>
                        <select
                          value={selectedDealerApi}
                          onChange={(e) => setSelectedDealerApi(e.target.value)}
                          className="w-full bg-white border border-neutral-200 rounded-xl px-3 py-2 text-xs font-medium text-neutral-800 focus:outline-none focus:ring-1 focus:ring-neutral-900 cursor-pointer"
                        >
                          {realDealers.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.nome} ({d.id})
                            </option>
                          ))}
                          <option value="motixdrive">MotixDrive (Noleggio a Lungo Termine - NLT)</option>
                        </select>
                      </div>

                      {/* Display Endpoints */}
                      <div className="space-y-2.5">
                        {selectedDealerApi !== 'motixdrive' ? (
                          <>
                            {/* Lead Export Endpoint */}
                            <div className="bg-white border border-neutral-200 rounded-xl p-3 space-y-1.5 relative shadow-sm">
                              <div className="flex justify-between items-center">
                                <span className="text-[8px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded border border-emerald-100">GET Leads (Contatti Form)</span>
                                <button
                                  onClick={() => {
                                    const origin = typeof window !== 'undefined' ? window.location.origin : '';
                                    const url = `${origin}/api/export/leads?dealerId=${selectedDealerApi}`;
                                    navigator.clipboard.writeText(url);
                                    setCopiedApiField('leads');
                                    setTimeout(() => setCopiedApiField(null), 2000);
                                  }}
                                  className="text-neutral-400 hover:text-neutral-700 transition cursor-pointer"
                                  title="Copia URL"
                                >
                                  {copiedApiField === 'leads' ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                                </button>
                              </div>
                              <div className="bg-neutral-50 rounded p-1.5 font-mono text-[9px] text-neutral-700 truncate select-all">
                                {typeof window !== 'undefined' ? window.location.origin : ''}/api/export/leads?dealerId={selectedDealerApi}
                              </div>
                              <p className="text-[9px] text-neutral-500 leading-relaxed">
                                Copia questo endpoint nel tuo CRM (o Zapier) per ricevere in tempo reale tutte le sottomissioni dei moduli contatto per questo dealer.
                              </p>
                            </div>

                            {/* Comment Export Endpoint */}
                            <div className="bg-white border border-neutral-200 rounded-xl p-3 space-y-1.5 relative shadow-sm">
                              <div className="flex justify-between items-center">
                                <span className="text-[8px] font-black uppercase tracking-widest bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-100">GET Commenti Auto</span>
                                <button
                                  onClick={() => {
                                    const origin = typeof window !== 'undefined' ? window.location.origin : '';
                                    const url = `${origin}/api/export/comments?dealerId=${selectedDealerApi}`;
                                    navigator.clipboard.writeText(url);
                                    setCopiedApiField('comments');
                                    setTimeout(() => setCopiedApiField(null), 2000);
                                  }}
                                  className="text-neutral-400 hover:text-neutral-700 transition cursor-pointer"
                                  title="Copia URL"
                                >
                                  {copiedApiField === 'comments' ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                                </button>
                              </div>
                              <div className="bg-neutral-50 rounded p-1.5 font-mono text-[9px] text-neutral-700 truncate select-all">
                                {typeof window !== 'undefined' ? window.location.origin : ''}/api/export/comments?dealerId={selectedDealerApi}
                              </div>
                              <p className="text-[9px] text-neutral-500 leading-relaxed">
                                Esporta l'elenco dei commenti e messaggi degli utenti associati ai veicoli in stock per questo concessionario.
                              </p>
                            </div>
                          </>
                        ) : (
                          <>
                            {/* NLT Export Endpoint */}
                            <div className="bg-white border border-neutral-200 rounded-xl p-3 space-y-1.5 relative shadow-sm font-sans">
                              <div className="flex justify-between items-center">
                                <span className="text-[8px] font-black uppercase tracking-widest bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded border border-indigo-100">GET Leads NLT + Configurazione</span>
                                <button
                                  onClick={() => {
                                    const origin = typeof window !== 'undefined' ? window.location.origin : '';
                                    const url = `${origin}/api/export/nlt-leads`;
                                    navigator.clipboard.writeText(url);
                                    setCopiedApiField('nlt');
                                    setTimeout(() => setCopiedApiField(null), 2000);
                                  }}
                                  className="text-neutral-400 hover:text-neutral-700 transition cursor-pointer"
                                  title="Copia URL"
                                >
                                  {copiedApiField === 'nlt' ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                                </button>
                              </div>
                              <div className="bg-neutral-50 rounded p-1.5 font-mono text-[9px] text-neutral-700 truncate select-all">
                                {typeof window !== 'undefined' ? window.location.origin : ''}/api/export/nlt-leads
                              </div>
                              <p className="text-[9px] text-neutral-500 leading-relaxed">
                                Esporta i moduli contatto del Noleggio a Lungo Termine (NLT) con i parametri personalizzati dall'utente (anticipo, mesi, chilometraggio annuo e canone dinamico).
                              </p>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Simulator Driver tool (to trigger lead actions) */}
                  <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-4 space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-widest text-amber-600">
                      Simulatore Interazioni Utente
                    </h3>
                    <p className="text-[10px] text-neutral-500 leading-relaxed mb-2">
                      Clicca i pulsanti in basso per simulare in tempo reale il comportamento degli utenti sull'app ed incrementare i dati nel database.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleTriggerSimulatedVisit('totalViews')}
                        className="bg-white hover:bg-neutral-50 border border-neutral-200 p-2 rounded-xl text-[9px] uppercase tracking-wider font-bold transition text-left flex items-center justify-between shadow-sm text-neutral-700"
                      >
                        <span>+1 Visita Auto</span>
                        <Eye size={12} className="text-neutral-400" />
                      </button>
                      <button
                        onClick={() => handleTriggerSimulatedVisit('dealerPageClicks')}
                        className="bg-white hover:bg-neutral-50 border border-neutral-200 p-2 rounded-xl text-[9px] uppercase tracking-wider font-bold transition text-left flex items-center justify-between shadow-sm text-neutral-700"
                      >
                        <span>+1 Click Dealer</span>
                        <Users size={12} className="text-neutral-400" />
                      </button>
                      <button
                        onClick={() => handleTriggerSimulatedVisit('callsStarted')}
                        className="bg-white hover:bg-neutral-50 border border-neutral-200 p-2 rounded-xl text-[9px] uppercase tracking-wider font-bold transition text-left flex items-center justify-between shadow-sm text-neutral-700"
                      >
                        <span>+1 Chiamata Lead</span>
                        <PhoneCall size={12} className="text-neutral-400" />
                      </button>
                      <button
                        onClick={() => handleTriggerSimulatedVisit('whatsappStarted')}
                        className="bg-white hover:bg-neutral-50 border border-neutral-200 p-2 rounded-xl text-[9px] uppercase tracking-wider font-bold transition text-left flex items-center justify-between shadow-sm text-neutral-700"
                      >
                        <span>+1 Click WhatsApp</span>
                        <MessageSquare size={12} className="text-neutral-400" />
                      </button>
                      <button
                        onClick={() => handleTriggerSimulatedVisit('leadsSent')}
                        className="bg-white hover:bg-neutral-50 border border-neutral-200 p-2 rounded-xl text-[9px] uppercase tracking-wider font-bold transition text-left flex items-center justify-between col-span-2 shadow-sm text-neutral-700"
                      >
                        <span>+1 Richiesta Modulo Contatto (Lead)</span>
                        <Mail size={12} className="text-neutral-400" />
                      </button>
                      <button
                        onClick={() => handleTriggerSimulatedVisit('anonymousVisits')}
                        className="bg-white hover:bg-neutral-50 border border-neutral-200 p-2 rounded-xl text-[9px] uppercase tracking-wider font-bold transition text-left flex items-center justify-between shadow-sm text-neutral-700"
                      >
                        <span>+1 Visita Anonimo</span>
                        <Users size={12} className="text-neutral-400" />
                      </button>
                      <button
                        onClick={() => handleTriggerSimulatedVisit('registeredVisits')}
                        className="bg-white hover:bg-neutral-50 border border-neutral-200 p-2 rounded-xl text-[9px] uppercase tracking-wider font-bold transition text-left flex items-center justify-between shadow-sm text-neutral-700"
                      >
                        <span>+1 Visita Registrato</span>
                        <Shield size={12} className="text-neutral-400" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-10 text-neutral-400">Impossibile caricare le statistiche</div>
              )}
            </motion.div>
          ) : (
            /* ================================= AUTHENTICATED USER DASHBOARD ================================= */
            <motion.div
              key="auth-dashboard"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="flex flex-col gap-5 w-full text-left"
            >
              {/* Segment Toggle Selector */}
              <div className="flex bg-neutral-100 p-1 rounded-2xl border border-neutral-200 gap-1 mt-1">
                <button
                  onClick={() => setActiveSegment('garage')}
                  className={`flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-300 cursor-pointer flex items-center justify-center gap-2 ${
                    activeSegment === 'garage'
                      ? 'bg-neutral-900 text-white shadow font-black border border-transparent'
                      : 'text-neutral-500 hover:text-neutral-850'
                  }`}
                  id="segment-garage-btn"
                >
                  <Heart size={13} className={activeSegment === 'garage' ? 'fill-white' : ''} />
                  Il Mio Garage
                </button>
                <button
                  onClick={() => setActiveSegment('settings')}
                  className={`flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-300 cursor-pointer flex items-center justify-center gap-2 ${
                    activeSegment === 'settings'
                      ? 'bg-neutral-900 text-white shadow font-black border border-transparent'
                      : 'text-neutral-500 hover:text-neutral-850'
                  }`}
                  id="segment-settings-btn"
                >
                  <User size={13} />
                  Gestione Account
                </button>
              </div>

              {activeSegment === 'garage' ? (
                <GarageScreen
                  listings={listings}
                  favoritedIds={favoritedIds}
                  onToggleFavorite={onToggleFavorite}
                  showToast={showToast}
                  onNavigateToFeedWithCar={onNavigateToFeedWithCar}
                />
              ) : (
                <>
                  {/* Profile Card Banner */}
                  <div className="relative overflow-hidden bg-neutral-50 rounded-3xl p-5 border border-neutral-200 shadow-sm">
                    <div className="absolute right-0 top-0 translate-x-1/4 -translate-y-1/4 w-32 h-32 rounded-full bg-neutral-100 blur-xl pointer-events-none" />
                    
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-neutral-200 to-neutral-100 border border-neutral-300 flex items-center justify-center text-neutral-800 font-black text-xl shadow-inner uppercase shrink-0">
                        {currentUser.nome.substring(0, 2)}
                      </div>
                      <div className="space-y-1 leading-none">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-neutral-900 text-base tracking-tight leading-none">
                            {currentUser.nome}
                          </span>
                          {currentUser.role === 'admin' ? (
                            <span className="bg-amber-100 text-amber-800 border border-amber-200 text-[8px] px-1.5 py-0.5 rounded uppercase font-black tracking-widest leading-none">
                              Admin
                            </span>
                          ) : (
                            <span className="bg-neutral-900 text-white text-[8px] px-1.5 py-0.5 rounded uppercase font-black tracking-widest leading-none">
                              PRO
                            </span>
                          )}
                        </div>
                        <span className="text-neutral-500 text-xs block truncate max-w-[180px]">{currentUser.email}</span>
                        <span className="text-neutral-400 text-[10px] font-bold uppercase tracking-wider block mt-1 leading-none">
                          {currentUser.concessionaria || 'Concessionaria Indipendente'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Statistics Row for current user */}
                  <div className="grid grid-cols-3 bg-neutral-50 rounded-2xl p-3 text-center border border-neutral-200">
                    <div className="border-r border-neutral-200">
                      <span className="text-[8px] font-extrabold uppercase text-neutral-500 tracking-wider block mb-0.5">Garage</span>
                      <span className="text-lg font-black font-mono text-neutral-900 leading-none">
                        {currentUser.favorites?.length || 0}
                      </span>
                    </div>
                    <div className="border-r border-neutral-200">
                      <span className="text-[8px] font-extrabold uppercase text-neutral-500 tracking-wider block mb-0.5">Seguiti</span>
                      <span className="text-lg font-black font-mono text-neutral-900 leading-none">
                        {currentUser.followedDealers?.length || 0}
                      </span>
                    </div>
                    <div>
                      <span className="text-[8px] font-extrabold uppercase text-neutral-500 tracking-wider block mb-0.5">Confronti</span>
                      <span className="text-lg font-black font-mono text-neutral-900 leading-none">
                        {currentUser.comparisons?.length || 0}
                      </span>
                    </div>
                  </div>

                  {/* Admin Panel Entry Link */}
                  {currentUser.role === 'admin' && (
                    <button
                      onClick={() => setShowAdminPanel(true)}
                      className="w-full bg-amber-500 hover:bg-amber-650 text-black font-black py-4 rounded-2xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition shadow-md border border-amber-600/20"
                      id="admin-panel-enter-btn"
                    >
                      <Shield size={15} />
                      Dettagli Statistici Admin Completi
                    </button>
                  )}

                  {/* Edit Profile Sub-form */}
                  <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-4">
                    <div className="flex justify-between items-center border-b border-neutral-200 pb-2 mb-3.5">
                      <h3 className="text-xs font-black uppercase tracking-widest text-neutral-800">
                        Modifica Dati Profilo
                      </h3>
                      {!isEditingProfile && (
                        <button
                          onClick={() => setIsEditingProfile(true)}
                          className="text-[10px] text-neutral-500 hover:text-neutral-800 font-bold underline transition"
                        >
                          Modifica
                        </button>
                      )}
                    </div>

                    {!isEditingProfile ? (
                      <div className="space-y-3 text-xs leading-none">
                        <div className="flex justify-between items-center">
                          <span className="text-neutral-500">Nome</span>
                          <span className="font-bold text-neutral-800">{currentUser.nome}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-neutral-500">Telefono</span>
                          <span className="font-bold font-mono text-neutral-800">{currentUser.telefono || 'Non inserito'}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-neutral-500">Concessionaria</span>
                          <span className="font-bold text-neutral-800">{currentUser.concessionaria || 'Non inserito'}</span>
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={handleProfileUpdate} className="space-y-3">
                        <div className="space-y-2">
                          <div className="space-y-1">
                            <label className="text-[9px] text-neutral-500 uppercase font-bold">Nome e Cognome</label>
                            <input
                              type="text"
                              value={editNome}
                              onChange={(e) => setEditNome(e.target.value)}
                              className="w-full bg-white border border-neutral-200 rounded-xl py-2.5 px-3 text-xs text-neutral-800 placeholder-neutral-400 focus:outline-none focus:border-neutral-400 transition-all font-medium"
                              required
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[9px] text-neutral-500 uppercase font-bold">Telefono</label>
                            <input
                              type="tel"
                              value={editTelefono}
                              onChange={(e) => setEditTelefono(e.target.value)}
                              className="w-full bg-white border border-neutral-200 rounded-xl py-2.5 px-3 text-xs text-neutral-800 placeholder-neutral-400 focus:outline-none focus:border-neutral-400 transition-all font-medium"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[9px] text-neutral-500 uppercase font-bold">Nome Concessionaria</label>
                            <input
                              type="text"
                              value={editConcessionaria}
                              onChange={(e) => setEditConcessionaria(e.target.value)}
                              className="w-full bg-white border border-neutral-200 rounded-xl py-2.5 px-3 text-xs text-neutral-800 placeholder-neutral-400 focus:outline-none focus:border-neutral-400 transition-all font-medium"
                            />
                          </div>
                        </div>

                        <div className="flex gap-2 pt-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setIsEditingProfile(false);
                              setEditNome(currentUser.nome);
                              setEditTelefono(currentUser.telefono);
                              setEditConcessionaria(currentUser.concessionaria);
                            }}
                            className="flex-1 bg-white hover:bg-neutral-50 border border-neutral-200 text-neutral-700 font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer text-center shadow-sm"
                          >
                            Annulla
                          </button>
                          <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 bg-neutral-900 hover:bg-neutral-800 text-white font-black py-2.5 rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer text-center"
                          >
                            {loading ? 'Salvataggio...' : 'Salva DB'}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>

                  {/* Logout Button */}
                  <button
                    onClick={onLogout}
                    className="mt-4 w-full bg-white hover:bg-neutral-50 border border-neutral-200 text-red-600 font-bold py-3.5 rounded-xl text-xs uppercase tracking-wider transition duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                    id="profile-logout-btn"
                  >
                    <LogOut size={14} />
                    Disconnetti Account
                  </button>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
