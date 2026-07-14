import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Car, Key, Search, Heart, User, Sparkles, MapPin, 
  SlidersHorizontal, RotateCcw, Fuel, Trash2, Info, 
  MapIcon, Phone, Calendar, HeartOff, Star, ArrowRight,
  MessageSquare, Layers, ChevronLeft, ChevronRight
} from 'lucide-react';
import { CarListing, CarFilters } from '../types';
import { VocalAssistant } from './VocalAssistant';
import { ListingDetailDrawer } from './ListingDetailDrawer';
import { ProfileScreen } from './ProfileScreen';

interface DesktopMarketplaceProps {
  listings: CarListing[];
  loading: boolean;
  activeFilters: CarFilters;
  onApplyFilters: (filters: CarFilters) => void;
  onResetFilters: () => void;
  favoritedIds: string[];
  onToggleFavorite: (id: string) => void;
  onAddCommentToCar: (carId: string, commentText: string) => void;
  showToast: (msg: string) => void;
  onDetectLocation: () => void;
  userCity: string;
  followedDealerIds: string[];
  onToggleFollowDealer: (dealerId: string) => void;
  activeCategory: 'vendita' | 'noleggio';
  onCategoryChange: (category: 'vendita' | 'noleggio') => void;
  onFilterByDealer: (dealerId: string) => void;
  onRemoveDealerFilter: () => void;
  currentUser: any;
  onLoginSuccess: (user: any) => void;
  onLogout: () => void;
  onUpdateUser: (updated: any) => void;
  handleNavigateToFeedWithCar: (carId: string) => void;
}

export const DesktopMarketplace: React.FC<DesktopMarketplaceProps> = ({
  listings,
  loading,
  activeFilters,
  onApplyFilters,
  onResetFilters,
  favoritedIds,
  onToggleFavorite,
  onAddCommentToCar,
  showToast,
  onDetectLocation,
  userCity,
  followedDealerIds = [],
  onToggleFollowDealer,
  activeCategory,
  onCategoryChange,
  onFilterByDealer,
  onRemoveDealerFilter,
  currentUser,
  onLoginSuccess,
  onLogout,
  onUpdateUser,
  handleNavigateToFeedWithCar,
}) => {
  const [desktopTab, setDesktopTab] = useState<'catalogo' | 'garage' | 'profilo'>('catalogo');
  const [selectedCar, setSelectedCar] = useState<CarListing | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // Carousel ref and handler for Stock Italia section
  const carouselRef = useRef<HTMLDivElement>(null);
  const handleScrollCarousel = (direction: 'left' | 'right') => {
    if (carouselRef.current) {
      const scrollAmount = direction === 'left' ? -300 : 300;
      carouselRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const stockItaliaCars = useMemo(() => {
    const filtered = listings.filter(car => car.source === 'stock_italia');
    // Randomly sort the list and select exactly 6 items
    const shuffled = [...filtered].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 6);
  }, [listings]);

  // Regional cascade map
  const REGIONS_DATA: Record<string, string[]> = {
    'Lazio': ['Roma'],
    'Lombardia': ['Milano'],
    'Campania': ['Napoli'],
    'Abruzzo': ['Pescara'],
  };

  // Comprehensive filters for desktop sidebar
  const [brandSearch, setBrandSearch] = useState(activeFilters.marca || '');
  const [modelSelect, setModelSelect] = useState(activeFilters.modello || '');
  const [fuelSelect, setFuelSelect] = useState(activeFilters.fuel || '');
  const [maxPriceInput, setMaxPriceInput] = useState(activeFilters.max_price || '');
  const [minPriceInput, setMinPriceInput] = useState(activeFilters.min_price || '');
  const [regioneSelect, setRegioneSelect] = useState(activeFilters.regione || '');
  const [provinciaSelect, setProvinciaSelect] = useState(activeFilters.provincia || '');
  const [sourceSelect, setSourceSelect] = useState(activeFilters.source || 'all');
  const [maxKmSelect, setMaxKmSelect] = useState(activeFilters.max_km ?? 250000);
  const [keywordSearch, setKeywordSearch] = useState(activeFilters.search || '');

  // Synchronize internal filter states when parent activeFilters updates (e.g., from Guido AI)
  useEffect(() => {
    setBrandSearch(activeFilters.marca || '');
    setModelSelect(activeFilters.modello || '');
    setFuelSelect(activeFilters.fuel || '');
    setMaxPriceInput(activeFilters.max_price || '');
    setMinPriceInput(activeFilters.min_price || '');
    setRegioneSelect(activeFilters.regione || '');
    setProvinciaSelect(activeFilters.provincia || '');
    setSourceSelect(activeFilters.source || 'all');
    setMaxKmSelect(activeFilters.max_km ?? 250000);
    setKeywordSearch(activeFilters.search || '');
  }, [activeFilters]);

  // Compute unique brands & fuels dynamically from stock
  const uniqueBrandsInStock = useMemo(() => {
    return Array.from(new Set(listings.map((c) => c.marca))).sort();
  }, [listings]);

  const uniqueFuelsInStock = useMemo(() => {
    return Array.from(new Set(listings.map((c) => c.carburante))).sort();
  }, [listings]);

  // Compute available models based on selected brand
  const availableModels = useMemo(() => {
    if (brandSearch) {
      const filteredListings = listings.filter(
        (car) => car.marca.toLowerCase() === brandSearch.toLowerCase()
      );
      return Array.from(new Set(filteredListings.map((car) => car.modello))).sort();
    }
    return [];
  }, [brandSearch, listings]);

  // Handle manual filtering in sidebar
  const handleApplySidebarFilters = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = {
      ...activeFilters,
      marca: brandSearch,
      modello: modelSelect,
      fuel: fuelSelect,
      max_price: maxPriceInput,
      min_price: minPriceInput,
      regione: regioneSelect,
      provincia: provinciaSelect,
      source: sourceSelect,
      max_km: maxKmSelect,
      search: keywordSearch,
    };
    onApplyFilters(updated);
  };

  const handleResetSidebarFilters = () => {
    setBrandSearch('');
    setModelSelect('');
    setFuelSelect('');
    setMaxPriceInput('');
    setMinPriceInput('');
    setRegioneSelect('');
    setProvinciaSelect('');
    setSourceSelect('all');
    setMaxKmSelect(250000);
    setKeywordSearch('');
    onResetFilters();
  };

  // Filter listings based on activeCategory
  const displayedListings = useMemo(() => {
    const filtered = listings.filter(car => {
      if (activeCategory === 'noleggio') {
        return car.source === 'noleggio';
      } else {
        return car.source !== 'noleggio';
      }
    });
    return filtered;
  }, [listings, activeCategory]);

  const hasActiveFilters = !!(
    activeFilters.marca ||
    activeFilters.modello ||
    activeFilters.fuel ||
    activeFilters.min_price ||
    activeFilters.max_price ||
    activeFilters.search ||
    activeFilters.regione ||
    activeFilters.provincia ||
    (activeFilters.max_km !== undefined && activeFilters.max_km < 250000) ||
    activeFilters.dealerId
  );

  return (
    <div className="w-full min-h-screen bg-neutral-50 flex flex-col font-sans text-neutral-900 select-none">
      
      {/* Premium Desktop Navbar */}
      <header className="sticky top-0 z-[100] w-full bg-neutral-950 text-white border-b border-neutral-900 shadow-md">
        <div className="w-full px-[5%] h-20 flex items-center justify-between">
          
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-cyan-500 to-blue-600 p-2.5 rounded-xl shadow-lg shadow-cyan-500/15">
              <Car size={24} className="text-white animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-black tracking-tighter uppercase italic">
                  MOTIXDRIVE
                </span>
                <span className="text-xs bg-cyan-500 text-neutral-950 font-black px-1.5 py-0.5 rounded italic">
                  LIVE
                </span>
              </div>
              <span className="text-[10px] text-neutral-400 font-medium uppercase tracking-widest block">
                Social Automotive Commerce
              </span>
            </div>
          </div>

          {/* Center Tabs Navigation */}
          <nav className="flex items-center gap-1">
            <button
              onClick={() => {
                setDesktopTab('catalogo');
                onCategoryChange('vendita');
              }}
              className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-200 flex items-center gap-2 ${
                desktopTab === 'catalogo' && activeCategory === 'vendita'
                  ? 'bg-white text-neutral-950 shadow-sm'
                  : 'text-neutral-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Car size={16} />
              Auto in Vendita
            </button>

            <button
              onClick={() => {
                setDesktopTab('catalogo');
                onCategoryChange('noleggio');
              }}
              className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-200 flex items-center gap-2 ${
                desktopTab === 'catalogo' && activeCategory === 'noleggio'
                  ? 'bg-white text-neutral-950 shadow-sm'
                  : 'text-neutral-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Key size={16} />
              Noleggio NLT
            </button>

            <button
              onClick={() => setDesktopTab('garage')}
              className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-200 flex items-center gap-2 relative ${
                desktopTab === 'garage'
                  ? 'bg-white text-neutral-950 shadow-sm'
                  : 'text-neutral-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Heart size={16} className={favoritedIds.length > 0 ? "text-red-500 fill-red-500 animate-pulse" : ""} />
              Il Mio Garage
              {favoritedIds.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] font-black h-5 min-w-5 px-1 rounded-full flex items-center justify-center border border-neutral-950 shadow-md">
                  {favoritedIds.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setDesktopTab('profilo')}
              className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-200 flex items-center gap-2 ${
                desktopTab === 'profilo'
                  ? 'bg-white text-neutral-950 shadow-sm'
                  : 'text-neutral-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <User size={16} />
              Profilo {currentUser?.nome ? `(${currentUser.nome})` : ''}
            </button>
          </nav>

          {/* Right Area: GPS Location & Distance sorting */}
          <div className="flex items-center gap-4">
            <button
              onClick={onDetectLocation}
              className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-xs font-bold px-4 py-2.5 rounded-xl text-neutral-200 hover:text-white transition-all transform active:scale-95"
            >
              <MapPin size={15} className="text-cyan-400" />
              <span>{userCity ? `Vicine a: ${userCity}` : 'Rileva Posizione GPS'}</span>
            </button>
          </div>

        </div>
      </header>

      {/* Main Workspace Layout */}
      <main className="w-full max-w-none px-[5%] py-8 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: Guido AI Assistant & Search Filters (always interactive on side) */}
        <section className="lg:col-span-4 xl:col-span-4 space-y-6 lg:sticky lg:top-24">
          
          {/* Active Filters list banner */}
          {hasActiveFilters && (
            <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-neutral-400 uppercase tracking-wider">Filtri Attivi</span>
                <button 
                  onClick={handleResetSidebarFilters}
                  className="text-xs text-red-500 hover:text-red-600 font-bold flex items-center gap-1"
                >
                  <RotateCcw size={12} />
                  Azzera
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeFilters.marca && (
                  <span className="bg-neutral-100 text-neutral-800 text-[11px] font-bold px-2.5 py-1 rounded-lg border border-neutral-200 flex items-center gap-1">
                    Marca: {activeFilters.marca}
                  </span>
                )}
                {activeFilters.modello && (
                  <span className="bg-neutral-100 text-neutral-800 text-[11px] font-bold px-2.5 py-1 rounded-lg border border-neutral-200 flex items-center gap-1">
                    Modello: {activeFilters.modello}
                  </span>
                )}
                {activeFilters.fuel && (
                  <span className="bg-neutral-100 text-neutral-800 text-[11px] font-bold px-2.5 py-1 rounded-lg border border-neutral-200 flex items-center gap-1">
                    Alimentazione: {activeFilters.fuel}
                  </span>
                )}
                {activeFilters.max_price && (
                  <span className="bg-neutral-100 text-neutral-800 text-[11px] font-bold px-2.5 py-1 rounded-lg border border-neutral-200 flex items-center gap-1">
                    Prezzo Max: €{Number(activeFilters.max_price).toLocaleString('it-IT')}
                  </span>
                )}
                {activeFilters.search && (
                  <span className="bg-neutral-100 text-neutral-800 text-[11px] font-bold px-2.5 py-1 rounded-lg border border-neutral-200 flex items-center gap-1">
                    Cerca: {activeFilters.search}
                  </span>
                )}
                {activeFilters.dealerId && (
                  <span className="bg-blue-50 text-blue-800 text-[11px] font-bold px-2.5 py-1 rounded-lg border border-blue-200 flex items-center gap-1">
                    Dealer Selezionato
                    <button onClick={onRemoveDealerFilter} className="text-blue-500 hover:text-blue-700 ml-1">×</button>
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Manual Sidebar Filter Form */}
          <form onSubmit={handleApplySidebarFilters} className="bg-white p-5 rounded-3xl border border-neutral-200 shadow-md space-y-4 text-left">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <h3 className="text-xs font-black text-neutral-500 uppercase tracking-wider flex items-center gap-2">
                <SlidersHorizontal size={14} />
                Ricerca Avanzata
              </h3>
              {(brandSearch || modelSelect || fuelSelect || maxPriceInput || minPriceInput || regioneSelect || provinciaSelect || sourceSelect || maxKmSelect < 250000 || keywordSearch) && (
                <button
                  type="button"
                  onClick={handleResetSidebarFilters}
                  className="text-xs text-red-500 hover:text-red-600 font-bold transition-all cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>

            {/* Keyword Search */}
            <div>
              <label className="text-[10px] text-neutral-400 font-black uppercase tracking-widest mb-1.5 block">Cerca per parola chiave</label>
              <input
                type="text"
                placeholder="Es. BMW, trazione integrale, ecc..."
                value={keywordSearch}
                onChange={(e) => setKeywordSearch(e.target.value)}
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5 text-xs focus:ring-2 focus:ring-neutral-950 focus:border-transparent outline-none transition-all font-medium text-neutral-800"
              />
            </div>

            {/* Brand Dropdown */}
            <div>
              <label className="text-[10px] text-neutral-400 font-black uppercase tracking-widest mb-1.5 block">Marca</label>
              <select
                value={brandSearch}
                onChange={(e) => {
                  setBrandSearch(e.target.value);
                  setModelSelect(''); // reset model on brand change
                }}
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5 text-xs focus:ring-2 focus:ring-neutral-950 focus:border-transparent outline-none transition-all font-medium text-neutral-800 cursor-pointer"
              >
                <option value="">Tutte le marche</option>
                {uniqueBrandsInStock.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            {/* Model Dropdown */}
            <div>
              <label className="text-[10px] text-neutral-400 font-black uppercase tracking-widest mb-1.5 block">Modello</label>
              <select
                value={modelSelect}
                disabled={!brandSearch}
                onChange={(e) => setModelSelect(e.target.value)}
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5 text-xs focus:ring-2 focus:ring-neutral-950 focus:border-transparent outline-none transition-all font-medium text-neutral-800 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <option value="">{brandSearch ? 'Tutti i modelli' : 'Seleziona marca prima'}</option>
                {availableModels.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            {/* Cascading Region and Province selects */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-neutral-400 font-black uppercase tracking-widest mb-1.5 block">Regione</label>
                <select
                  value={regioneSelect}
                  onChange={(e) => {
                    setRegioneSelect(e.target.value);
                    setProvinciaSelect(''); // reset province
                  }}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-2 py-2.5 text-xs focus:ring-2 focus:ring-neutral-950 focus:border-transparent outline-none transition-all font-medium text-neutral-800 cursor-pointer"
                >
                  <option value="">Tutte</option>
                  {Object.keys(REGIONS_DATA).map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] text-neutral-400 font-black uppercase tracking-widest mb-1.5 block">Provincia</label>
                <select
                  value={provinciaSelect}
                  disabled={!regioneSelect}
                  onChange={(e) => setProvinciaSelect(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-2 py-2.5 text-xs focus:ring-2 focus:ring-neutral-950 focus:border-transparent outline-none transition-all font-medium text-neutral-800 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <option value="">{regioneSelect ? 'Tutte' : 'Seleziona'}</option>
                  {regioneSelect && REGIONS_DATA[regioneSelect]?.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Fuel & Stock Source */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-neutral-400 font-black uppercase tracking-widest mb-1.5 block">Alimentazione</label>
                <select
                  value={fuelSelect}
                  onChange={(e) => setFuelSelect(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-2 py-2.5 text-xs focus:ring-2 focus:ring-neutral-950 focus:border-transparent outline-none transition-all font-medium text-neutral-800 cursor-pointer"
                >
                  <option value="">Tutte</option>
                  {uniqueFuelsInStock.filter(Boolean).map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] text-neutral-400 font-black uppercase tracking-widest mb-1.5 block">Provenienza</label>
                <select
                  value={sourceSelect}
                  onChange={(e) => setSourceSelect(e.target.value as any)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-2 py-2.5 text-xs focus:ring-2 focus:ring-neutral-950 focus:border-transparent outline-none transition-all font-medium text-neutral-800 cursor-pointer"
                >
                  <option value="all">Tutti i canali</option>
                  <option value="dealer">Solo Concessionari</option>
                  <option value="stock_italia">Stock Italia Premium</option>
                  <option value="noleggio">Noleggio Lungo Termine</option>
                </select>
              </div>
            </div>

            {/* Price Budget Ranges (Min & Max) */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-neutral-400 font-black uppercase tracking-widest mb-1.5 block">Budget Min (€)</label>
                <input
                  type="number"
                  placeholder="Min"
                  value={minPriceInput}
                  onChange={(e) => setMinPriceInput(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2.5 text-xs focus:ring-2 focus:ring-neutral-950 focus:border-transparent outline-none transition-all font-medium text-neutral-800"
                />
              </div>

              <div>
                <label className="text-[10px] text-neutral-400 font-black uppercase tracking-widest mb-1.5 block">Budget Max (€)</label>
                <input
                  type="number"
                  placeholder="Max"
                  value={maxPriceInput}
                  onChange={(e) => setMaxPriceInput(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2.5 text-xs focus:ring-2 focus:ring-neutral-950 focus:border-transparent outline-none transition-all font-medium text-neutral-800"
                />
              </div>
            </div>

            {/* KM Slider Filter */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-baseline">
                <span className="text-[10px] text-neutral-400 font-black uppercase tracking-widest block">Chilometri Max</span>
                <span className="text-xs font-black text-neutral-800 font-mono">
                  {maxKmSelect >= 250000 ? 'Qualsiasi' : `${maxKmSelect.toLocaleString('it-IT')} km`}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="250000"
                step="10000"
                value={maxKmSelect}
                onChange={(e) => setMaxKmSelect(Number(e.target.value))}
                className="w-full h-1 bg-neutral-200 rounded-lg appearance-none cursor-pointer accent-neutral-900 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-neutral-950 hover:bg-neutral-800 text-white font-black text-xs uppercase tracking-wider py-3.5 rounded-xl transition-all transform active:scale-[0.98] shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <Search size={14} />
              Applica Filtri
            </button>
          </form>

          {/* Guido AI Copilot Portal Card */}
          <div className="bg-white rounded-3xl border border-neutral-200 shadow-md overflow-hidden relative">
            <div className="bg-neutral-950 p-4 border-b border-neutral-900 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="bg-cyan-500/10 p-1.5 rounded-lg border border-cyan-500/20">
                  <Sparkles size={16} className="text-cyan-400" />
                </div>
                <div>
                  <h3 className="text-xs font-black text-white uppercase tracking-wider">GUIDO AI Copilot</h3>
                  <p className="text-[10px] text-neutral-400">Dimmi cosa cerchi (es. "Ford Puma a GPL")</p>
                </div>
              </div>
              <span className="text-[10px] bg-cyan-500/15 text-cyan-400 font-extrabold px-2 py-0.5 rounded-full border border-cyan-400/20 uppercase tracking-wider animate-pulse">
                Vocale/Testo
              </span>
            </div>
            
            {/* Embed the beautiful Vocal Assistant */}
            <div className="bg-neutral-50 overflow-hidden rounded-b-3xl">
              <VocalAssistant
                onApplyFilters={onApplyFilters}
                showToast={showToast}
                activeFilters={activeFilters}
                inline={true}
              />
            </div>
          </div>

        </section>

        {/* RIGHT COLUMN: Tab Views Workspace */}
        <section className="lg:col-span-8 xl:col-span-8">
          
          {desktopTab === 'catalogo' && (
            <div className="space-y-6">
              
              {/* Catalogue Header / Filter Status */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 rounded-3xl border border-neutral-200 shadow-sm">
                <div>
                  <h2 className="text-xl font-black italic tracking-tight uppercase text-neutral-900 flex items-center gap-2">
                    <Layers size={18} className="text-cyan-500" />
                    {activeCategory === 'noleggio' ? 'Noleggio Lungo Termine (NLT)' : 'Auto in Vendita'}
                  </h2>
                  <p className="text-xs text-neutral-500 mt-1">
                    Trovate <strong className="text-neutral-900">{displayedListings.length}</strong> vetture disponibili in inventario reale
                  </p>
                </div>
                
                {/* Sale / Rental Category Toggle */}
                <div className="flex items-center bg-neutral-100 p-1 rounded-xl border border-neutral-200 shrink-0">
                  <button
                    onClick={() => onCategoryChange('vendita')}
                    className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${
                      activeCategory === 'vendita'
                        ? 'bg-white text-neutral-950 shadow-sm'
                        : 'text-neutral-500 hover:text-neutral-800'
                    }`}
                  >
                    Acquisto
                  </button>
                  <button
                    onClick={() => onCategoryChange('noleggio')}
                    className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${
                      activeCategory === 'noleggio'
                        ? 'bg-white text-neutral-950 shadow-sm'
                        : 'text-neutral-500 hover:text-neutral-800'
                    }`}
                  >
                    Noleggio
                  </button>
                </div>
              </div>

              {/* Occasioni Motixdrive Carousel Section */}
              {activeCategory !== 'noleggio' && stockItaliaCars.length > 0 && (
                <div className="bg-neutral-100/70 p-6 rounded-3xl border border-neutral-200/80 shadow-xs text-left relative overflow-hidden">
                  
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5 relative z-10">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="bg-cyan-600 text-white text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-md">Stock Italia</span>
                        <span className="text-cyan-600 text-xs font-bold font-mono animate-pulse">● Consegna Rapida</span>
                      </div>
                      <h3 className="text-lg lg:text-xl font-black italic tracking-tight uppercase text-neutral-900 mt-1.5">
                        Occasioni Motixdrive: Auto pronte in 15 giorni, vicino a casa tua
                      </h3>
                      <p className="text-[11px] text-neutral-500 mt-0.5">
                        Le migliori occasioni selezionate direttamente dallo Stock Italia con logistica prioritaria a casa tua.
                      </p>
                    </div>
                    
                    {/* Navigation and "Vedi Tutte" Buttons */}
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const updated = {
                            ...activeFilters,
                            source: 'stock_italia' as const
                          };
                          onApplyFilters(updated);
                        }}
                        className="bg-neutral-900 hover:bg-neutral-800 text-white font-black text-[10px] uppercase tracking-wider py-2.5 px-4 rounded-xl transition shadow-sm active:scale-95 cursor-pointer"
                      >
                        Vedi Tutte le Occasioni
                      </button>

                      <div className="flex items-center gap-1">
                        <button 
                          type="button"
                          onClick={() => handleScrollCarousel('left')}
                          className="p-2 rounded-xl bg-white hover:bg-neutral-50 border border-neutral-200 text-neutral-700 shadow-3xs transition active:scale-95 cursor-pointer"
                          title="Scorri a sinistra"
                        >
                          <ChevronLeft size={16} />
                        </button>
                        <button 
                          type="button"
                          onClick={() => handleScrollCarousel('right')}
                          className="p-2 rounded-xl bg-white hover:bg-neutral-50 border border-neutral-200 text-neutral-700 shadow-3xs transition active:scale-95 cursor-pointer"
                          title="Scorri a destra"
                        >
                          <ChevronRight size={16} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Carousel Container */}
                  <div 
                    ref={carouselRef}
                    className="flex gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory scrollbar-none py-1 relative z-10"
                    style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                  >
                    {stockItaliaCars.map((car) => {
                      const isFavorited = favoritedIds.includes(car.id);
                      return (
                        <div
                          key={`carousel-${car.id}`}
                          onClick={() => {
                            setSelectedCar(car);
                            setIsDetailOpen(true);
                          }}
                          className="w-[280px] shrink-0 bg-white border border-neutral-200 rounded-2xl overflow-hidden hover:border-cyan-500/50 hover:shadow-md transition-all duration-300 cursor-pointer group snap-start"
                        >
                          <div className="relative aspect-video bg-neutral-100 overflow-hidden">
                            <img 
                              src={car.immagini[0]} 
                              alt={`${car.marca} ${car.modello}`}
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                              referrerPolicy="no-referrer"
                            />
                            <span className="absolute bottom-2 left-2 bg-neutral-900/90 backdrop-blur-md text-cyan-400 text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded border border-neutral-800 shadow-md">
                              Pronta in 15 gg
                            </span>
                            
                            {/* Favorite Button Overlay */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleFavorite(car.id);
                              }}
                              className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/80 hover:bg-white text-neutral-800 shadow-xs transition-all transform hover:scale-110 active:scale-95"
                            >
                              <Heart 
                                size={12} 
                                className={`transition-colors ${isFavorited ? 'text-red-500 fill-red-500' : 'text-neutral-500 hover:text-neutral-800'}`} 
                              />
                            </button>
                          </div>
                          
                          <div className="p-3.5 space-y-2">
                            <div className="text-left">
                              <span className="text-neutral-400 text-[9px] font-black uppercase tracking-wider font-mono">{car.marca}</span>
                              <h4 className="text-neutral-900 font-bold text-sm truncate group-hover:text-cyan-600 transition-colors leading-tight">{car.modello}</h4>
                            </div>
                            
                            <div className="flex items-center justify-between border-t border-neutral-100 pt-2 text-[11px] text-neutral-500 font-medium">
                              <span>Anno {car.anno} • {car.km.toLocaleString('it-IT')} km</span>
                              <span className="text-cyan-600 font-bold italic">€ {car.prezzo.toLocaleString('it-IT')}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Listings grid loader or empty list */}
              {loading ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white border border-neutral-200 rounded-3xl shadow-sm">
                  <div className="w-10 h-10 border-4 border-neutral-200 border-t-neutral-950 rounded-full animate-spin mb-4" />
                  <p className="text-xs font-black text-neutral-400 uppercase tracking-wider animate-pulse">Aggiornamento Catalogo...</p>
                </div>
              ) : displayedListings.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 bg-white border border-neutral-200 rounded-3xl shadow-sm px-6 text-center">
                  <HeartOff size={44} className="text-neutral-300 mb-4" />
                  <h3 className="text-sm font-black text-neutral-800 uppercase tracking-wider">Nessuna auto trovata</h3>
                  <p className="text-xs text-neutral-500 mt-1 max-w-md leading-relaxed">
                    Nessun veicolo corrisponde interamente ai filtri scelti. Chiedi a Guido AI di azzerare o suggerirti un'alternativa!
                  </p>
                  <button
                    onClick={handleResetSidebarFilters}
                    className="mt-5 bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs uppercase px-5 py-2.5 rounded-xl transition-all"
                  >
                    Azzera filtri di ricerca
                  </button>
                </div>
              ) : (
                /* The Marketplace Classic Grid */
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {displayedListings.map((car) => {
                    const isFavorited = favoritedIds.includes(car.id);
                    const isDealerFollowed = followedDealerIds.includes(car.dealer.id);
                    
                    return (
                      <div 
                        key={car.id}
                        onClick={() => {
                          setSelectedCar(car);
                          setIsDetailOpen(true);
                        }}
                        className="bg-white rounded-2xl border border-neutral-200/95 overflow-hidden shadow-sm hover:shadow-xl hover:border-cyan-500/50 hover:scale-[1.01] transition-all duration-300 flex flex-col group relative cursor-pointer"
                      >
                        
                        {/* 16:9 Image container with badges */}
                        <div className="relative aspect-video bg-black overflow-hidden shrink-0">
                          <img
                            src={car.immagini[0]}
                            alt={`${car.marca} ${car.modello}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-all duration-500"
                          />
                          
                          {/* Channel Badge */}
                          <span className={`absolute top-3 left-3 text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md shadow-md text-white ${
                            car.source === 'noleggio' ? 'bg-indigo-600' : 'bg-cyan-600'
                          }`}>
                            {car.source === 'noleggio' ? 'Noleggio NLT' : 'In Vendita'}
                          </span>

                          {/* Heart Favorite button overlay */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleFavorite(car.id);
                            }}
                            className="absolute top-3 right-3 p-2 rounded-xl bg-white/90 hover:bg-white text-neutral-900 shadow-md backdrop-blur-sm transition-all transform hover:scale-110 active:scale-95 z-10"
                          >
                            <Heart 
                              size={16} 
                              className={`transition-colors ${isFavorited ? 'text-red-500 fill-red-500' : 'text-neutral-700'}`} 
                            />
                          </button>

                          {/* Year / Info Badge in lower corner */}
                          <span className="absolute bottom-3 left-3 bg-neutral-950/75 backdrop-blur-md text-white text-[10px] font-mono font-bold px-2.5 py-1 rounded-md border border-white/5 shadow-md">
                            Anno {car.anno}
                          </span>
                        </div>

                        {/* Card Details Body */}
                        <div className="p-5 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h4 className="text-neutral-400 text-[10px] font-black uppercase tracking-widest">{car.marca}</h4>
                                <h3 className="text-neutral-950 font-bold text-lg lg:text-xl leading-tight mt-0.5 group-hover:text-cyan-600 transition-colors">
                                  {car.modello}
                                </h3>
                              </div>
                              <div className="text-right">
                                <span className="text-neutral-400 text-[9px] font-black uppercase tracking-wider block font-mono">Prezzo</span>
                                <span className="text-neutral-950 font-black text-lg lg:text-xl italic">
                                  €{car.prezzo.toLocaleString('it-IT')}
                                </span>
                              </div>
                            </div>

                            {/* Info list (Anno | Km | Alimentazione | Cambio) */}
                            <div className="border-t border-b border-neutral-100 py-4 my-4">
                              <div className="text-[14px] font-semibold text-neutral-600 tracking-tight text-center leading-relaxed">
                                {car.anno} <span className="text-neutral-300 px-1.5">|</span> {car.km.toLocaleString('it-IT')} km <span className="text-neutral-300 px-1.5">|</span> <span className="capitalize">
                                  {(() => {
                                    const f = car.carburante || '';
                                    const fLower = f.toLowerCase();
                                    if (
                                      fLower.includes('ibrid') ||
                                      fLower.includes('hybrid') ||
                                      (fLower.includes('elettr') && (fLower.includes('benz') || fLower.includes('diesel') || fLower.includes('gasol')))
                                    ) {
                                      return 'Hybrid';
                                    }
                                    return f;
                                  })()}
                                </span> <span className="text-neutral-300 px-1.5">|</span> {car.cambio || 'Manuale'}
                              </div>
                            </div>
                          </div>

                          {/* Dealer info */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 bg-neutral-50 px-3 py-2 rounded-xl border border-neutral-150">
                              <div className="flex items-center gap-2 truncate">
                                <div className="w-7 h-7 rounded-full overflow-hidden bg-neutral-100 text-neutral-800 font-bold text-[10px] flex items-center justify-center shrink-0 uppercase border border-neutral-200 relative">
                                  {car.dealer?.logo ? (
                                    <img 
                                      src={car.dealer.logo} 
                                      alt="" 
                                      className="absolute inset-0 w-full h-full object-cover z-10 bg-white" 
                                      referrerPolicy="no-referrer"
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                      }}
                                    />
                                  ) : null}
                                  <span className="relative z-0">{car.dealer?.nome ? car.dealer.nome.slice(0, 2) : 'DL'}</span>
                                </div>
                                <div className="truncate text-left">
                                  <span className="text-[11px] font-bold text-neutral-800 block truncate leading-tight">
                                    {car.dealer?.nome || 'Concessionaria'}
                                  </span>
                                  <span className="text-[9px] text-neutral-400 block leading-none font-mono">Dealer Partner</span>
                                </div>
                              </div>
                              {isDealerFollowed ? (
                                <span className="text-[9px] bg-green-50 text-green-700 font-extrabold px-1.5 py-0.5 rounded border border-green-200 tracking-wider shrink-0">
                                  Seguito
                                </span>
                              ) : (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onToggleFollowDealer(car.dealer.id);
                                  }}
                                  className="text-[9px] text-cyan-600 hover:text-cyan-700 font-extrabold tracking-wider shrink-0"
                                >
                                  + Segui
                                </button>
                              )}
                            </div>
                          </div>

                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {desktopTab === 'garage' && (
            <div className="bg-white p-6 rounded-3xl border border-neutral-200 shadow-md">
              <div className="border-b border-neutral-100 pb-4 mb-6">
                <h2 className="text-xl font-black italic uppercase tracking-tight text-neutral-900 flex items-center gap-2.5">
                  <Heart className="text-red-500 fill-red-500 animate-pulse" size={22} />
                  Il Mio Garage e Comparatore
                </h2>
                <p className="text-xs text-neutral-500 mt-1">
                  In questa sezione puoi confrontare i tuoi veicoli salvati e inviare richieste simultanee
                </p>
              </div>

              {favoritedIds.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <HeartOff size={44} className="text-neutral-300 mb-3" />
                  <h3 className="text-sm font-black text-neutral-800 uppercase tracking-wider">Il Garage è vuoto</h3>
                  <p className="text-xs text-neutral-500 mt-1 max-w-sm leading-relaxed">
                    Salva le vetture cliccando sull'icona del cuore nel catalogo o chiedendo a Guido AI per inserirle nel tuo comparatore.
                  </p>
                  <button
                    onClick={() => setDesktopTab('catalogo')}
                    className="mt-4 bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs uppercase px-5 py-2.5 rounded-xl transition-all"
                  >
                    Torna al Catalogo
                  </button>
                </div>
              ) : (
                /* Comparison matrix / list */
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {listings.filter(car => favoritedIds.includes(car.id)).map(car => (
                      <div key={car.id} className="border border-neutral-200 rounded-2xl overflow-hidden shadow-sm bg-neutral-50 hover:border-neutral-300 transition-all flex flex-col">
                        <div className="aspect-video relative bg-black shrink-0">
                          <img src={car.immagini[0]} alt={car.modello} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          <button 
                            onClick={() => onToggleFavorite(car.id)}
                            className="absolute top-2.5 right-2.5 bg-white/95 p-1.5 rounded-xl border border-neutral-200 shadow hover:text-red-500 transition-all"
                            title="Rimuovi"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <div className="p-4 flex-1 flex flex-col justify-between">
                          <div>
                            <h4 className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">{car.marca}</h4>
                            <h3 className="text-sm font-black text-neutral-900 uppercase tracking-tight">{car.modello}</h3>
                            <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs border-t border-neutral-100 pt-2.5">
                              <div><span className="text-neutral-400">Prezzo:</span> <strong className="text-neutral-900">€{car.prezzo.toLocaleString('it-IT')}</strong></div>
                              <div><span className="text-neutral-400">Km:</span> <strong className="text-neutral-900">{car.km.toLocaleString('it-IT')}</strong></div>
                              <div><span className="text-neutral-400">Anno:</span> <strong className="text-neutral-900">{car.anno}</strong></div>
                              <div><span className="text-neutral-400">Alimentazione:</span> <strong className="text-neutral-900 capitalize">{car.carburante}</strong></div>
                            </div>
                          </div>
                          
                          <button
                            onClick={() => {
                              setSelectedCar(car);
                              setIsDetailOpen(true);
                            }}
                            className="mt-4 w-full bg-neutral-900 hover:bg-neutral-800 text-white font-bold text-xs uppercase py-2.5 rounded-xl transition-all"
                          >
                            Vedi Scheda
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 bg-blue-50/50 border border-blue-200 rounded-2xl flex items-start gap-3">
                    <Info size={16} className="text-blue-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-black text-blue-900 uppercase tracking-wider">Confronto Comparatore Attivo</h4>
                      <p className="text-xs text-blue-800 mt-1 leading-relaxed">
                        I tuoi veicoli preferiti sono salvati in cache offline. Puoi visualizzare le schede tecniche dettagliate, confrontare rate, calcolare polizze assicurative NLT e inviare messaggi istantanei direttamente ai rispettivi dealer concessionari.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {desktopTab === 'profilo' && (
            <div className="bg-white p-6 rounded-3xl border border-neutral-200 shadow-md">
              <ProfileScreen
                currentUser={currentUser}
                onLoginSuccess={onLoginSuccess}
                onLogout={onLogout}
                onUpdateUser={onUpdateUser}
                showToast={showToast}
                listings={listings}
                favoritedIds={favoritedIds}
                onToggleFavorite={onToggleFavorite}
                onNavigateToFeedWithCar={(id) => {
                  const car = listings.find(c => c.id === id);
                  if (car) {
                    setSelectedCar(car);
                    setIsDetailOpen(true);
                  }
                }}
              />
            </div>
          )}

        </section>

      </main>

      {/* Detail view technical sheet drawer/modal */}
      {selectedCar && (
        <ListingDetailDrawer
          isOpen={isDetailOpen}
          onClose={() => {
            setIsDetailOpen(false);
            setSelectedCar(null);
          }}
          listing={selectedCar}
          onToggleFavorite={onToggleFavorite}
          isFavorited={favoritedIds.includes(selectedCar.id)}
          showToast={showToast}
          onFilterByDealer={onFilterByDealer}
          isDesktop={true}
        />
      )}

      {/* Aesthetic Footer */}
      <footer className="bg-neutral-950 border-t border-neutral-900 py-8 mt-12 text-white shrink-0">
        <div className="w-full px-[5%] flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black tracking-tight uppercase text-neutral-300">
              MOTIXDRIVE LIVE
            </span>
            <span className="text-[10px] text-neutral-500 font-mono">v1.2.0-desktop</span>
          </div>
          <p className="text-[10px] text-neutral-500">
            © {new Date().getFullYear()} Motixdrive Live. Tutti i diritti riservati. Piattaforma riservata a concessionari partner.
          </p>
        </div>
      </footer>

    </div>
  );
};
