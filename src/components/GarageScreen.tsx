import React, { useState } from 'react';
import { Heart, Scale, Trash2, ShieldCheck, X, Zap, Trophy, ArrowRight } from 'lucide-react';
import { CarListing } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { ListingDetailDrawer } from './ListingDetailDrawer';

interface GarageScreenProps {
  listings: CarListing[];
  favoritedIds: string[];
  onToggleFavorite: (id: string) => void;
  showToast: (msg: string) => void;
  onNavigateToFeedWithCar: (carId: string) => void;
}

export const GarageScreen: React.FC<GarageScreenProps> = ({
  listings,
  favoritedIds,
  onToggleFavorite,
  showToast,
  onNavigateToFeedWithCar,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [activeDetailCar, setActiveDetailCar] = useState<CarListing | null>(null);

  // Filter listings that are actually favorited
  const favoriteCars = listings.filter((car) => favoritedIds.includes(car.id));

  const handleSelectToCompare = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((i) => i !== id);
      }
      if (prev.length >= 3) {
        showToast('Puoi confrontare al massimo 3 auto contemporaneamente!');
        return prev;
      }
      return [...prev, id];
    });
  };

  const comparedCars = favoriteCars.filter((car) => selectedIds.includes(car.id));

  // Determine "winner" of specific metrics for luxury highlight (best price, lowest km)
  const getLowestPriceCarId = () => {
    if (comparedCars.length < 2) return null;
    return comparedCars.reduce((min, car) => (car.prezzo < min.prezzo ? car : min), comparedCars[0]).id;
  };

  const getLowestKmCarId = () => {
    if (comparedCars.length < 2) return null;
    return comparedCars.reduce((min, car) => (car.km < min.km ? car : min), comparedCars[0]).id;
  };

  const lowestPriceId = getLowestPriceCarId();
  const lowestKmId = getLowestKmCarId();

  return (
    <div className="w-full h-full bg-white text-neutral-900 flex flex-col overflow-hidden relative">
      
      {/* Light Theme Header */}
      <div className="px-5 pt-12 pb-4 border-b border-neutral-100 bg-white/95 backdrop-blur-md flex justify-between items-end">
        <div>
          <h2 className="text-xl font-black uppercase italic tracking-tighter text-neutral-950 flex items-center gap-2 leading-none">
            Garage 
            <span className="text-[10px] bg-neutral-900 text-white font-black px-2 py-0.5 rounded-full font-mono">
              {favoriteCars.length}
            </span>
          </h2>
          <p className="text-neutral-400 text-[10px] uppercase tracking-widest font-bold mt-0.5">La tua flotta privata e comparatore</p>
        </div>
        {favoriteCars.length > 1 && (
          <button
            onClick={() => {
              if (selectedIds.length < 2) {
                showToast('Seleziona almeno 2 auto da confrontare!');
                return;
              }
              setShowCompareModal(true);
            }}
            className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition flex items-center gap-1.5 border ${
              selectedIds.length >= 2
                ? 'bg-neutral-900 text-white border-neutral-900 animate-pulse'
                : 'bg-neutral-50 text-neutral-400 border-neutral-200'
            }`}
            id="garage-compare-trigger-btn"
          >
            <Scale size={11} />
            Confronta ({selectedIds.length})
          </button>
        )}
      </div>

      {/* Main Grid View */}
      <div className="flex-1 overflow-y-auto p-5 pb-28 scrollbar-none">
        {favoriteCars.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-20 px-4">
            <div className="w-16 h-16 rounded-full bg-neutral-50 border border-neutral-200 flex items-center justify-center text-neutral-400 mb-4 animate-pulse">
              <Heart size={24} />
            </div>
            <h4 className="text-neutral-900 font-black uppercase italic tracking-tighter text-base mb-1">Il tuo Garage è vuoto</h4>
            <p className="text-neutral-400 text-xs max-w-xs leading-relaxed">
              Fai tap sull'icona Cuore nel Feed per aggiungere le auto al tuo Garage personale, confrontarne le specifiche e contattare i concessionari.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {favoriteCars.map((car) => {
              const isSelected = selectedIds.includes(car.id);
              return (
                <div
                  key={car.id}
                  className={`bg-white rounded-2xl overflow-hidden border transition-all duration-300 relative flex flex-col justify-between shadow-sm ${
                    isSelected ? 'border-neutral-900 ring-1 ring-neutral-900' : 'border-neutral-200/65'
                  }`}
                  id={`garage-card-${car.id}`}
                >
                  {/* Image & Quick Action Header */}
                  <div 
                    onClick={() => setActiveDetailCar(car)}
                    className="relative aspect-[4/3] w-full overflow-hidden cursor-pointer group"
                  >
                    <img
                      src={car.immagini[0]}
                      alt={car.modello}
                      className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    
                    {/* Top Heart / Trash Action */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(car.id);
                        setSelectedIds((p) => p.filter((i) => i !== car.id));
                      }}
                      className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-white/90 backdrop-blur-md text-neutral-700 hover:text-neutral-900 shadow-md transition border border-neutral-100"
                      title="Rimuovi dai Preferiti"
                      id={`remove-fav-btn-${car.id}`}
                    >
                      <Trash2 size={11} />
                    </button>
                    
                    {/* Select Checkbox Indicator */}
                    <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 z-10">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectToCompare(car.id);
                        }}
                        className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center transition-all ${
                          isSelected
                            ? 'bg-neutral-900 border-neutral-900 text-white'
                            : 'bg-white/90 border-neutral-300 text-transparent'
                        }`}
                        id={`compare-select-${car.id}`}
                      >
                        <CheckIcon size={10} />
                      </button>
                      <span className="text-[9px] text-white font-mono font-black uppercase tracking-wider shadow-sm">Seleziona</span>
                    </div>
                  </div>

                  {/* Body Specs */}
                  <div className="p-3 text-left">
                    <span className="block text-[8px] font-black text-neutral-400 uppercase tracking-widest font-sans">
                      {car.marca}
                    </span>
                    <h4 
                      onClick={() => setActiveDetailCar(car)}
                      className="text-neutral-900 font-black uppercase italic tracking-tight text-xs truncate cursor-pointer hover:underline"
                    >
                      {car.modello}
                    </h4>
                    
                    <span className="block text-xs font-black text-neutral-800 font-mono mt-1 leading-none">
                      € {car.prezzo.toLocaleString('it-IT')}
                    </span>

                    {/* Low Metadata specs */}
                    <div className="grid grid-cols-2 gap-1 text-[9px] text-neutral-400 font-mono pt-2 border-t border-neutral-100 mt-2">
                      <span className="truncate">{car.km.toLocaleString('it-IT')} km</span>
                      <span className="text-right truncate">{car.carburante}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Slide Compare Bar Drawer at bottom */}
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="absolute bottom-20 left-4 right-4 bg-neutral-900/95 border border-neutral-800 rounded-2xl p-3.5 z-45 shadow-2xl flex items-center justify-between gap-3 backdrop-blur-md"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-white/10 text-white shrink-0 border border-white/10">
                <Scale size={16} />
              </div>
              <div className="text-left">
                <h4 className="text-white text-[11px] font-black uppercase tracking-wider leading-none">Comparatore Attivo</h4>
                <p className="text-white/55 text-[8px] uppercase font-bold tracking-widest mt-1">
                  {selectedIds.length === 1 
                    ? 'Scegli un\'altra auto' 
                    : `${selectedIds.length} veicoli pronti (max 3)`
                  }
                </p>
              </div>
            </div>

            <div className="flex gap-1.5 shrink-0">
              <button
                onClick={() => setSelectedIds([])}
                className="px-2.5 py-2 rounded-lg bg-white/5 text-white/70 text-[9px] font-black uppercase tracking-widest border border-white/10 hover:bg-white/10 transition"
                id="clear-compare-btn"
              >
                Reset
              </button>
              <button
                disabled={selectedIds.length < 2}
                onClick={() => setShowCompareModal(true)}
                className="px-3 py-2 rounded-lg bg-white text-black font-black text-[9px] tracking-widest uppercase transition hover:bg-[#eee] disabled:opacity-30 disabled:cursor-not-allowed"
                id="open-compare-btn"
              >
                Confronta
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full Compare Overlay Modal (Light Theme Layout) */}
      <AnimatePresence>
        {showCompareModal && (
          <motion.div
            className="absolute inset-0 bg-white z-50 flex flex-col overflow-hidden text-neutral-900"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* Header */}
            <div className="px-5 pt-12 pb-4 border-b border-neutral-100 bg-white/95 flex justify-between items-center shrink-0">
              <div>
                <h3 className="text-neutral-950 font-black text-base uppercase tracking-tight flex items-center gap-1.5">
                  <Scale size={18} className="text-neutral-900" /> Analisi Comparativa
                </h3>
                <p className="text-neutral-400 text-[10px] font-mono mt-0.5 uppercase tracking-wider">Specifiche Concessionaria</p>
              </div>
              <button
                onClick={() => setShowCompareModal(false)}
                className="p-1.5 rounded-full bg-neutral-100 border border-neutral-200 text-neutral-600 hover:text-neutral-900 transition"
                id="close-compare-modal-btn"
              >
                <X size={16} />
              </button>
            </div>

            {/* Comparison Grid Scrollable Body */}
            <div className="flex-1 overflow-x-auto overflow-y-auto p-5 scrollbar-thin">
              <div className="min-w-[420px] space-y-5">
                
                {/* Column Images */}
                <div className="grid grid-cols-4 gap-3 items-end">
                  {/* Empty left corner label */}
                  <div className="text-neutral-400 text-[9px] font-black uppercase tracking-widest font-mono pb-2">
                    Auto
                  </div>
                  {comparedCars.map((car) => (
                    <div key={car.id} className="space-y-1.5 text-center">
                      <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-neutral-200 shadow-sm">
                        <img src={car.immagini[0]} alt={car.modello} className="w-full h-full object-cover" />
                        <div className="absolute top-1.5 left-1.5 bg-neutral-900 text-[8px] font-black font-mono text-white px-1.5 py-0.5 rounded uppercase">
                          {car.marca.slice(0, 3)}
                        </div>
                      </div>
                      <h4 className="text-neutral-900 font-bold text-[11px] line-clamp-1">{car.modello}</h4>
                    </div>
                  ))}
                  {/* Fill empty columns if less than 3 compared */}
                  {Array.from({ length: 3 - comparedCars.length }).map((_, i) => (
                    <div key={i} className="bg-neutral-50 border border-dashed border-neutral-200 rounded-xl aspect-[4/3] flex items-center justify-center text-neutral-400 text-[9px] text-center p-2 font-mono">
                      Seleziona un'altra auto
                    </div>
                  ))}
                </div>

                {/* Technical Parameter Row Matrix */}
                <div className="space-y-2 pt-2 border-t border-neutral-100">
                  
                  {/* Prezzo */}
                  <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-100">
                    <span className="block text-[8px] font-black text-neutral-400 uppercase tracking-widest font-mono mb-2">Prezzo di Listino</span>
                    <div className="grid grid-cols-4 gap-3 text-xs items-center">
                      <div className="text-neutral-500 font-bold">Listino</div>
                      {comparedCars.map((car) => {
                        const isBest = car.id === lowestPriceId;
                        return (
                          <div key={car.id} className="font-mono font-black flex items-center gap-1">
                            <span className={isBest ? 'text-emerald-600 text-xs font-black' : 'text-neutral-800'}>
                              €{car.prezzo.toLocaleString('it-IT')}
                            </span>
                            {isBest && (
                              <div className="text-emerald-600 shrink-0" title="Miglior prezzo">
                                <Trophy size={11} />
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {Array.from({ length: 3 - comparedCars.length }).map((_, i) => (
                        <div key={i} className="text-neutral-300">-</div>
                      ))}
                    </div>
                  </div>

                  {/* Chilometri */}
                  <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-100">
                    <span className="block text-[8px] font-black text-neutral-400 uppercase tracking-widest font-mono mb-2">Chilometraggio</span>
                    <div className="grid grid-cols-4 gap-3 text-xs items-center">
                      <div className="text-neutral-500 font-bold">Distanza</div>
                      {comparedCars.map((car) => {
                        const isBest = car.id === lowestKmId;
                        return (
                          <div key={car.id} className="font-mono flex items-center gap-1 text-neutral-800">
                            <span className={isBest ? 'text-emerald-600 font-black' : ''}>
                              {car.km.toLocaleString('it-IT')} km
                            </span>
                            {isBest && (
                              <div className="text-emerald-600 shrink-0" title="KM più bassi">
                                <Zap size={11} />
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {Array.from({ length: 3 - comparedCars.length }).map((_, i) => (
                        <div key={i} className="text-neutral-300">-</div>
                      ))}
                    </div>
                  </div>

                  {/* Anno di Immatricolazione */}
                  <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-100">
                    <span className="block text-[8px] font-black text-neutral-400 uppercase tracking-widest font-mono mb-2">Anno Costruzione</span>
                    <div className="grid grid-cols-4 gap-3 text-xs items-center">
                      <div className="text-neutral-500 font-bold">Anno</div>
                      {comparedCars.map((car) => (
                        <div key={car.id} className="font-mono text-neutral-800 font-bold">
                          {car.anno}
                        </div>
                      ))}
                      {Array.from({ length: 3 - comparedCars.length }).map((_, i) => (
                        <div key={i} className="text-neutral-300">-</div>
                      ))}
                    </div>
                  </div>

                  {/* Alimentazione */}
                  <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-100">
                    <span className="block text-[8px] font-black text-neutral-400 uppercase tracking-widest font-mono mb-2">Alimentazione</span>
                    <div className="grid grid-cols-4 gap-3 text-xs items-center">
                      <div className="text-neutral-500 font-bold">Alimentazione</div>
                      {comparedCars.map((car) => (
                        <div key={car.id} className="text-neutral-700 font-medium">
                          {car.carburante}
                        </div>
                      ))}
                      {Array.from({ length: 3 - comparedCars.length }).map((_, i) => (
                        <div key={i} className="text-neutral-300">-</div>
                      ))}
                    </div>
                  </div>

                  {/* Sede Regionale */}
                  <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-100">
                    <span className="block text-[8px] font-black text-neutral-400 uppercase tracking-widest font-mono mb-2">Regione Sede</span>
                    <div className="grid grid-cols-4 gap-3 text-xs items-center">
                      <div className="text-neutral-500 font-bold">Regione</div>
                      {comparedCars.map((car) => (
                        <div key={car.id} className="text-neutral-700 text-[10px] font-black">
                          {car.regione || 'Lazio'}
                        </div>
                      ))}
                      {Array.from({ length: 3 - comparedCars.length }).map((_, i) => (
                        <div key={i} className="text-neutral-300">-</div>
                      ))}
                    </div>
                  </div>

                  {/* Dealer Info Rating */}
                  <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-100">
                    <span className="block text-[8px] font-black text-neutral-400 uppercase tracking-widest font-mono mb-2">Affidabilità Concessionario</span>
                    <div className="grid grid-cols-4 gap-3 text-xs items-center">
                      <div className="text-neutral-500 font-bold">Rating</div>
                      {comparedCars.map((car) => (
                        <div key={car.id} className="text-amber-500 font-bold font-mono text-xs flex items-center gap-0.5">
                          ★ {car.dealer.valutazione}
                        </div>
                      ))}
                      {Array.from({ length: 3 - comparedCars.length }).map((_, i) => (
                        <div key={i} className="text-neutral-300">-</div>
                      ))}
                    </div>
                  </div>

                </div>

                {/* Secure Badge */}
                <div className="bg-neutral-50 p-4 rounded-xl border border-neutral-200/60 flex items-center gap-3 text-left">
                  <div className="p-2 rounded-full bg-emerald-50 text-emerald-600 shrink-0 border border-emerald-100">
                    <ShieldCheck size={18} />
                  </div>
                  <p className="text-[10px] text-neutral-500 leading-relaxed font-medium">
                    Tutti i concessionari affiliati a Motixdrive sono sottoposti a controlli di conformità legale e finanziaria prima di poter inserire veicoli in stock.
                  </p>
                </div>

              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ListingDetailDrawer
        isOpen={activeDetailCar !== null}
        onClose={() => setActiveDetailCar(null)}
        listing={activeDetailCar!}
        onToggleFavorite={() => activeDetailCar && onToggleFavorite(activeDetailCar.id)}
        isFavorited={activeDetailCar ? favoritedIds.includes(activeDetailCar.id) : false}
        showToast={showToast}
      />
    </div>
  );
};

const CheckIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);
