import React, { useRef, useState, useEffect, useMemo } from 'react';
import { Filter, RotateCcw, Flame, MapPin } from 'lucide-react';
import { CarListing, CarFilters } from '../types';
import { FeedItem } from './FeedItem';

interface FeedProps {
  listings: CarListing[];
  loading: boolean;
  activeFilters: Partial<CarFilters>;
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
  onRemoveDealerFilter?: () => void;
  onFilterByDealer?: (dealerId: string) => void;
}

export const Feed: React.FC<FeedProps> = ({
  listings,
  loading,
  activeFilters,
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
  onRemoveDealerFilter,
  onFilterByDealer,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  // Filter listings based on category (memoized to keep stable array references)
  const displayedListings = useMemo(() => {
    return listings.filter(car => {
      if (activeCategory === 'noleggio') {
        return car.source === 'noleggio';
      } else {
        return car.source !== 'noleggio';
      }
    });
  }, [listings, activeCategory]);

  // Setup IntersectionObserver to track visible feed items with extreme efficiency
  useEffect(() => {
    const container = containerRef.current;
    if (!container || displayedListings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const indexAttr = entry.target.getAttribute('data-index');
            if (indexAttr !== null) {
              const index = Number(indexAttr);
              if (!isNaN(index) && index >= 0 && index < displayedListings.length) {
                // Functional state check prevents setting state if the value has not changed
                setActiveIndex((prev) => (prev !== index ? index : prev));
              }
            }
          }
        });
      },
      {
        root: container,
        threshold: 0.5, // Trigger when an item is at least 50% visible
      }
    );

    // Observe each child FeedItem element
    const children = Array.from(container.children) as HTMLElement[];
    children.forEach((child) => {
      if (child.hasAttribute('data-index')) {
        observer.observe(child);
      }
    });

    return () => {
      children.forEach((child) => {
        observer.unobserve(child);
      });
    };
  }, [displayedListings]);

  // Reset active index ONLY when the user actively changes filters or switches the feed tab mode
  const filtersKey = JSON.stringify(activeFilters);
  useEffect(() => {
    setActiveIndex(0);
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
  }, [filtersKey]);

  // Real view time tracking for the active feed item
  useEffect(() => {
    if (displayedListings.length === 0) return;
    const activeCar = displayedListings[activeIndex];
    if (!activeCar) return;

    const startTime = Date.now();

    // After 1.5 seconds of stable view, register a general view hit!
    const viewIncrementTimeout = setTimeout(() => {
      fetch('/api/stats/increment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ metric: 'totalViews' }),
      }).catch(() => {});
    }, 1500);

    return () => {
      clearTimeout(viewIncrementTimeout);
      const viewDurationSeconds = Math.round((Date.now() - startTime) / 1000);
      
      // Log only if they spent at least 2 seconds on the feed item (ignoring quick scroll-throughs)
      if (viewDurationSeconds >= 2) {
        fetch('/api/stats/feed-view-duration', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            carId: activeCar.id,
            durationSeconds: viewDurationSeconds,
            carInfo: `${activeCar.marca} ${activeCar.modello}`,
          }),
        }).catch(() => {});
      }
    };
  }, [activeIndex, displayedListings]);

  // Check if any filters are active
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
    (activeFilters.source !== 'all' && activeFilters.source !== 'vendita' && activeFilters.source !== 'noleggio')
  );

  return (
    <div className="relative w-full h-full bg-white flex flex-col overflow-hidden">
      
      {/* Floating Header Overlay */}
      <div className="absolute top-0 left-0 right-0 z-30 px-5 pt-8 pb-8 bg-gradient-to-b from-white/95 via-white/40 to-transparent flex flex-col gap-4 pointer-events-none">
        <div className="flex justify-between items-center w-full pointer-events-auto">
          {/* Logo Brand Title */}
          <div className="flex items-center gap-1.5">
            <h1 className="text-neutral-900 font-black text-base tracking-tighter font-sans uppercase italic">
              MOTIX<span className="text-neutral-500">DRIVE</span> <span className="text-[8px] px-1.5 py-0.5 bg-neutral-900/10 text-neutral-900 rounded border border-neutral-900/10 font-mono align-middle tracking-widest font-bold">LIVE</span>
            </h1>
          </div>
          
          {/* Feed Title / Quick Stats & GPS Locator */}
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDetectLocation();
              }}
              className={`flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border transition active:scale-90 ${
                userCity 
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-200' 
                  : 'bg-neutral-100 text-neutral-800 border-neutral-200 hover:bg-neutral-200'
              }`}
              title="Ordina auto vicino a te"
              id="geo-trigger-btn"
            >
              <MapPin size={10} className={userCity ? 'text-emerald-600 animate-pulse' : 'text-neutral-500'} />
              <span>{userCity ? userCity : 'Vicino a Me'}</span>
            </button>

            <span className="text-neutral-700 text-[9px] font-bold uppercase tracking-widest bg-neutral-100 px-3 py-1.5 rounded-full border border-neutral-200">
              {displayedListings.length} auto
            </span>
          </div>
        </div>

        {/* Category switcher: Vendita vs Noleggio NLT */}
        <div className="flex bg-neutral-100 p-1 rounded-2xl border border-neutral-200 w-[240px] mx-auto pointer-events-auto shadow-sm">
          <button
            onClick={() => {
              onCategoryChange('vendita');
              setActiveIndex(0);
              if (containerRef.current) {
                containerRef.current.scrollTop = 0;
              }
            }}
            className={`flex-1 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all duration-300 cursor-pointer ${
              activeCategory === 'vendita'
                ? 'bg-white text-neutral-900 shadow font-black'
                : 'text-neutral-500 hover:text-neutral-800'
            }`}
          >
            Vendita
          </button>
          <button
            onClick={() => {
              onCategoryChange('noleggio');
              setActiveIndex(0);
              if (containerRef.current) {
                containerRef.current.scrollTop = 0;
              }
            }}
            className={`flex-1 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all duration-300 cursor-pointer ${
              activeCategory === 'noleggio'
                ? 'bg-blue-600 text-white shadow font-black border border-blue-500/25'
                : 'text-neutral-500 hover:text-neutral-800'
            }`}
          >
            Noleggio NLT
          </button>
        </div>

        {/* Active Dealer Stock Filter Banner */}
        {activeFilters.dealerId && (
          <div className="flex items-center justify-between bg-neutral-900 text-white text-[10px] font-black uppercase tracking-widest pl-4 pr-3 py-2 rounded-2xl shadow-lg border border-neutral-800 pointer-events-auto w-[280px] mx-auto animate-fade-in gap-2">
            <span className="truncate">
              Auto Disponibili {listings.find(car => car.dealer.id === activeFilters.dealerId)?.dealer.nome || 'Concessionaria'}: {listings.filter(car => car.dealer.id === activeFilters.dealerId).length}
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (onRemoveDealerFilter) onRemoveDealerFilter();
              }}
              className="p-1 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition active:scale-90"
              title="Mostra tutti i concessionari"
            >
              <RotateCcw size={11} />
            </button>
          </div>
        )}

        {/* Active Filters Overlay Badge */}
        {hasActiveFilters && (
          <div className="flex items-center gap-2 mt-1 pointer-events-auto self-center animate-fade-in">
            <div className="flex items-center gap-1.5 bg-white text-black text-[10px] font-black uppercase tracking-widest pl-3 pr-2 py-1 rounded-full shadow-lg border border-neutral-200">
              <Filter size={11} />
              <span>Filtri Attivi</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onResetFilters();
                }}
                className="ml-1 p-0.5 rounded-full hover:bg-neutral-200 transition"
                title="Rimuovi Filtri"
              >
                <RotateCcw size={10} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Stream vertical player container */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto snap-y snap-mandatory scrollbar-none h-full"
        style={{ scrollBehavior: 'smooth' }}
      >
        {loading ? (
          <div className="w-full h-full flex flex-col items-center justify-center bg-black gap-3">
            <div className="w-8 h-8 rounded-full border-2 border-white border-t-transparent animate-spin" />
            <span className="text-white/40 font-mono text-[10px] uppercase tracking-widest font-bold">Caricamento stock...</span>
          </div>
        ) : displayedListings.length === 0 ? (
          <div className="w-full h-full flex flex-col items-center justify-center bg-black p-8 text-center gap-4">
            <div className="w-16 h-16 rounded-full bg-neutral-950 border border-neutral-900 flex items-center justify-center text-white/40 mb-2">
              <Filter size={24} />
            </div>
            <div className="space-y-1">
              <h4 className="text-white font-black uppercase italic tracking-tighter text-lg">Nessuna Auto Trovata</h4>
              <p className="text-white/50 text-[11px] max-w-xs leading-relaxed mx-auto">
                Nessun veicolo soddisfa i criteri di ricerca attuali. Prova a reimpostare i filtri per vedere tutto il parco auto.
              </p>
            </div>
            <button
              onClick={onResetFilters}
              className="bg-white hover:bg-neutral-200 text-black font-black text-xs px-6 py-3.5 rounded-xl transition shadow-lg flex items-center gap-2 mt-2 uppercase tracking-tighter"
              id="no-results-reset-btn"
            >
              <RotateCcw size={13} />
              Mostra Tutte le Auto
            </button>
          </div>
        ) : (
          displayedListings.map((car, idx) => (
            <FeedItem
              key={car.id}
              listing={car}
              isActive={idx === activeIndex}
              isFavorited={favoritedIds.includes(car.id)}
              onToggleFavorite={() => onToggleFavorite(car.id)}
              onAddCommentToCar={onAddCommentToCar}
              showToast={showToast}
              followedDealerIds={followedDealerIds}
              onToggleFollowDealer={onToggleFollowDealer}
              index={idx}
              onFilterByDealer={onFilterByDealer}
            />
          ))
        )}
      </div>
    </div>
  );
};
