import { useState, useEffect, useRef } from 'react';
import { Compass, Search, Heart, User, Smartphone, Flame, Car, Key } from 'lucide-react';
import { CarListing, CarFilters } from './types';
import { fetchListings } from './lib/api';
import { Feed } from './components/Feed';
import { FilterScreen } from './components/FilterScreen';
import { GarageScreen } from './components/GarageScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { VocalAssistant } from './components/VocalAssistant';
import { DesktopMarketplace } from './components/DesktopMarketplace';
import { AnimatePresence, motion } from 'motion/react';

const safeLocalStorage = {
  getItem(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      console.warn('localStorage.getItem failed:', e);
      return null;
    }
  },
  setItem(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.warn('localStorage.setItem failed:', e);
    }
  },
  removeItem(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.warn('localStorage.removeItem failed:', e);
    }
  }
};

const safeSessionStorage = {
  getItem(key: string): string | null {
    try {
      return sessionStorage.getItem(key);
    } catch (e) {
      console.warn('sessionStorage.getItem failed:', e);
      return null;
    }
  },
  setItem(key: string, value: string): void {
    try {
      sessionStorage.setItem(key, value);
    } catch (e) {
      console.warn('sessionStorage.setItem failed:', e);
    }
  },
  removeItem(key: string): void {
    try {
      sessionStorage.removeItem(key);
    } catch (e) {
      console.warn('sessionStorage.removeItem failed:', e);
    }
  }
};

export default function App() {
  const [activeTab, setActiveTab] = useState<'esplora' | 'cerca' | 'garage' | 'profilo'>('esplora');
  const [listings, setListings] = useState<CarListing[]>(() => {
    try {
      const cached = safeLocalStorage.getItem('motix_quick_cache_10');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to parse initial quick cache:', e);
    }
    return [];
  });
  const [loading, setLoading] = useState(() => {
    try {
      const cached = safeLocalStorage.getItem('motix_quick_cache_10');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return false;
        }
      }
    } catch (e) {}
    return true;
  });

  // Authentication & Dealer Follow State
  const [currentUser, setCurrentUser] = useState<any>(() => {
    try {
      const saved = safeLocalStorage.getItem('motix_current_user');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const [followedDealerIds, setFollowedDealerIds] = useState<string[]>(() => {
    try {
      const saved = safeLocalStorage.getItem('motix_followed_dealers');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });
  
  // Active feed category state
  const [activeCategory, setActiveCategory] = useState<'vendita' | 'noleggio'>('vendita');

  const [isDesktop, setIsDesktop] = useState(false);

  // Screen resize tracking to support full-page Desktop layout and mobile vertical reels
  useEffect(() => {
    const checkViewport = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  // Advanced filters state
  const [filters, setFilters] = useState<CarFilters>(() => {
    let initialDealerId = '';
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      initialDealerId = params.get('dealer') || '';
    }
    return {
      marca: '',
      modello: '',
      fuel: '',
      min_price: '',
      max_price: '',
      search: '',
      source: 'vendita',
      dealerId: initialDealerId || undefined,
    };
  });

  // Geolocation & local stock sorting states
  const [userCity, setUserCity] = useState<string>(() => {
    try {
      return safeLocalStorage.getItem('motix_user_city') || '';
    } catch (e) {
      return '';
    }
  });

  // Favorites local storage sync
  const [favoritedIds, setFavoritedIds] = useState<string[]>(() => {
    try {
      const saved = safeLocalStorage.getItem('motix_favorites');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // Custom Toast notifications
  const [toast, setToast] = useState<string | null>(null);

  // In-memory cache to prevent reloading/refetching when switching between 'vendita' and 'noleggio' categories
  const listingsCacheRef = useRef<Record<string, CarListing[]>>({ vendita: [], noleggio: [] });
  const lastFiltersKeyRef = useRef<string>('');
  const activeRequestIdRef = useRef<number>(0);
  const hasFetchedFromNetworkRef = useRef<boolean>(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast(null);
    }, 2500);
  };

  const detectLocationAndSort = () => {
    if (navigator.geolocation) {
      showToast('Rilevamento posizione GPS...');
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;
          
          safeLocalStorage.setItem('motix_user_lat', String(lat));
          safeLocalStorage.setItem('motix_user_lon', String(lon));
          
          // Approximate closest dealer city including Perugia, Firenze, Torino, Verona, Bologna, Bari, Roma, Milano, Napoli, Pescara
          const cities = [
            { name: 'Roma', lat: 41.9028, lon: 12.4964 },
            { name: 'Milano', lat: 45.4642, lon: 9.1900 },
            { name: 'Napoli', lat: 40.8518, lon: 14.2681 },
            { name: 'Pescara', lat: 42.4618, lon: 14.2142 },
            { name: 'Perugia', lat: 43.1121, lon: 12.3888 },
            { name: 'Firenze', lat: 43.7696, lon: 11.2558 },
            { name: 'Torino', lat: 45.0703, lon: 7.6868 },
            { name: 'Verona', lat: 45.4384, lon: 10.9916 },
            { name: 'Bari', lat: 41.1171, lon: 16.8719 },
            { name: 'Bologna', lat: 44.4949, lon: 11.3426 },
          ];
          
          let nearest = cities[0];
          let minDist = Infinity;
          for (const city of cities) {
            const d = Math.pow(city.lat - lat, 2) + Math.pow(city.lon - lon, 2);
            if (d < minDist) {
              minDist = d;
              nearest = city;
            }
          }
          
          setUserCity(nearest.name);
          safeLocalStorage.setItem('motix_user_city', nearest.name);
          showToast(`Posizione: ${nearest.name}! Distanza calcolata per ogni auto.`);
          
          // Trigger reload
          loadListingsData();
        },
        (error) => {
          console.error(error);
          showToast('GPS non disponibile o negato. Filtra per Regione nel Catalogo.');
        },
        {
          enableHighAccuracy: false,
          timeout: 4000,
          maximumAge: 600000, // 10 minutes cache
        }
      );
    } else {
      showToast('Geolocalizzazione non supportata.');
    }
  };

  const processAndSortListings = (data: CarListing[]) => {
    // Merge user comments from localStorage
    const savedCommentsStr = safeLocalStorage.getItem('motix_user_comments');
    const savedComments = savedCommentsStr ? JSON.parse(savedCommentsStr) : {};

    // Intelligent Algorithmic Feed Sorting:
    // 1. Prioritize closest cars using actual GPS latitude/longitude distance
    // 2. Prioritize user's recently searched brand from history
    let sorted = data.map((car) => {
      const localComments = savedComments[car.id] || [];
      if (localComments.length > 0) {
        const existingIds = new Set(car.comments.map(c => c.id));
        const uniqueLocal = localComments.filter((c: any) => !existingIds.has(c.id));
        return {
          ...car,
          comments: [...car.comments, ...uniqueLocal],
        };
      }
      return car;
    });

    const preferredBrand = safeLocalStorage.getItem('motix_preferred_brand') || '';
    const userLatStr = safeLocalStorage.getItem('motix_user_lat');
    const userLonStr = safeLocalStorage.getItem('motix_user_lon');

    if (userLatStr && userLonStr) {
      const uLat = parseFloat(userLatStr);
      const uLon = parseFloat(userLonStr);
      
      sorted.sort((a, b) => {
        // Compute distance (Euclidean approximation is super-fast and highly accurate for Italy)
        const distA = Math.pow((a.lat ?? 42.5) - uLat, 2) + Math.pow((a.lon ?? 12.5) - uLon, 2);
        const distB = Math.pow((b.lat ?? 42.5) - uLat, 2) + Math.pow((b.lon ?? 12.5) - uLon, 2);
        
        // Boost preferred brand
        const aFavBrand = preferredBrand ? a.marca.toLowerCase() === preferredBrand.toLowerCase() : false;
        const bFavBrand = preferredBrand ? b.marca.toLowerCase() === preferredBrand.toLowerCase() : false;

        if (aFavBrand && !bFavBrand) return -1;
        if (!aFavBrand && bFavBrand) return 1;
        
        return distA - distB; // Closest distance first
      });
    } else {
      const currentCity = safeLocalStorage.getItem('motix_user_city') || '';
      sorted.sort((a, b) => {
        // Boost nearest city location if city name matched
        const aNear = currentCity ? a.location.toLowerCase().includes(currentCity.toLowerCase()) : false;
        const bNear = currentCity ? b.location.toLowerCase().includes(currentCity.toLowerCase()) : false;
        
        // Boost preferred brand
        const aFavBrand = preferredBrand ? a.marca.toLowerCase() === preferredBrand.toLowerCase() : false;
        const bFavBrand = preferredBrand ? b.marca.toLowerCase() === preferredBrand.toLowerCase() : false;

        let aScore = 0;
        let bScore = 0;

        if (aNear) aScore += 10;
        if (bNear) bScore += 10;
        if (aFavBrand) aScore += 5;
        if (bFavBrand) bScore += 5;

        return bScore - aScore; // Highest score first
      });
    }

    return sorted;
  };

  const loadListingsData = async () => {
    const requestId = ++activeRequestIdRef.current;

    const currentFiltersKey = JSON.stringify({
      marca: filters.marca,
      modello: filters.modello,
      fuel: filters.fuel,
      min_price: filters.min_price,
      max_price: filters.max_price,
      search: filters.search,
      max_km: filters.max_km,
      regione: filters.regione,
      provincia: filters.provincia,
      dealerId: filters.dealerId,
    });

    if (currentFiltersKey !== lastFiltersKeyRef.current) {
      // Clear cache on core filter changes
      listingsCacheRef.current = { vendita: [], noleggio: [] };
      lastFiltersKeyRef.current = currentFiltersKey;
    }

    const activeSource = filters.source || 'vendita';
    const cached = listingsCacheRef.current[activeSource];
    if (cached && cached.length > 0) {
      if (requestId !== activeRequestIdRef.current) return;
      setListings(cached);
      setLoading(false);
      return;
    }

    // If listings are completely empty, show full screen loader
    const isFirstLoad = listings.length === 0;
    if (isFirstLoad) {
      setLoading(true);
    }
    
    try {
      // Step 1: Fetch the first 10 immediately
      const firstChunk = await fetchListings({ ...filters, limit: 10, offset: 0 });
      if (requestId !== activeRequestIdRef.current) return;
      hasFetchedFromNetworkRef.current = true;
      const processedFirst = processAndSortListings(firstChunk);
      
      if (requestId !== activeRequestIdRef.current) return;
      setListings(processedFirst);
      setLoading(false);

      // Cache the first 10 if we have no custom filters applied (for instant startup next time)
      const hasNoActiveFilters = !filters.marca && !filters.modello && !filters.fuel && !filters.min_price && !filters.max_price && !filters.search;
      if (hasNoActiveFilters && processedFirst.length > 0) {
        try {
          safeLocalStorage.setItem('motix_quick_cache_10', JSON.stringify(processedFirst));
        } catch (e) {
          console.warn('Failed to cache first 10:', e);
        }
      }

      // Step 2: Progressive fetching of remaining items in blocks of 50
      let currentOffset = 10;
      const chunkSize = 50;
      let hasMore = firstChunk.length >= 10;

      while (hasMore) {
        if (requestId !== activeRequestIdRef.current) return;
        const nextChunk = await fetchListings({ ...filters, limit: chunkSize, offset: currentOffset });
        if (requestId !== activeRequestIdRef.current) return;
        
        if (nextChunk.length === 0) {
          hasMore = false;
          break;
        }

        const processedNext = processAndSortListings(nextChunk);
        if (requestId !== activeRequestIdRef.current) return;

        setListings((prev) => {
          if (requestId !== activeRequestIdRef.current) return prev;
          // Guard to avoid duplicate listings
          const existingIds = new Set(prev.map((c) => c.id));
          const uniqueNew = processedNext.filter((c) => !existingIds.has(c.id));
          if (uniqueNew.length === 0) return prev;
          
          // Smoothly append the new items to the bottom of the feed without re-sorting the active ones.
          // This keeps the UX pristine, cards responsive, and prevents resetting visible layout, indices or image states.
          return [...prev, ...uniqueNew];
        });

        if (nextChunk.length < chunkSize) {
          hasMore = false;
        } else {
          currentOffset += chunkSize;
        }

        // Cut off at 2500 items to preserve client memory and bandwidth
        if (currentOffset >= 2500) {
          break;
        }
      }
    } catch (err) {
      if (requestId !== activeRequestIdRef.current) return;
      console.error('Failed to load listings progressively:', err);
      showToast('Errore nel caricamento dei dati.');
    } finally {
      if (requestId === activeRequestIdRef.current) {
        setLoading(false);
      }
    }
  };

  // Fetch listings on filter change or tab updates
  useEffect(() => {
    loadListingsData();
  }, [filters]);

  // Keep the active source cache in sync with the current loaded listings
  useEffect(() => {
    if (listings.length > 0 && hasFetchedFromNetworkRef.current) {
      const activeSource = filters.source || 'vendita';
      listingsCacheRef.current[activeSource] = listings;
    }
  }, [listings, filters.source]);

  // Sync state helper with DB
  const syncUserDataWithServer = async (userId: string, favorites: string[], followed: string[]) => {
    try {
      await fetch('/api/user/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          favorites,
          followedDealers: followed,
        }),
      });
    } catch (err) {
      console.error('Failed to sync state with database server:', err);
    }
  };

  // Sync favorites with localStorage & Database
  useEffect(() => {
    safeLocalStorage.setItem('motix_favorites', JSON.stringify(favoritedIds));
    if (currentUser) {
      syncUserDataWithServer(currentUser.id, favoritedIds, followedDealerIds);
    }
  }, [favoritedIds]);

  // Real session tracking (Visits of registered and unregistered users, and platform stay duration)
  useEffect(() => {
    const sessionKey = `motix_active_session_${currentUser ? currentUser.id : 'anonymous'}`;
    const hasStartedSession = safeSessionStorage.getItem(sessionKey);
    
    if (!hasStartedSession) {
      safeSessionStorage.setItem(sessionKey, 'true');
      const metric = currentUser ? 'registeredVisits' : 'anonymousVisits';
      
      fetch('/api/stats/increment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ metric }),
      }).catch((e) => console.error('Error tracking session start:', e));
    }

    // Accumulate actual platform stay duration (pings every 10 seconds)
    const interval = setInterval(() => {
      fetch('/api/stats/session-duration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ durationSeconds: 10 }),
      }).catch(() => {});
    }, 10000);

    return () => clearInterval(interval);
  }, [currentUser]);

  // Sync followed dealers with localStorage & Database
  useEffect(() => {
    safeLocalStorage.setItem('motix_followed_dealers', JSON.stringify(followedDealerIds));
    if (currentUser) {
      syncUserDataWithServer(currentUser.id, favoritedIds, followedDealerIds);
    }
  }, [followedDealerIds]);

  const handleToggleFavorite = (id: string) => {
    setFavoritedIds((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        showToast('Rimosso dal tuo Garage');
        return prev.filter((item) => item !== id);
      } else {
        showToast('Aggiunto al tuo Garage!');
        return [...prev, id];
      }
    });
  };

  const handleToggleFollowDealer = (dealerId: string) => {
    setFollowedDealerIds((prev) => {
      const exists = prev.includes(dealerId);
      if (exists) {
        showToast('Non segui più questo concessionario');
        return prev.filter((id) => id !== dealerId);
      } else {
        showToast('Ora segui questo concessionario!');
        return [...prev, dealerId];
      }
    });
  };

  const handleLoginSuccess = (user: any) => {
    setCurrentUser(user);
    safeLocalStorage.setItem('motix_current_user', JSON.stringify(user));
    if (Array.isArray(user.favorites)) {
      setFavoritedIds(user.favorites);
    }
    if (Array.isArray(user.followedDealers)) {
      setFollowedDealerIds(user.followedDealers);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    safeLocalStorage.removeItem('motix_current_user');
    setFollowedDealerIds([]);
    setFavoritedIds([]);
    showToast('Sessione terminata.');
    setActiveTab('esplora');
  };

  const handleUpdateUser = (updatedUser: any) => {
    setCurrentUser(updatedUser);
    safeLocalStorage.setItem('motix_current_user', JSON.stringify(updatedUser));
  };

  // Add comment to state so it persists in session and localStorage
  const handleAddCommentToCar = (carId: string, commentText: string) => {
    const newCommentObj = {
      id: `new-comment-${Date.now()}`,
      username: 'concessionario_vip',
      text: commentText,
      timestamp: 'Adesso',
    };

    // Retrieve, update and save comments in localStorage
    const savedCommentsStr = safeLocalStorage.getItem('motix_user_comments');
    const savedComments = savedCommentsStr ? JSON.parse(savedCommentsStr) : {};
    if (!savedComments[carId]) {
      savedComments[carId] = [];
    }
    savedComments[carId].push(newCommentObj);
    safeLocalStorage.setItem('motix_user_comments', JSON.stringify(savedComments));

    // Submit comment to backend API
    fetch('/api/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        carId,
        carName: listings.find((c) => c.id === carId) ? `${listings.find((c) => c.id === carId)?.marca} ${listings.find((c) => c.id === carId)?.modello}` : '',
        username: 'concessionario_vip',
        text: commentText,
      }),
    }).catch((err) => console.error('Error reporting comment to backend:', err));

    setListings((prevListings) =>
      prevListings.map((car) => {
        if (car.id === carId) {
          return {
            ...car,
            comments: [...car.comments, newCommentObj],
          };
        }
        return car;
      })
    );
    showToast('Commento pubblicato!');
  };

  const handleApplyFilters = (newFilters: CarFilters) => {
    setFilters(newFilters);
    
    // Sync activeCategory state if source filter was changed in FilterScreen
    const nextCategory = newFilters.source === 'noleggio' ? 'noleggio' : 'vendita';
    if (nextCategory !== activeCategory) {
      setActiveCategory(nextCategory);
      const cached = listingsCacheRef.current[nextCategory];
      if (cached && cached.length > 0) {
        setListings(cached);
        setLoading(false);
      } else {
        setListings([]);
        setLoading(true);
      }
    }
    
    // Save brand search history for personalized feed suggestions
    if (newFilters.marca) {
      safeLocalStorage.setItem('motix_preferred_brand', newFilters.marca);
    }
    
    setActiveTab('esplora'); // Requirements specify auto-updating and keeping feed active
    showToast('Filtri applicati con successo');
  };

  const handleResetFilters = () => {
    const resetFilters: CarFilters = {
      marca: '',
      modello: '',
      fuel: '',
      min_price: '',
      max_price: '',
      search: '',
      source: activeCategory,
      max_km: 250000,
      regione: '',
      provincia: '',
    };
    setFilters(resetFilters);
    showToast('Filtri azzerati');
  };

  const handleCategoryChange = (category: 'vendita' | 'noleggio') => {
    setActiveCategory(category);
    
    // Immediate swap to cache or clear + loader to avoid mismatch empty flashing state
    const cached = listingsCacheRef.current[category];
    if (cached && cached.length > 0) {
      setListings(cached);
      setLoading(false);
    } else {
      setListings([]);
      setLoading(true);
    }

    setFilters(prev => ({
      ...prev,
      source: category
    }));
  };

  const handleRemoveDealerFilter = () => {
    setFilters(prev => {
      const copy = { ...prev };
      delete copy.dealerId;
      return copy;
    });
    if (typeof window !== 'undefined' && window.history.replaceState) {
      const url = new URL(window.location.href);
      url.searchParams.delete('dealer');
      window.history.replaceState({}, '', url.pathname + url.search);
    }
    showToast('Filtro concessionaria rimosso');
  };

  const handleFilterByDealer = (dealerId: string) => {
    setFilters(prev => ({
      ...prev,
      dealerId: dealerId
    }));
    if (typeof window !== 'undefined' && window.history.replaceState) {
      const url = new URL(window.location.href);
      url.searchParams.set('dealer', dealerId);
      window.history.replaceState({}, '', url.pathname + url.search);
    }
    setActiveTab('esplora');
    showToast('Visualizzazione parco auto del concessionario');
  };

  // Switch to specific car in the feed directly from the Garage Comparison
  const handleNavigateToFeedWithCar = (carId: string) => {
    // Re-arrange listings to put the selected car first so it plays immediately in the feed
    const selectedCar = listings.find((car) => car.id === carId);
    if (selectedCar) {
      const rest = listings.filter((car) => car.id !== carId);
      setListings([selectedCar, ...rest]);
      setActiveTab('esplora');
    }
  };

  if (isDesktop) {
    return (
      <DesktopMarketplace
        listings={listings}
        loading={loading}
        activeFilters={filters}
        onApplyFilters={handleApplyFilters}
        onResetFilters={handleResetFilters}
        favoritedIds={favoritedIds}
        onToggleFavorite={handleToggleFavorite}
        onAddCommentToCar={handleAddCommentToCar}
        showToast={showToast}
        onDetectLocation={detectLocationAndSort}
        userCity={userCity}
        followedDealerIds={followedDealerIds}
        onToggleFollowDealer={handleToggleFollowDealer}
        activeCategory={activeCategory}
        onCategoryChange={handleCategoryChange}
        onFilterByDealer={handleFilterByDealer}
        onRemoveDealerFilter={handleRemoveDealerFilter}
        currentUser={currentUser}
        onLoginSuccess={handleLoginSuccess}
        onLogout={handleLogout}
        onUpdateUser={handleUpdateUser}
        handleNavigateToFeedWithCar={handleNavigateToFeedWithCar}
      />
    );
  }

  return (
    <div className="min-h-[100dvh] w-full bg-[#F3F4F6] text-neutral-800 flex flex-col xl:flex-row items-center justify-center p-0 md:p-8 font-sans overflow-hidden select-none gap-10 xl:gap-20">
      
      {/* Main Core Container: Responsive Phone Chassis Simulator */}
      <div className="w-full h-[100dvh] md:h-[780px] md:max-h-[820px] md:max-w-[393px] md:rounded-[48px] md:border-[8px] md:border-neutral-200 bg-white relative flex flex-col overflow-hidden shadow-2xl md:ring-1 md:ring-neutral-250">
        
        {/* Inside Safe Area Speaker Notch for Simulator on Desktop */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-32 h-4.5 bg-neutral-200 rounded-full z-45 hidden md:block" />

        {/* Tab View Switcher Body */}
        <div className="flex-1 w-full h-full relative overflow-hidden bg-white">
          <AnimatePresence mode="wait">
            {activeTab === 'esplora' && (
              <motion.div
                key="esplora"
                className="absolute inset-0 w-full h-full"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Feed
                  listings={listings}
                  loading={loading}
                  activeFilters={filters}
                  onResetFilters={handleResetFilters}
                  favoritedIds={favoritedIds}
                  onToggleFavorite={handleToggleFavorite}
                  onAddCommentToCar={handleAddCommentToCar}
                  showToast={showToast}
                  onDetectLocation={detectLocationAndSort}
                  userCity={userCity}
                  followedDealerIds={followedDealerIds}
                  onToggleFollowDealer={handleToggleFollowDealer}
                  activeCategory={activeCategory}
                  onCategoryChange={handleCategoryChange}
                  onFilterByDealer={handleFilterByDealer}
                  onRemoveDealerFilter={handleRemoveDealerFilter}
                />
              </motion.div>
            )}

            {activeTab === 'cerca' && (
              <motion.div
                key="cerca"
                className="absolute inset-0 w-full h-full"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <FilterScreen
                  currentFilters={filters}
                  onApplyFilters={handleApplyFilters}
                  onResetFilters={handleResetFilters}
                  brandList={Array.from(new Set(listings.map((c) => c.marca)))}
                  fuelList={Array.from(new Set(listings.map((c) => c.carburante)))}
                  listings={listings}
                />
              </motion.div>
            )}

            {activeTab === 'profilo' && (
              <motion.div
                key="profilo"
                className="absolute inset-0 w-full h-full"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <ProfileScreen
                  currentUser={currentUser}
                  onLoginSuccess={handleLoginSuccess}
                  onLogout={handleLogout}
                  onUpdateUser={handleUpdateUser}
                  showToast={showToast}
                  listings={listings}
                  favoritedIds={favoritedIds}
                  onToggleFavorite={handleToggleFavorite}
                  onNavigateToFeedWithCar={handleNavigateToFeedWithCar}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Tab Bar Navigation (Design inspired) */}
        <div className="min-h-[84px] pb-[calc(10px+env(safe-area-inset-bottom,0px))] shrink-0 bg-neutral-950 border-t border-neutral-900 px-4 flex items-center justify-between pt-1 relative z-[9999]">
          {/* Tab 1: Auto (Vendita) */}
          <button
            onClick={() => {
              setActiveTab('esplora');
              handleCategoryChange('vendita');
            }}
            className={`flex flex-col items-center gap-1 group cursor-pointer transition-all duration-200 ${
              activeTab === 'esplora' && activeCategory === 'vendita' ? 'text-white opacity-100 scale-105 font-extrabold' : 'text-neutral-200 opacity-90 hover:opacity-100 hover:text-white'
            }`}
            id="tab-auto-btn"
          >
            <Car size={22} className={activeTab === 'esplora' && activeCategory === 'vendita' ? 'text-white' : 'text-neutral-200'} />
            <span className="text-[10px] font-bold uppercase tracking-widest">Auto</span>
          </button>

          {/* Tab 2: Nlt (Noleggio) */}
          <button
            onClick={() => {
              setActiveTab('esplora');
              handleCategoryChange('noleggio');
            }}
            className={`flex flex-col items-center gap-1 group cursor-pointer transition-all duration-200 ${
              activeTab === 'esplora' && activeCategory === 'noleggio' ? 'text-white opacity-100 scale-105 font-extrabold' : 'text-neutral-200 opacity-90 hover:opacity-100 hover:text-white'
            }`}
            id="tab-nlt-btn"
          >
            <Key size={22} className={activeTab === 'esplora' && activeCategory === 'noleggio' ? 'text-white' : 'text-neutral-200'} />
            <span className="text-[10px] font-bold uppercase tracking-widest">Nlt</span>
          </button>

          {/* Tab 3: Cerca */}
          <button
            onClick={() => setActiveTab('cerca')}
            className={`flex flex-col items-center gap-1 group cursor-pointer transition-all duration-200 ${
              activeTab === 'cerca' ? 'text-white opacity-100 scale-105 font-extrabold' : 'text-neutral-200 opacity-90 hover:opacity-100 hover:text-white'
            }`}
            id="tab-cerca-btn"
          >
            <Search size={22} className={activeTab === 'cerca' ? 'text-white' : 'text-neutral-200'} />
            <span className="text-[10px] font-bold uppercase tracking-widest">Cerca</span>
          </button>

          {/* Tab 4: Il Mio Garage */}
          <button
            onClick={() => setActiveTab('profilo')}
            className={`flex flex-col items-center gap-1 group cursor-pointer relative transition-all duration-200 ${
              activeTab === 'profilo' ? 'text-white opacity-100 scale-105 font-extrabold' : 'text-neutral-200 opacity-90 hover:opacity-100 hover:text-white'
            }`}
            id="tab-profilo-btn"
          >
            <Heart size={22} className={activeTab === 'profilo' ? 'text-white fill-white' : 'text-neutral-200'} />
            {favoritedIds.length > 0 && (
              <span className="absolute -top-1 right-2 bg-blue-600 text-white text-[8px] font-black h-4 min-w-4 rounded-full flex items-center justify-center px-1 border border-neutral-950 shadow-md">
                {favoritedIds.length}
              </span>
            )}
            <span className="text-[10px] font-bold uppercase tracking-widest">Il Mio Garage</span>
          </button>
        </div>

        {/* Global Toast System inside simulator */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 30, opacity: 0 }}
              className="absolute bottom-24 left-1/2 -translate-x-1/2 bg-neutral-900/95 backdrop-blur-md border border-neutral-950 text-white text-[11px] font-mono px-4 py-2.5 rounded-full shadow-2xl z-55 flex items-center gap-2 whitespace-nowrap"
            >
              <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              {toast}
            </motion.div>
          )}
        </AnimatePresence>

        {(activeTab === 'esplora' || activeTab === 'cerca') && (
          <VocalAssistant
            onApplyFilters={handleApplyFilters}
            showToast={showToast}
            activeFilters={filters}
          />
        )}

      </div>

      {/* Side Info (Desktop Context) — Perfectly matches Design HTML styling */}
      <div className="hidden xl:flex flex-col max-w-[320px] text-left animate-fade-in text-neutral-850">
        <h1 className="text-4xl font-black italic uppercase tracking-tighter mb-4 leading-none text-neutral-900">
          Social<br />Automotive
        </h1>
        <p className="text-neutral-600 text-sm leading-relaxed mb-8">
          Un'esperienza immersiva per i concessionari professionisti. Trasforma il tuo stock in un feed video coinvolgente.
        </p>
        <div className="space-y-4">
          <div className="p-4 border border-neutral-200 rounded-2xl bg-white shadow-sm">
            <div className="text-[10px] text-neutral-400 uppercase mb-1 tracking-widest font-bold">In tempo reale via</div>
            <div className="font-mono text-xs text-neutral-800 tracking-tight">motixdrive-api.v1</div>
          </div>
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 bg-neutral-900 rounded-full flex items-center justify-center text-white font-black text-xs tracking-wider">
               QR
             </div>
             <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-700 leading-snug">
               Scansiona per<br />demo mobile
             </span>
          </div>
        </div>
      </div>

    </div>
  );
}
