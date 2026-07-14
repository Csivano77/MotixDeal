import React, { useState, useEffect } from 'react';
import { Search, SlidersHorizontal, MapPin, Gauge, Fuel as FuelIcon, Euro, RefreshCw, Check, ChevronDown, Sparkles } from 'lucide-react';
import { CarFilters, CarListing } from '../types';

interface FilterScreenProps {
  currentFilters: CarFilters;
  onApplyFilters: (filters: CarFilters) => void;
  onResetFilters: () => void;
  brandList: string[]; // List of brands present in stock
  fuelList: string[];  // List of fuels present in stock
  listings: CarListing[]; // Pass listings to compute models dynamically
}

const REGIONS_DATA: Record<string, string[]> = {
  'Lazio': ['Roma'],
  'Lombardia': ['Milano'],
  'Campania': ['Napoli'],
  'Abruzzo': ['Pescara'],
};

export const FilterScreen: React.FC<FilterScreenProps> = ({
  currentFilters,
  onApplyFilters,
  onResetFilters,
  brandList = [],
  fuelList = [],
  listings = [],
}) => {
  const [localFilters, setLocalFilters] = useState<CarFilters>({ 
    ...currentFilters,
    max_km: currentFilters.max_km ?? 250000,
    regione: currentFilters.regione ?? '',
    provincia: currentFilters.provincia ?? '',
  });

  const [brandSearch, setBrandSearch] = useState(localFilters.marca);
  const [showBrandDropdown, setShowBrandDropdown] = useState(false);

  // Sync state if currentFilters changes from reset
  const currentFiltersKey = JSON.stringify(currentFilters);
  useEffect(() => {
    setLocalFilters({
      ...currentFilters,
      max_km: currentFilters.max_km ?? 250000,
      regione: currentFilters.regione ?? '',
      provincia: currentFilters.provincia ?? '',
    });
    setBrandSearch(currentFilters.marca);
  }, [currentFiltersKey]);

  // Compute available models based on selected brand
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  useEffect(() => {
    if (localFilters.marca) {
      const filteredListings = listings.filter(
        (car) => car.marca.toLowerCase() === localFilters.marca.toLowerCase()
      );
      const models = Array.from(new Set(filteredListings.map((car) => car.modello))).sort();
      setAvailableModels(models);
    } else {
      setAvailableModels([]);
    }
  }, [localFilters.marca, listings]);

  // Compute unique brands present in stock
  const uniqueBrandsInStock = Array.from(new Set(listings.map((c) => c.marca))).sort();

  const handleApply = () => {
    onApplyFilters({ ...localFilters });
  };

  const handleBrandSelect = (brand: string) => {
    setLocalFilters((prev) => ({
      ...prev,
      marca: brand,
      modello: '', // reset model on brand change
    }));
    setBrandSearch(brand);
    setShowBrandDropdown(false);
  };

  const handleReset = () => {
    const resetValues: CarFilters = {
      marca: '',
      modello: '',
      fuel: '',
      min_price: '',
      max_price: '',
      search: '',
      source: 'all',
      max_km: 250000,
      regione: '',
      provincia: '',
    };
    setLocalFilters(resetValues);
    setBrandSearch('');
    setShowBrandDropdown(false);
    onResetFilters();
  };

  // Regions & Provinces cascading logic
  const handleRegionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const r = e.target.value;
    setLocalFilters((prev) => ({
      ...prev,
      regione: r,
      provincia: '', // reset province when region changes
    }));
  };

  const handleProvinceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const p = e.target.value;
    setLocalFilters((prev) => ({
      ...prev,
      provincia: p,
    }));
  };

  // Filter brands based on search text
  const filteredBrands = uniqueBrandsInStock.filter((b) =>
    b.toLowerCase().includes(brandSearch.toLowerCase())
  );

  return (
    <div className="w-full h-full bg-white text-neutral-900 flex flex-col overflow-hidden">
      
      {/* Light Theme Header */}
      <div className="px-5 pt-12 pb-4 border-b border-neutral-100 bg-white/95 backdrop-blur-md">
        <h2 className="text-xl font-black uppercase italic tracking-tighter text-neutral-950 flex items-center gap-1.5">
          <SlidersHorizontal size={18} className="text-neutral-900" />
          Catalogo Ricerca
        </h2>
        <p className="text-neutral-400 text-[10px] uppercase tracking-widest font-bold mt-0.5">Filtra la rete Motixdrive</p>
      </div>

      {/* Scrollable Filters */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5 scrollbar-thin scrollbar-thumb-neutral-100">
        
        {/* Tipologia Offerta Tabs */}
        <div className="space-y-1.5">
          <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
            Tipologia Offerta
          </label>
          <div className="bg-neutral-100 p-1 rounded-xl grid grid-cols-2 gap-1 text-center">
            <button
              type="button"
              onClick={() => {
                setLocalFilters(p => ({ ...p, source: p.source === 'noleggio' ? 'all' : p.source }));
              }}
              className={`py-2 rounded-lg text-xs font-bold tracking-tight transition-all cursor-pointer ${
                localFilters.source !== 'noleggio'
                  ? 'bg-white text-neutral-900 shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-800'
              }`}
            >
              Acquisto / Usato
            </button>
            <button
              type="button"
              onClick={() => {
                setLocalFilters(p => ({ ...p, source: 'noleggio' }));
              }}
              className={`py-2 rounded-lg text-xs font-bold tracking-tight transition-all cursor-pointer ${
                localFilters.source === 'noleggio'
                  ? 'bg-neutral-950 text-white shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-800'
              }`}
            >
              Noleggio Lungo Termine (NLT)
            </button>
          </div>
        </div>

        {/* Universal Keyword Search */}
        <div className="space-y-1.5">
          <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
            Cerca parola chiave
          </label>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" size={15} />
            <input
              type="text"
              value={localFilters.search}
              onChange={(e) => setLocalFilters((p) => ({ ...p, search: e.target.value }))}
              placeholder="Cerca BMW, trazione integrale, ecc..."
              className="w-full bg-neutral-50 text-neutral-900 text-xs pl-11 pr-4 py-3.5 rounded-xl border border-neutral-200 focus:outline-none focus:border-neutral-400 focus:bg-white placeholder-neutral-400 transition"
              id="search-input-field"
            />
          </div>
        </div>

        {/* Brand Combobox & Model Select */}
        <div className="grid grid-cols-2 gap-4 relative">
          
          {/* Brand Combobox (Text Input with dropdown listing stock items) */}
          <div className="space-y-1.5 relative">
            <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
              Marca
            </label>
            <div className="relative">
              <input
                type="text"
                value={brandSearch}
                onChange={(e) => {
                  setBrandSearch(e.target.value);
                  setLocalFilters((prev) => ({ ...prev, marca: e.target.value, modello: '' }));
                  setShowBrandDropdown(true);
                }}
                onFocus={() => setShowBrandDropdown(true)}
                placeholder="Digita o seleziona"
                className="w-full bg-neutral-50 text-neutral-900 text-xs px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:border-neutral-400 focus:bg-white"
                id="manual-brand-field"
              />
              <button
                type="button"
                onClick={() => setShowBrandDropdown(!showBrandDropdown)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400"
              >
                <ChevronDown size={14} />
              </button>
            </div>

            {/* Dropdown menu */}
            {showBrandDropdown && filteredBrands.length > 0 && (
              <div className="absolute left-0 right-0 mt-1 max-h-40 overflow-y-auto bg-white border border-neutral-200 rounded-xl shadow-xl z-50 text-left">
                {filteredBrands.map((brand) => (
                  <button
                    key={brand}
                    type="button"
                    onClick={() => handleBrandSelect(brand)}
                    className="w-full px-4 py-2.5 text-xs text-left hover:bg-neutral-50 border-b border-neutral-100 last:border-0 font-medium text-neutral-800 flex justify-between items-center"
                  >
                    <span>{brand}</span>
                    {localFilters.marca.toLowerCase() === brand.toLowerCase() && <Check size={11} className="text-neutral-900" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Model Dropdown (Select linked as child to Brand combobox) */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono">
              Modello
            </label>
            <select
              value={localFilters.modello}
              disabled={!localFilters.marca}
              onChange={(e) => setLocalFilters((p) => ({ ...p, modello: e.target.value }))}
              className="w-full bg-neutral-50 text-neutral-900 text-xs px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:border-neutral-400 focus:bg-white appearance-none cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              id="manual-model-field"
            >
              <option value="">{localFilters.marca ? 'Tutti i modelli' : 'Seleziona marca'}</option>
              {availableModels.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

        </div>

        {/* Geolocation Filter: Region & Province Cascading selects */}
        <div className="grid grid-cols-2 gap-4">
          
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono flex items-center gap-1">
              <MapPin size={11} className="text-neutral-500" /> Regione Sede
            </label>
            <select
              value={localFilters.regione}
              onChange={handleRegionChange}
              className="w-full bg-neutral-50 text-neutral-900 text-xs px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:border-neutral-400 appearance-none cursor-pointer"
              id="region-select-field"
            >
              <option value="">Tutte le regioni</option>
              {Object.keys(REGIONS_DATA).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono flex items-center gap-1">
              <MapPin size={11} className="text-neutral-500" /> Provincia
            </label>
            <select
              value={localFilters.provincia}
              disabled={!localFilters.regione}
              onChange={handleProvinceChange}
              className="w-full bg-neutral-50 text-neutral-900 text-xs px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:border-neutral-400 appearance-none cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              id="province-select-field"
            >
              <option value="">
                {localFilters.regione ? 'Tutte le province' : 'Seleziona regione'}
              </option>
              {localFilters.regione &&
                REGIONS_DATA[localFilters.regione]?.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
            </select>
          </div>

        </div>

        {/* Fuel Type & Source Filter */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono flex items-center gap-1">
              <FuelIcon size={12} className="text-neutral-500" /> Alimentazione
            </label>
            <select
              value={localFilters.fuel}
              onChange={(e) => setLocalFilters((p) => ({ ...p, fuel: e.target.value }))}
              className="w-full bg-neutral-50 text-neutral-900 text-xs px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:border-neutral-400 appearance-none cursor-pointer"
              id="fuel-select-field"
            >
              <option value="">Tutte</option>
              {fuelList.filter(Boolean).sort().map((fuel) => (
                <option key={fuel} value={fuel}>
                  {fuel}
                </option>
              ))}
              <option value="Benzina">Benzina</option>
              <option value="Diesel">Diesel</option>
              <option value="Elettrica">Elettrica</option>
              <option value="Ibrida">Ibrida</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono flex items-center gap-1">
              <SlidersHorizontal size={12} className="text-neutral-500" /> Stock Provenienza
            </label>
            <select
              value={localFilters.source}
              onChange={(e) => setLocalFilters((p) => ({ ...p, source: e.target.value as any }))}
              className="w-full bg-neutral-50 text-neutral-900 text-xs px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:border-neutral-400 appearance-none cursor-pointer"
              id="source-select-field"
            >
              <option value="all">Tutti i canali</option>
              <option value="dealer">Solo Concessionari (B2B)</option>
              <option value="stock_italia">Stock Italia Premium</option>
              <option value="noleggio">Noleggio Lungo Termine (NLT)</option>
            </select>
          </div>
        </div>

        {/* Price Ranges Budget */}
        <div className="space-y-2">
          <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-mono flex items-center gap-1">
            <Euro size={12} className="text-neutral-500" /> {localFilters.source === 'noleggio' ? 'Canone Mensile Massimo (€/mese)' : 'Budget Massimo (€)'}
          </label>
          <div className="grid grid-cols-2 gap-4">
            <div className="relative">
              <input
                type="number"
                value={localFilters.min_price}
                onChange={(e) => setLocalFilters((p) => ({ ...p, min_price: e.target.value }))}
                placeholder={localFilters.source === 'noleggio' ? 'Min mensile (€)' : 'Prezzo Minimo (€)'}
                className="w-full bg-neutral-50 text-neutral-900 text-xs px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:border-neutral-400"
                id="min-price-input"
              />
            </div>
            <div className="relative">
              <input
                type="number"
                value={localFilters.max_price}
                onChange={(e) => setLocalFilters((p) => ({ ...p, max_price: e.target.value }))}
                placeholder={localFilters.source === 'noleggio' ? 'Max canone (€/mese)' : 'Prezzo Massimo (€)'}
                className="w-full bg-neutral-50 text-neutral-900 text-xs px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:border-neutral-400"
                id="max-price-input"
              />
            </div>
          </div>
        </div>

        {/* Max KM Odometer Slider (Ranging 0 to 250,000 km) */}
        <div className="space-y-2.5 pt-2">
          <div className="flex justify-between items-center text-xs font-mono">
            <span className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
              Chilometraggio Massimo
            </span>
            <span className="text-neutral-950 font-black">
              {localFilters.max_km === 250000 ? 'Illimitati' : `< ${localFilters.max_km?.toLocaleString('it-IT')} km`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={250000}
            step={5000}
            value={localFilters.max_km ?? 250000}
            onChange={(e) => setLocalFilters((p) => ({ ...p, max_km: Number(e.target.value) }))}
            className="w-full accent-neutral-900 h-1.5 bg-neutral-100 rounded-lg cursor-pointer"
            id="km-range-slider"
          />
          <div className="flex justify-between text-[9px] text-neutral-400 font-mono">
            <span>0 km</span>
            <span>125.000 km</span>
            <span>250.000 km</span>
          </div>
        </div>

      </div>

      {/* Filter Actions Footer */}
      <div className="p-5 border-t border-neutral-100 bg-white flex gap-3">
        <button
          onClick={handleReset}
          className="flex-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-black text-[10px] py-4 rounded-xl transition duration-200 border border-neutral-200 flex items-center justify-center gap-1.5 uppercase tracking-widest"
          id="reset-filters-btn"
        >
          <RefreshCw size={12} />
          Azzera
        </button>
        <button
          onClick={handleApply}
          className="flex-2 bg-neutral-900 hover:bg-neutral-800 text-white font-black text-[10px] py-4 rounded-xl transition duration-200 flex items-center justify-center gap-1.5 shadow-md uppercase tracking-widest"
          id="apply-filters-btn"
        >
          Applica Filtri
        </button>
      </div>

    </div>
  );
};
