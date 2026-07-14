import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import fs from 'fs';
import { GoogleGenAI, Type } from '@google/genai';
import { MOCK_LISTINGS, MOCK_DEALERS } from './src/mockData';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  app.use(express.json());

  // Helper to check if API key is set
  const getApiKey = () => {
    const key = process.env.MOTIXDRIVE_API_KEY;
    if (!key || key === 'MY_MOTIXDRIVE_API_KEY' || key.trim() === '') {
      return null;
    }
    return key;
  };

  // Base URL for Motixdrive API
  const API_BASE_URL = 'https://rwktciydfqgprvlhcgwk.supabase.co/functions/v1/motixdrive-api';

  // In-memory cache variables for hyper-fast loading
  let cachedListings: any[] | null = null;
  let cacheTimestamp = 0;
  const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

  // Nolecar Long-Term Rental cache
  let cachedNolecarListings: any[] | null = null;
  let nolecarCacheTimestamp = 0;

  // Helper function to fetch all listings and rebuild cache asynchronously
  let isRefreshingCache = false;
  async function refreshListingsCache(apiKey: string) {
    if (isRefreshingCache) {
      console.log('[SWR] Cache refresh already in progress, skipping duplicate request.');
      return;
    }
    isRefreshingCache = true;
    try {
      console.log(`[SWR] Re-fetching all listings from upstream with pagination loop...`);
      
      let allRawListings: any[] = [];
      let fetchLimit = 100;
      let fetchOffset = 0;
      let hasMore = true;
      
      while (hasMore) {
        const url = new URL(`${API_BASE_URL}/listings`);
        url.searchParams.append('limit', String(fetchLimit));
        url.searchParams.append('offset', String(fetchOffset));
        
        const response = await fetch(url.toString(), {
          headers: {
            'x-api-key': apiKey,
          },
        });

        if (response.ok) {
          const data = await response.json();
          const items = data?.items || (Array.isArray(data) ? data : []);
          if (items.length === 0) {
            hasMore = false;
          } else {
            allRawListings.push(...items);
            fetchOffset += fetchLimit;
            // Safety cutoff to prevent infinite loops
            if (fetchOffset > 2500) {
              hasMore = false;
            }
          }
        } else {
          console.error(`[SWR] Upstream listings API error at offset ${fetchOffset} (status ${response.status})`);
          hasMore = false;
        }
      }

      if (allRawListings.length > 0) {
        cachedListings = allRawListings.map((item: any) => {
          const id = item.id || `si-${Math.random().toString(36).substr(2, 9)}`;
          const brand = item.marca || item.brand || 'Auto';
          const model = item.modello || item.model || 'Generica';
          const price = Number(item.prezzo || item.price || 0);
          const km = Number(item.km || item.mileage || 0);
          let carFuel = item.carburante || item.alimentazione || item.fuel || 'Benzina';
          const lowerFuel = carFuel.toLowerCase();
          if (
            lowerFuel.includes('ibrid') ||
            lowerFuel.includes('hybrid') ||
            (lowerFuel.includes('elettr') && (lowerFuel.includes('benz') || lowerFuel.includes('diesel') || lowerFuel.includes('gasol')))
          ) {
            carFuel = 'Hybrid';
          }
          const year = Number(item.anno || item.year || 2023);
          const description = item.descrizione || item.description || '';
          const itemSource = item.source || (id.startsWith('d-') ? 'dealer' : 'stock_italia');
          
          const dealerData = item.dealer || {};
          const itemDealerId = dealerData.id || item.dealerId || 'dealer-default';
          
          let loc = item.location || '';
          if (!loc && dealerData.city) {
            loc = dealerData.province 
              ? `${dealerData.city} (${dealerData.province})` 
              : dealerData.city;
          }
          if (!loc) {
            loc = 'Italia';
          }

          const dealer = {
            id: itemDealerId,
            nome: dealerData.nome || dealerData.name || item.dealerName || 'Dealer Partner',
            logo: dealerData.logo || dealerData.logo_url || item.dealerLogo || 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?auto=format&fit=crop&q=80&w=150',
            telefono: dealerData.telefono || dealerData.phone || item.dealerPhone || '+39 02 000000',
            valutazione: Number(dealerData.valutazione || dealerData.rating || 4.5),
            recensioni: Number(dealerData.recensioni || dealerData.reviewCount || 15),
            indirizzo: dealerData.indirizzo || dealerData.address || (dealerData.city ? (dealerData.province ? `${dealerData.city} (${dealerData.province}), Italia` : `${dealerData.city}, Italia`) : 'Italia'),
          };

          let imgs: string[] = [];
          const rawImages = item.immagini || item.images || item.image;
          if (Array.isArray(rawImages)) {
            rawImages.forEach((img: any) => {
              if (typeof img === 'string') {
                if (img.includes(',')) {
                  imgs.push(...img.split(',').map((s: string) => s.trim()).filter(Boolean));
                } else {
                  imgs.push(img.trim());
                }
              }
            });
          } else if (typeof rawImages === 'string') {
            if (rawImages.includes(',')) {
              imgs = rawImages.split(',').map((s: string) => s.trim()).filter(Boolean);
            } else {
              imgs = [rawImages.trim()];
            }
          }
          if (imgs.length === 0) {
            imgs = ['https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&q=80&w=800'];
          }

          let lat = 42.5;
          let lon = 12.5;
          const provUpper = (dealerData.province || '').toUpperCase();
          const cityUpper = (dealerData.city || '').toUpperCase();

          if (provUpper === 'VR' || cityUpper.includes('ZEVIO')) {
            lat = 45.37; lon = 11.13;
          } else if (provUpper === 'TO' || cityUpper.includes('MAPPANO')) {
            lat = 45.15; lon = 7.70;
          } else if (provUpper === 'CO' || cityUpper.includes('CASNATE')) {
            lat = 45.73; lon = 9.06;
          } else if (provUpper === 'TV' || cityUpper.includes('CAPPELLA')) {
            lat = 45.95; lon = 12.35;
          } else if (provUpper === 'FI' || cityUpper.includes('SCARPERIA') || cityUpper.includes('FIRENZE')) {
            lat = 43.77; lon = 11.25;
          } else if (provUpper === 'BA' || cityUpper.includes('BARI')) {
            lat = 41.11; lon = 16.87;
          } else if (provUpper === 'CS' || cityUpper.includes('CASTIGLIONE')) {
            lat = 39.35; lon = 16.29;
          }

          const locLower = loc.toLowerCase();
          let itemRegione = 'Altro';
          let itemProvincia = 'Altro';

          if (locLower.includes('roma') || locLower.includes('lazio')) {
            itemRegione = 'Lazio';
            itemProvincia = 'Roma';
          } else if (locLower.includes('milano') || locLower.includes('lombardia') || locLower.includes('co') || locLower.includes('como') || locLower.includes('casnate')) {
            itemRegione = 'Lombardia';
            itemProvincia = (locLower.includes('casnate') || locLower.includes('co')) ? 'Como' : 'Milano';
          } else if (locLower.includes('napoli') || locLower.includes('campania')) {
            itemRegione = 'Campania';
            itemProvincia = 'Napoli';
          } else if (locLower.includes('pescara') || locLower.includes('abruzzo') || locLower.includes('chieti')) {
            itemRegione = 'Abruzzo';
            itemProvincia = 'Pescara';
          } else if (locLower.includes('vr') || locLower.includes('zevio') || locLower.includes('tv') || locLower.includes('cappella') || locLower.includes('veneto')) {
            itemRegione = 'Veneto';
            itemProvincia = (locLower.includes('zevio') || locLower.includes('vr')) ? 'Verona' : 'Treviso';
          } else if (locLower.includes('to') || locLower.includes('mappano') || locLower.includes('torino') || locLower.includes('piemonte')) {
            itemRegione = 'Piemonte';
            itemProvincia = 'Torino';
          } else if (locLower.includes('fi') || locLower.includes('firenze') || locLower.includes('scarperia') || locLower.includes('toscana')) {
            itemRegione = 'Toscana';
            itemProvincia = 'Firenze';
          } else if (locLower.includes('ba') || locLower.includes('bari') || locLower.includes('puglia')) {
            itemRegione = 'Puglia';
            itemProvincia = 'Bari';
          } else if (locLower.includes('cs') || locLower.includes('cosentino') || locLower.includes('castiglione') || locLower.includes('calabria')) {
            itemRegione = 'Calabria';
            itemProvincia = 'Cosenza';
          }

          return {
            id,
            marca: brand,
            modello: model,
            prezzo: price,
            km,
            carburante: carFuel,
            anno: year,
            location: loc,
            immagini: imgs,
            descrizione: description,
            source: itemSource,
            dealer,
            likesCount: Number(item.likesCount || Math.floor(Math.random() * 500) + 50),
            comments: Array.isArray(item.comments) ? item.comments : [],
            versione: item.versione || '',
            cambio: item.cambio || 'Automatico',
            colore: item.colore || 'N/D',
            tipo_veicolo: item.tipo_veicolo || 'Usato',
            monthly: item.monthly || 0,
            prezzo_b2b: item.prezzo_b2b || 0,
            markup: item.markup || 0,
            regione: itemRegione,
            provincia: itemProvincia,
            lat,
            lon,
          };
        });
        cacheTimestamp = Date.now();
        console.log(`[SWR] Cache successfully refreshed with ${cachedListings.length} items.`);
      }
    } catch (err) {
      console.error('[SWR] Error refreshing listings cache:', err);
    } finally {
      isRefreshingCache = false;
    }
  }

  // Pre-warm listings cache asynchronously on server boot
  const bootApiKey = getApiKey();
  if (bootApiKey) {
    console.log('[SWR] Warm-booting listings cache on server startup...');
    refreshListingsCache(bootApiKey).catch(err => console.error('[SWR] Warm-boot failure:', err));
  }

  // Helper to fetch and parse Nolecar API listings (Noleggio a lungo termine)
  async function fetchNolecarListings(): Promise<any[]> {
    try {
      console.log('Fetching Nolecar API listings...');
      const response = await fetch('https://www.nolecar.com/incl/nolecar_api.php?token=usb5v1q9f9c7h3w0r6d2k7x7l1a0i3n8b8t9h1f6z1q8i4n0i5r0');
      if (!response.ok) {
        console.error(`Nolecar API responded with status ${response.status}`);
        return [];
      }
      const data = await response.json();
      const items = data?.items || [];
      console.log(`Successfully fetched ${items.length} Nolecar listings.`);
      
      return items.map((item: any) => {
        const code = item.code || String(Math.random());
        const brand = item.car?.brand?.name || 'Auto';
        const model = item.car?.model || 'Generica';
        const version = item.car?.version || '';
        const price = Number(item.price || 0);
        let fuel = item.car?.fuel?.name || 'Ibrida';
        const fuelLower = fuel.toLowerCase();
        if (
          fuelLower.includes('ibrid') ||
          fuelLower.includes('hybrid') ||
          (fuelLower.includes('elettr') && (fuelLower.includes('benz') || fuelLower.includes('diesel') || fuelLower.includes('gasol')))
        ) {
          fuel = 'Hybrid';
        }
        const imageSrc = item.image?.src || 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&q=80&w=800';
        
        // Extract other images if available
        let imgs = [imageSrc];
        if (Array.isArray(item.car?.images)) {
          const carImgs = item.car.images.map((img: any) => img.src).filter(Boolean);
          if (carImgs.length > 0) {
            imgs = carImgs;
          }
        }

        const category = item.car?.category?.name || 'Noleggio';
        const transmission = item.car?.features?.cambio || 'Automatico';

        // Services
        const services = Array.isArray(item.services) ? item.services.map((s: any) => ({
          name: s.name,
          slug: s.slug
        })) : [
          { name: "Immatricolazione e messa su strada", slug: "immatricolazione" },
          { name: "Assicurazione RCA", slug: "rca" },
          { name: "Manutenzione ordinaria e straordinaria", slug: "manutenzione" },
          { name: "Soccorso stradale 24/7", slug: "soccorso" }
        ];

        // Custom dealer mapping
        const dealer = {
          id: `nlt-${item.provider?.toLowerCase() || 'partner'}`,
          nome: `Noleggio ${item.provider || 'Partner'}`,
          logo: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?auto=format&fit=crop&q=80&w=150',
          telefono: '+39 02 8295 8624',
          valutazione: 4.8,
          recensioni: 240,
          indirizzo: 'Milano, Italia'
        };

        return {
          id: `nlt-${code}`,
          marca: brand,
          modello: model,
          prezzo: price, // canone mensile base
          km: 0,
          carburante: fuel,
          anno: 2026,
          location: item.deliveryTime ? `Pronta consegna (${item.deliveryTime})` : 'Pronta Consegna',
          immagini: imgs,
          descrizione: item.notes || `Noleggio a lungo termine ${brand} ${model}.`,
          source: 'noleggio',
          dealer,
          likesCount: Math.floor(Math.random() * 200) + 10,
          comments: [],
          versione: version,
          cambio: transmission,
          colore: 'Vari Colori',
          tipo_veicolo: 'Noleggio',
          monthly: price,
          prezzo_b2b: 0,
          markup: 0,
          regione: 'Lombardia',
          provincia: 'Milano',
          lat: 45.46,
          lon: 9.19,
          // Rental properties
          nlt_duration: Number(item.duration || 36),
          nlt_deposit: Number(item.deposit || 0),
          nlt_distance: Number(item.distance || 15000),
          nlt_services: services,
          nlt_provider: item.provider || 'Nolecar',
          nlt_notes: item.notes || ''
        };
      });
    } catch (err) {
      console.error('Error fetching Nolecar listings:', err);
      return [];
    }
  }

  // API Endpoints
  app.get('/api/health', async (req, res) => {
    const apiKey = getApiKey();
    try {
      if (apiKey) {
        const upstreamRes = await fetch(`${API_BASE_URL}/health`);
        if (upstreamRes.ok) {
          const data = await upstreamRes.json();
          return res.json({ status: 'ok', source: 'upstream', upstream: data });
        }
      }
    } catch (err) {
      console.warn('Upstream health check failed, falling back:', err);
    }
    res.json({ status: 'ok', source: 'local', ts: Date.now() });
  });

  // Elenco veicoli proxy or fallback
  app.get('/api/listings', async (req, res) => {
    const { limit, offset, source, marca, modello, fuel, min_price, max_price, search, max_km, regione, provincia } = req.query;
    const apiKey = getApiKey();

    // Ensure Nolecar listings cache is populated
    try {
      const now = Date.now();
      if (!cachedNolecarListings || (now - nolecarCacheTimestamp > CACHE_DURATION)) {
        cachedNolecarListings = await fetchNolecarListings();
        nolecarCacheTimestamp = now;
      }
    } catch (nolecarErr) {
      console.error('Failed to populate Nolecar cache:', nolecarErr);
      cachedNolecarListings = cachedNolecarListings || [];
    }

    if (apiKey) {
      try {
        const now = Date.now();
        // If cache is null, fetch synchronously once so we don't return an empty array
        if (!cachedListings) {
          console.log(`[SWR] Cache empty on request. Fetching synchronously...`);
          await refreshListingsCache(apiKey);
        } else if (now - cacheTimestamp > CACHE_DURATION) {
          // If expired, trigger non-blocking refresh in background
          console.log(`[SWR] Cache expired (${(now - cacheTimestamp) / 1000}s stale). Refreshing in background...`);
          refreshListingsCache(apiKey).catch(err => console.error('[SWR] Background refresh failed:', err));
        }

        // Helper function for advanced search, synonyms, and robust filter application
        const applyFiltersToListings = (items: any[], q: any) => {
          let resList = [...items];

          if (q.dealerId && q.dealerId !== 'all' && String(q.dealerId).trim() !== '') {
            resList = resList.filter((c: any) => c.dealer && String(c.dealer.id).toLowerCase() === String(q.dealerId).toLowerCase());
          }

          if (q.marca && q.marca !== 'all' && q.marca.trim() !== '') {
            resList = resList.filter((c: any) => c.marca.toLowerCase() === String(q.marca).toLowerCase());
          }
          if (q.modello && q.modello !== 'all' && q.modello.trim() !== '') {
            resList = resList.filter((c: any) => c.modello.toLowerCase().includes(String(q.modello).toLowerCase()));
          }
          if (q.fuel && q.fuel !== 'all' && q.fuel.trim() !== '') {
            resList = resList.filter((c: any) => c.carburante.toLowerCase() === String(q.fuel).toLowerCase());
          }
          if (q.min_price && String(q.min_price).trim() !== '') {
            resList = resList.filter((c: any) => c.prezzo >= Number(q.min_price));
          }
          if (q.max_price && String(q.max_price).trim() !== '') {
            resList = resList.filter((c: any) => c.prezzo <= Number(q.max_price));
          }
          if (q.source && q.source !== 'all' && q.source.trim() !== '') {
            if (q.source === 'noleggio') {
              resList = resList.filter((c: any) => c.source === 'noleggio');
            } else if (q.source === 'vendita') {
              resList = resList.filter((c: any) => c.source !== 'noleggio');
            } else {
              resList = resList.filter((c: any) => c.source === q.source);
            }
          }
          if (q.max_km && String(q.max_km).trim() !== '') {
            const maxKmVal = Number(q.max_km);
            if (!isNaN(maxKmVal) && maxKmVal > 0) {
              resList = resList.filter((c: any) => c.km <= maxKmVal);
            }
          }
          if (q.regione && q.regione !== 'all' && q.regione.trim() !== '') {
            resList = resList.filter((c: any) => c.regione === q.regione);
          }
          if (q.provincia && q.provincia !== 'all' && q.provincia.trim() !== '') {
            resList = resList.filter((c: any) => c.provincia === q.provincia);
          }

          if (q.search && String(q.search).trim() !== '') {
            const s = String(q.search).toLowerCase().trim();
            const words = s.split(/\s+/).filter(Boolean);
            
            // Smart synonyms expansion for station wagon / sw / familiare
            const isStationWagonQuery = s.includes('station wagon') || s.includes('stationwagon') || s === 'wagon' || s === 'sw' || s.includes('familiare') || s.includes('avant') || s.includes('touring') || s.includes('variant');
            const isAutomaticQuery = s.includes('automatico') || s.includes('cambio automatico') || s.includes('auto');
            const isManualQuery = s.includes('manuale') || s.includes('cambio manuale');

            resList = resList.filter((c: any) => {
              // 1. Basic textual fields to check
              const textToSearch = `${c.marca} ${c.modello} ${c.versione || ''} ${c.descrizione || ''} ${c.cambio || ''} ${c.carburante || ''} ${c.colore || ''} ${c.anno || ''}`.toLowerCase();
              
              // We match every word in the search term, supporting non-adjacent keyword matching
              const allWordsMatch = words.every((word) => {
                if (word === 'station' || word === 'wagon' || word === 'sw' || word === 'familiare') {
                  if (isStationWagonQuery) {
                    const wagonSynonyms = ['station wagon', 'stationwagon', 'wagon', 'sw', 'avant', 'touring', 'variant', 'estate', 'familiare'];
                    return wagonSynonyms.some(syn => textToSearch.includes(syn));
                  }
                }
                if (word === 'automatico' || word === 'automatica' || word === 'cambio') {
                  if (isAutomaticQuery) {
                    return c.cambio && (c.cambio.toLowerCase().includes('automatic') || c.cambio.toLowerCase().includes('seq') || c.cambio.toLowerCase().includes('dsg') || c.cambio.toLowerCase().includes('tronic') || c.cambio.toLowerCase().includes('pdk') || c.cambio.toLowerCase().includes('auto'));
                  }
                }
                if (word === 'manuale' || word === 'manual') {
                  if (isManualQuery) {
                    return c.cambio && c.cambio.toLowerCase().includes('manual');
                  }
                }
                return textToSearch.includes(word);
              });

              return allWordsMatch;
            });
          }

          return resList;
        };

        if (cachedListings) {
          const combined = [...cachedListings, ...(cachedNolecarListings || [])];
          let filtered = applyFiltersToListings(combined, req.query);

          // SMART RELAXATION: If 0 results are found, relax the filter criteria incrementally to show related cars
          if (filtered.length === 0) {
            console.log(`No exact listings match the query: ${JSON.stringify(req.query)}. Relaxing search constraints...`);
            
            // Relaxation Step 1: Remove max_km constraint
            if (req.query.max_km) {
              const relaxedQuery = { ...req.query, max_km: undefined };
              const relaxed = applyFiltersToListings(combined, relaxedQuery);
              if (relaxed.length > 0) {
                console.log(`Found ${relaxed.length} listings by relaxing max_km constraint.`);
                filtered = relaxed;
              }
            }

            // Relaxation Step 2: If still empty, remove max_price constraint as well
            if (filtered.length === 0 && req.query.max_price) {
              const relaxedQuery = { ...req.query, max_km: undefined, max_price: undefined };
              const relaxed = applyFiltersToListings(combined, relaxedQuery);
              if (relaxed.length > 0) {
                console.log(`Found ${relaxed.length} listings by relaxing max_price constraint.`);
                filtered = relaxed;
              }
            }

            // Relaxation Step 3: If still empty, fall back to matching only the key search term (brand/model or generic search)
            if (filtered.length === 0 && (req.query.search || req.query.marca || req.query.modello)) {
              const relaxedQuery = { search: req.query.search, marca: req.query.marca, modello: req.query.modello };
              const relaxed = applyFiltersToListings(combined, relaxedQuery);
              if (relaxed.length > 0) {
                console.log(`Found ${relaxed.length} listings by fallback keyword search.`);
                filtered = relaxed;
              }
            }
          }

          const limVal = Number(limit || 1000);
          const offVal = Number(offset || 0);
          return res.json(filtered.slice(offVal, offVal + limVal));
        }
      } catch (err) {
        console.error('Error fetching/filtering listings:', err);
      }
    }

    // FALLBACK ENGINE: If no API key is set, or if live fetching fails entirely, use our enriched MOCK_LISTINGS so the app is robustly interactive.
    try {
      console.log('Using local MOCK_LISTINGS engine for search and filtering...');
      const applyFiltersToListings = (items: any[], q: any) => {
        let resList = [...items];

        if (q.marca && q.marca !== 'all' && q.marca.trim() !== '') {
          resList = resList.filter((c: any) => c.marca.toLowerCase() === String(q.marca).toLowerCase());
        }
        if (q.modello && q.modello !== 'all' && q.modello.trim() !== '') {
          resList = resList.filter((c: any) => c.modello.toLowerCase().includes(String(q.modello).toLowerCase()));
        }
        if (q.fuel && q.fuel !== 'all' && q.fuel.trim() !== '') {
          resList = resList.filter((c: any) => c.carburante.toLowerCase() === String(q.fuel).toLowerCase());
        }
        if (q.min_price && String(q.min_price).trim() !== '') {
          resList = resList.filter((c: any) => c.prezzo >= Number(q.min_price));
        }
        if (q.max_price && String(q.max_price).trim() !== '') {
          resList = resList.filter((c: any) => c.prezzo <= Number(q.max_price));
        }
        if (q.source && q.source !== 'all' && q.source.trim() !== '') {
          if (q.source === 'noleggio') {
            resList = resList.filter((c: any) => c.source === 'noleggio');
          } else if (q.source === 'vendita') {
            resList = resList.filter((c: any) => c.source !== 'noleggio');
          } else {
            resList = resList.filter((c: any) => c.source === q.source);
          }
        }
        if (q.max_km && String(q.max_km).trim() !== '') {
          const maxKmVal = Number(q.max_km);
          if (!isNaN(maxKmVal) && maxKmVal > 0) {
            resList = resList.filter((c: any) => c.km <= maxKmVal);
          }
        }
        if (q.regione && q.regione !== 'all' && q.regione.trim() !== '') {
          resList = resList.filter((c: any) => c.regione === q.regione);
        }
        if (q.provincia && q.provincia !== 'all' && q.provincia.trim() !== '') {
          resList = resList.filter((c: any) => c.provincia === q.provincia);
        }

        if (q.search && String(q.search).trim() !== '') {
          const s = String(q.search).toLowerCase().trim();
          const words = s.split(/\s+/).filter(Boolean);
          
          // Smart synonyms expansion for station wagon / sw / familiare
          const isStationWagonQuery = s.includes('station wagon') || s.includes('stationwagon') || s === 'wagon' || s === 'sw' || s.includes('familiare') || s.includes('avant') || s.includes('touring') || s.includes('variant');
          const isAutomaticQuery = s.includes('automatico') || s.includes('cambio automatico') || s.includes('auto');
          const isManualQuery = s.includes('manuale') || s.includes('cambio manuale');

          resList = resList.filter((c: any) => {
            const textToSearch = `${c.marca} ${c.modello} ${c.versione || ''} ${c.descrizione || ''} ${c.cambio || ''} ${c.carburante || ''} ${c.colore || ''}`.toLowerCase();
            
            // We match every word in the search term, supporting non-adjacent keyword matching
            const allWordsMatch = words.every((word) => {
              if (word === 'station' || word === 'wagon' || word === 'sw' || word === 'familiare') {
                if (isStationWagonQuery) {
                  const wagonSynonyms = ['station wagon', 'stationwagon', 'wagon', 'sw', 'avant', 'touring', 'variant', 'estate', 'familiare'];
                  return wagonSynonyms.some(syn => textToSearch.includes(syn));
                }
              }
              if (word === 'automatico' || word === 'automatica' || word === 'cambio') {
                if (isAutomaticQuery) {
                  return c.cambio && (c.cambio.toLowerCase().includes('automatic') || c.cambio.toLowerCase().includes('seq') || c.cambio.toLowerCase().includes('dsg') || c.cambio.toLowerCase().includes('tronic') || c.cambio.toLowerCase().includes('pdk') || c.cambio.toLowerCase().includes('auto'));
                }
              }
              if (word === 'manuale' || word === 'manual') {
                if (isManualQuery) {
                  return c.cambio && c.cambio.toLowerCase().includes('manual');
                }
              }
              return textToSearch.includes(word);
            });

            return allWordsMatch;
          });
        }

        return resList;
      };

      const combinedMock = [...MOCK_LISTINGS, ...(cachedNolecarListings || [])];
      let filtered = applyFiltersToListings(combinedMock, req.query);

      // Smart Relaxation for Mock listings too
      if (filtered.length === 0) {
        if (req.query.max_km) {
          const relaxed = applyFiltersToListings(combinedMock, { ...req.query, max_km: undefined });
          if (relaxed.length > 0) filtered = relaxed;
        }
        if (filtered.length === 0 && req.query.max_price) {
          const relaxed = applyFiltersToListings(combinedMock, { ...req.query, max_km: undefined, max_price: undefined });
          if (relaxed.length > 0) filtered = relaxed;
        }
        if (filtered.length === 0 && (req.query.search || req.query.marca || req.query.modello)) {
          const relaxed = applyFiltersToListings(combinedMock, { search: req.query.search, marca: req.query.marca, modello: req.query.modello });
          if (relaxed.length > 0) filtered = relaxed;
        }
      }

      const limVal = Number(limit || 1000);
      const offVal = Number(offset || 0);
      return res.json(filtered.slice(offVal, offVal + limVal));
    } catch (mockErr) {
      console.error('Fallback mock filtering failed:', mockErr);
      res.json([]);
    }
  });

  // Heuristic Natural Language Parser for Italian queries (used if Gemini API is depleted or unavailable)
  function parseQueryHeuristics(query: string) {
    const s = query.toLowerCase().trim();
    const parsed: any = {
      marca: "",
      modello: "",
      fuel: "",
      min_price: "",
      max_price: "",
      max_km: null,
      search: ""
    };

    // 1. Extract Carburante (Fuel)
    if (s.includes('benzina')) parsed.fuel = 'benzina';
    else if (s.includes('diesel') || s.includes('gasolio')) parsed.fuel = 'diesel';
    else if (s.includes('gpl')) parsed.fuel = 'gpl';
    else if (s.includes('metano')) parsed.fuel = 'metano';
    else if (s.includes('elettric')) parsed.fuel = 'elettrica';
    else if (s.includes('ibrid')) parsed.fuel = 'ibrida';

    // 2. Extract Common Brands & Models
    const brands = ['fiat', 'ford', 'bmw', 'opel', 'volkswagen', 'vw', 'audi', 'mercedes', 'toyota', 'peugeot', 'renault', 'citroen', 'jeep', 'alfa romeo', 'alfa', 'lancia', 'ferrari', 'tesla', 'nissan', 'hyundai', 'kia'];
    for (const brand of brands) {
      if (s.includes(brand)) {
        parsed.marca = brand.charAt(0).toUpperCase() + brand.slice(1);
        if (brand === 'vw') parsed.marca = 'Volkswagen';
        if (brand === 'alfa') parsed.marca = 'Alfa Romeo';
        break;
      }
    }

    const models = ['panda', 'focus', 'corsa', 'golf', '500', 'punto', 'clio', 'polo', 'astra', 'fiesta', 'roma', 'sf90', 'ypsilon'];
    for (const model of models) {
      if (s.includes(model)) {
        parsed.modello = model.charAt(0).toUpperCase() + model.slice(1);
        break;
      }
    }

    // 3. Extract KM
    // Match patterns like "100000 km", "100.000 km", "100 mila km", "fino a 100000", "100k km"
    const kmRegexes = [
      /(\d+[\s.]?\d*)\s*(?:mila|k)?\s*(?:km|chilometri|chilometro|mila km)/i,
      /(?:fino a|massimo|max)\s+(\d+[\s.]?\d*)\s*(?:mila|k)?\s*(?:km|chilometri)/i
    ];

    let kmMatched = false;
    for (const rx of kmRegexes) {
      const match = s.match(rx);
      if (match) {
        let valStr = match[1].replace(/[\s.]/g, '');
        let val = parseInt(valStr, 10);
        if (match[0].toLowerCase().includes('mila')) {
          val = val * 1000;
        } else if (match[0].toLowerCase().includes('k') && !match[0].toLowerCase().includes('km')) {
          val = val * 1000;
        }
        if (!isNaN(val) && val > 0) {
          parsed.max_km = val;
          kmMatched = true;
          break;
        }
      }
    }

    // If km was not matched but we find a large number followed by or close to "km"
    if (!kmMatched) {
      const fallbackKm = s.match(/(\d+[\s.]?\d*)\s*km/i);
      if (fallbackKm) {
        let val = parseInt(fallbackKm[1].replace(/[\s.]/g, ''), 10);
        if (!isNaN(val)) {
          parsed.max_km = val;
          kmMatched = true;
        }
      }
    }

    // 4. Extract Price
    // Match patterns like "15 mila euro", "15000 euro", "15.000 euro", "da spendere 15 mila", "fino a 15000", "sotto i 15000"
    const priceRegexes = [
      /(?:spendere|prezzo|costo|budget|fino a|sotto i|max|massimo|cifra di|valore|euro|€)\s*(?:di|a|da)?\s*(\d+[\s.]?\d*)\s*(?:mila|k)?/i,
      /(\d+[\s.]?\d*)\s*(?:mila|k)?\s*(?:euro|€)/i
    ];

    for (const rx of priceRegexes) {
      const match = s.match(rx);
      if (match) {
        let valStr = match[1].replace(/[\s.]/g, '');
        let val = parseInt(valStr, 10);
        
        const checkMila = match[0].toLowerCase().includes('mila') || s.slice(match.index!, match.index! + match[0].length + 15).toLowerCase().includes('mila');
        if (checkMila && val < 1000) {
          val = val * 1000;
        } else if (match[0].toLowerCase().includes('k') && val < 1000) {
          val = val * 1000;
        }

        if (!isNaN(val) && val > 0) {
          if (parsed.max_km && val === parsed.max_km) {
            // skip as duplicate of km
          } else {
            parsed.max_price = String(val);
            break;
          }
        }
      }
    }

    // Fallback heuristic check if nothing was matched for price/km
    if (!parsed.max_price) {
      const numbers = s.match(/\b\d+[\s.]?\d*\b/g);
      if (numbers) {
        for (const numStr of numbers) {
          const val = parseInt(numStr.replace(/[\s.]/g, ''), 10);
          if (isNaN(val) || val <= 0) continue;

          if (parsed.max_km && val === parsed.max_km) continue;

          const idx = s.indexOf(numStr);
          const surrounding = s.slice(Math.max(0, idx - 10), Math.min(s.length, idx + numStr.length + 15));
          if (surrounding.includes('euro') || surrounding.includes('€') || surrounding.includes('mila')) {
            let priceVal = val;
            if (surrounding.includes('mila') && priceVal < 1000) priceVal *= 1000;
            parsed.max_price = String(priceVal);
            break;
          }
        }
      }
    }

    // 5. Search terms / Keywords (e.g., station wagon, automatico, neopatentati)
    const keywords = [];
    if (s.includes('station wagon') || s.includes('stationwagon') || s.includes('familiare') || s.includes('wagon') || s.includes('sw')) {
      keywords.push('station wagon');
    }
    if (s.includes('automatico') || s.includes('automatic')) {
      keywords.push('automatico');
    }
    if (s.includes('neopatentati') || s.includes('neopatentato')) {
      keywords.push('neopatentati');
    }
    if (s.includes('rosso') || s.includes('rossa')) keywords.push('rosso');
    if (s.includes('nero') || s.includes('nera')) keywords.push('nero');
    if (s.includes('bianco') || s.includes('bianca')) keywords.push('bianco');

    if (keywords.length > 0) {
      parsed.search = keywords.join(' ');
    } else {
      parsed.search = query.replace(/(cerco|voglio|trova|una|un|macchina|auto|veicolo|con|fino a|da spendere|euro|km|mila)/gi, '').replace(/\s+/g, ' ').trim();
    }

    return parsed;
  }

  // Robust server-side cleanup for vocal filter results
  function cleanVocalFilters(parsed: any) {
    const isPlaceholder = (val: any) => {
      if (val === null || val === undefined) return true;
      if (typeof val === 'string') {
        const lower = val.toLowerCase().trim();
        return (
          lower === '' ||
          lower === 'null' ||
          lower === 'undefined' ||
          lower === 'qualsiasi' ||
          lower === 'non specificato' ||
          lower === 'non specificata' ||
          lower === 'n/d' ||
          lower === 'nd' ||
          lower === 'tutti' ||
          lower === 'tutte' ||
          lower === 'tutto' ||
          lower === 'all' ||
          lower === 'nessuno' ||
          lower === 'nessuna'
        );
      }
      return false;
    };

    const cleaned: any = {
      marca: parsed.marca && !isPlaceholder(parsed.marca) ? String(parsed.marca).trim() : '',
      modello: parsed.modello && !isPlaceholder(parsed.modello) ? String(parsed.modello).trim() : '',
      fuel: parsed.fuel && !isPlaceholder(parsed.fuel) ? String(parsed.fuel).trim().toLowerCase() : '',
      min_price: parsed.min_price && !isPlaceholder(parsed.min_price) ? String(parsed.min_price).trim() : '',
      max_price: parsed.max_price && !isPlaceholder(parsed.max_price) ? String(parsed.max_price).trim() : '',
      max_km: 250000,
      search: ''
    };

    if (parsed.max_km !== null && parsed.max_km !== undefined) {
      const parsedKm = Number(parsed.max_km);
      if (!isNaN(parsedKm) && parsedKm > 0 && parsedKm < 999999) {
        cleaned.max_km = parsedKm;
      }
    }

    let cleanSearch = parsed.search && !isPlaceholder(parsed.search) ? String(parsed.search).toLowerCase() : '';
    if (cleanSearch) {
      // Strip common conversational filler words in Italian
      cleanSearch = cleanSearch
        .replace(/\b(cerco|voglio|vorrei|trova|trovami|cercando|desidero|macchina|auto|veicolo|vettura|un|una|uno|con|da|di|per|che|il|la|i|gli|le|su|sul|sulla|a|ad|in|dentro|anche|con|senza|massimo|massima|minimo|minima|fino|sotto|sopra|euro|€|km|chilometri|chilometro|mila|k)\b/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      
      // Remove brand and model from search if they are already extracted
      if (cleaned.marca) {
        const brandLower = cleaned.marca.toLowerCase();
        cleanSearch = cleanSearch.replace(new RegExp(`\\b${brandLower}\\b`, 'gi'), '').trim();
      }
      if (cleaned.modello) {
        const modelLower = cleaned.modello.toLowerCase();
        cleanSearch = cleanSearch.replace(new RegExp(`\\b${modelLower}\\b`, 'gi'), '').trim();
      }
      
      cleaned.search = cleanSearch.replace(/\s+/g, ' ').trim();
    }

    return cleaned;
  }

  // Vocal Assistant Natural Language Search Endpoint (Chiedi a Guido AI)
  app.post('/api/search/vocal', async (req, res) => {
    const { query, history, activeFilters } = req.body;
    if (!query || typeof query !== 'string' || query.trim() === '') {
      return res.status(400).json({ error: 'La query vocale non può essere vuota' });
    }

    // Combine available listings to provide a real inventory snapshot to Gemini
    const allCars = [
      ...(cachedListings || []),
      ...MOCK_LISTINGS,
      ...(cachedNolecarListings || [])
    ];
    // Remove duplicates by id
    const uniqueCarsMap = new Map();
    allCars.forEach(car => {
      if (car && car.id && !uniqueCarsMap.has(car.id)) {
        uniqueCarsMap.set(car.id, car);
      }
    });
    const uniqueCars = Array.from(uniqueCarsMap.values()).slice(0, 50);

    // Format a compact inventory snapshot for Gemini
    const inventorySnapshot = uniqueCars.map(car => {
      return `- ID: ${car.id}, Marca: ${car.marca}, Modello: ${car.modello}, Prezzo: €${car.prezzo}, Km: ${car.km}, Carburante: ${car.carburante}, Anno: ${car.anno}, Canale: ${car.source === 'noleggio' ? 'Noleggio NLT' : 'Vendita'}, Dealer: ${car.dealer?.nome || 'N/D'}`;
    }).join('\n');

    // Format history and activeFilters for prompt context
    let historyText = '';
    if (history && Array.isArray(history)) {
      historyText = history.map((msg: any) => {
        const role = msg.sender === 'user' ? 'Utente' : 'Guido AI';
        return `${role}: ${msg.text}`;
      }).join('\n');
    }

    let activeFiltersText = '';
    if (activeFilters) {
      activeFiltersText = JSON.stringify(activeFilters);
    }

    try {
      console.log(`Analyzing query with Guido AI: "${query}"`);
      
      // If no API key is set for Gemini, fall back immediately to prevent delay or errors
      if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'YOUR_GEMINI_API_KEY' || process.env.GEMINI_API_KEY.trim() === '') {
        console.log('Gemini API key is not configured, using high-quality local Italian parser fallback.');
        
        // 1. Initial parse of the current query
        const parsedCurrent = parseQueryHeuristics(query);
        
        // 2. Accumulate filters across conversation state
        let combinedMarca = parsedCurrent.marca || '';
        let combinedModello = parsedCurrent.modello || '';
        let combinedFuel = parsedCurrent.fuel || '';
        let combinedMaxKm = parsedCurrent.max_km || null;
        let combinedMaxPrice = parsedCurrent.max_price || '';
        let combinedMinPrice = parsedCurrent.min_price || '';
        let combinedSearch = parsedCurrent.search || '';

        // Extract prior active filters to preserve context
        if (activeFilters) {
          if (!combinedMarca && activeFilters.marca) combinedMarca = activeFilters.marca;
          if (!combinedModello && activeFilters.modello) combinedModello = activeFilters.modello;
          if (!combinedFuel && activeFilters.fuel) combinedFuel = activeFilters.fuel;
          if (!combinedMaxKm && activeFilters.max_km && activeFilters.max_km !== 250000) combinedMaxKm = activeFilters.max_km;
          if (!combinedMaxPrice && activeFilters.max_price) combinedMaxPrice = activeFilters.max_price;
          if (!combinedMinPrice && activeFilters.min_price) combinedMinPrice = activeFilters.min_price;
          if (!combinedSearch && activeFilters.search) combinedSearch = activeFilters.search;
        }

        // Merge from history of user inputs
        if (history && Array.isArray(history)) {
          history.forEach((msg: any) => {
            if (msg.sender === 'user') {
              const hParsed = parseQueryHeuristics(msg.text);
              if (hParsed.marca && !combinedMarca) combinedMarca = hParsed.marca;
              if (hParsed.modello && !combinedModello) combinedModello = hParsed.modello;
              if (hParsed.fuel && !combinedFuel) combinedFuel = hParsed.fuel;
              if (hParsed.max_km && !combinedMaxKm) combinedMaxKm = hParsed.max_km;
              if (hParsed.max_price && !combinedMaxPrice) combinedMaxPrice = hParsed.max_price;
              if (hParsed.min_price && !combinedMinPrice) combinedMinPrice = hParsed.min_price;
            }
          });
        }

        // 3. Smart contextual parsing based on what was last asked by the assistant
        let lastBotMessage = '';
        if (history && Array.isArray(history)) {
          for (let i = history.length - 1; i >= 0; i--) {
            if (history[i].sender === 'bot') {
              lastBotMessage = history[i].text.toLowerCase();
              break;
            }
          }
        }

        const queryClean = query.toLowerCase();

        if (lastBotMessage) {
          // If assistant asked for KM, try to parse any number in user's response as KM
          if (lastBotMessage.includes('chilometri') || lastBotMessage.includes('chilometraggio') || lastBotMessage.includes('km')) {
            const numMatch = queryClean.match(/\b\d+[\s.]?\d*\b/);
            if (numMatch) {
              let val = parseInt(numMatch[0].replace(/[\s.]/g, ''), 10);
              if (queryClean.includes('mila') && val < 1000) val *= 1000;
              if (!isNaN(val) && val > 0) {
                combinedMaxKm = val;
              }
            }
          }

          // If assistant asked for Anno, try to parse any 4-digit year or range
          if (lastBotMessage.includes('anno') || lastBotMessage.includes('immatricolazione') || lastBotMessage.includes('età')) {
            const yearMatch = queryClean.match(/\b(201\d|202\d)\b/);
            if (yearMatch) {
              const val = parseInt(yearMatch[1], 10);
              if (!isNaN(val)) {
                combinedSearch = combinedSearch ? `${combinedSearch} ${val}` : String(val);
              }
            } else if (queryClean.includes('recente') || queryClean.includes('recenti')) {
              combinedSearch = combinedSearch ? `${combinedSearch} recente` : 'recente';
            }
          }

          // If assistant asked for Fuel, try to parse fuel type
          if (lastBotMessage.includes('alimentazione') || lastBotMessage.includes('carburante')) {
            if (queryClean.includes('benzina')) combinedFuel = 'benzina';
            else if (queryClean.includes('diesel') || queryClean.includes('gasolio')) combinedFuel = 'diesel';
            else if (queryClean.includes('gpl')) combinedFuel = 'gpl';
            else if (queryClean.includes('metano')) combinedFuel = 'metano';
            else if (queryClean.includes('elettric')) combinedFuel = 'elettrica';
            else if (queryClean.includes('ibrid')) combinedFuel = 'ibrida';
          }
        }

        // Try to filter cars in real database that match
        let matchingCars = uniqueCars.filter((car: any) => {
          if (combinedMarca && !car.marca.toLowerCase().includes(combinedMarca.toLowerCase()) && !combinedMarca.toLowerCase().includes(car.marca.toLowerCase())) return false;
          if (combinedModello && !car.modello.toLowerCase().includes(combinedModello.toLowerCase()) && !combinedModello.toLowerCase().includes(car.modello.toLowerCase())) return false;
          if (combinedFuel && car.carburante.toLowerCase() !== combinedFuel.toLowerCase()) return false;
          if (combinedMaxKm && car.km > combinedMaxKm) return false;
          
          if (combinedSearch) {
            const yearMatch = combinedSearch.match(/\b(201\d|202\d)\b/);
            if (yearMatch) {
              const yearVal = parseInt(yearMatch[1], 10);
              if (car.anno < yearVal) return false;
            }
          }
          return true;
        });

        // Fallback matching if zero matches (keep brand and model constraint, ignore km/year/fuel constraints to list options)
        if (matchingCars.length === 0 && (combinedMarca || combinedModello)) {
          matchingCars = uniqueCars.filter((car: any) => {
            if (combinedMarca && !car.marca.toLowerCase().includes(combinedMarca.toLowerCase()) && !combinedMarca.toLowerCase().includes(car.marca.toLowerCase())) return false;
            if (combinedModello && !car.modello.toLowerCase().includes(combinedModello.toLowerCase()) && !combinedModello.toLowerCase().includes(car.modello.toLowerCase())) return false;
            return true;
          });
        }

        // 4. Construct conversational response
        let responseMsg = '';
        if (!combinedMarca && !combinedModello) {
          responseMsg = `Ciao! Sono **Guido**, il tuo consulente virtuale. Che tipo di vettura o quale marca e modello stai cercando oggi? Puoi indicarmi ad esempio un'**Audi Q3** o una **Fiat Panda**!`;
        } else {
          const carTitle = `${combinedMarca} ${combinedModello}`.trim();
          if (!combinedMaxKm) {
            responseMsg = `Splendida scelta, la **${carTitle}** è un'ottima vettura! 

Per poterti mostrare le scelte migliori, **quanti chilometri massimi** dovrebbe avere l'auto?`;
          } else if (!combinedSearch || !combinedSearch.match(/\b(201\d|202\d)\b/)) {
            responseMsg = `Perfetto, considero auto sotto i **${combinedMaxKm.toLocaleString('it-IT')} km**.

E per quanto riguarda l'**anno di immatricolazione**, più o meno di quale anno o da quale anno in poi la preferiresti?`;
          } else if (!combinedFuel) {
            responseMsg = `Ottimo! Ho annotato l'anno della vettura.

Infine, hai preferenze per l'**alimentazione**? Ad esempio Diesel, Benzina, GPL, Ibrida o Elettrica?`;
          } else {
            responseMsg = `Fantastico! Ho raccolto tutte le informazioni per la tua ricerca di una **${carTitle}** alimentata a **${combinedFuel}**, immatricolata di recente e con meno di **${combinedMaxKm.toLocaleString('it-IT')} km**.`;
          }
        }

        // 5. Append the top 3 best matching options directly in the response string
        if (matchingCars.length > 0) {
          const topMatches = matchingCars.slice(0, 3);
          const matchesList = topMatches.map((car: any) => {
            const priceFormatted = car.prezzo.toLocaleString('it-IT');
            const kmFormatted = car.km.toLocaleString('it-IT');
            const srcText = car.source === 'noleggio' ? 'Noleggio NLT' : 'In Vendita';
            return `- **${car.marca} ${car.modello}** (${car.anno})
  Prezzo: **€${priceFormatted}** | Km: **${kmFormatted}** | Alimentazione: **${car.carburante}**
  *Canale: ${srcText} | Dealer: ${car.dealer?.nome || 'N/D'}*`;
          }).join('\n\n');

          responseMsg += `\n\nEcco le migliori scelte disponibili direttamente nel nostro inventario che corrispondono alla tua richiesta:\n\n${matchesList}`;
        } else if (combinedMarca || combinedModello) {
          // Suggest alternatives from the same brand if any
          const brandAlts = uniqueCars.filter((car: any) => car.marca.toLowerCase() === combinedMarca.toLowerCase()).slice(0, 3);
          if (brandAlts.length > 0) {
            const altList = brandAlts.map((car: any) => {
              const priceFormatted = car.prezzo.toLocaleString('it-IT');
              const kmFormatted = car.km.toLocaleString('it-IT');
              const srcText = car.source === 'noleggio' ? 'Noleggio NLT' : 'In Vendita';
              return `- **${car.marca} ${car.modello}** (${car.anno})
  Prezzo: **€${priceFormatted}** | Km: **${kmFormatted}** | Alimentazione: **${car.carburante}**
  *Canale: ${srcText}*`;
            }).join('\n\n');

            responseMsg += `\n\nNon ho attualmente vetture con tutti questi filtri esatti in inventario, ma ecco delle ottime alternative della marca **${combinedMarca}** che ti consiglio di valutare:\n\n${altList}`;
          }
        }

        const cleanedFilters = {
          marca: combinedMarca,
          modello: combinedModello,
          fuel: combinedFuel,
          min_price: combinedMinPrice,
          max_price: combinedMaxPrice,
          max_km: combinedMaxKm || 250000,
          search: combinedSearch
        };

        return res.json({
          response: responseMsg,
          filters: cleanedFilters
        });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: `Ecco il contesto per rispondere all'utente.
Filtri attualmente attivi: ${activeFiltersText || 'Nessuno'}
Storico recente della conversazione:
${historyText || 'Nessuno storico.'}

Richiesta attuale dell'utente: "${query}"`,
        config: {
          systemInstruction: `Sei "Guido AI", il consulente ed esperto di auto amichevole, cordiale e professionale di Motixdrive.
Il tuo compito principale è guidare l'utente alla ricerca dell'auto perfetta attraverso una conversazione fluida, empatica e personalizzata (stile ChatGPT).

Regole di conversazione guidata:
1. Sii estremamente conversazionale ed empatico. Cerca di capire cosa desidera l'utente.
2. Controlla se l'utente ha già fornito o se la ricerca attuale specifica dettagli chiave. Se NON sono ancora specificati o se mancano informazioni utili nello storico e nella richiesta attuale, chiedili cortesemente (es. uno alla volta o combinati) per poter restringere meglio la selezione:
   - "max_km" (Chilometraggio massimo desiderato): Se non specificato, chiedi all'utente se desidera stabilire una soglia massima di chilometri.
   - "anno" (Anno di immatricolazione o età del veicolo): Se non specificato, chiedi se preferisce un'auto di un anno particolare o immatricolata di recente. Se l'utente specifica un anno (es. "dal 2021" o "del 2022"), inserisci questo anno o range come parole chiave (es. "2021", "2022") all'interno del campo dei filtri "search".
   - "fuel" (Alimentazione: benzina, diesel, gpl, metano, elettrica, ibrida): Se non specificato, chiedi se ha preferenze per l'alimentazione del motore.
3. Se l'utente fornisce questi dettagli (o non appena risponde a queste domande nello storico), estrai i valori corretti da applicare come filtri nell'oggetto JSON dei filtri, integrando ed arricchendo i filtri attivi del contesto.
4. Non elencare esplicitamente le schede delle auto reali nel testo "response", perché il server caricherà automaticamente le 3 migliori scelte reali aggiornate in tempo reale direttamente in fondo al tuo messaggio. Concentrati sul dialogare in modo naturale, entusiasta e professionale con l'utente!
5. Se mancano dettagli per affinare i risultati, chiedili cortesemente uno ad uno o in modo discorsivo (ad esempio, per affinare i risultati puoi chiedergli quanti km massimo, di quale anno o che alimentazione desidera). Puoi rassicurarlo che mostrerai le 3 migliori scelte.
6. Parla all'utente con un tono molto cordiale ed amichevole, senza mai menzionare variabili tecniche, JSON, codici ID o istruzioni nei messaggi di risposta.

Ecco l'inventario reale di auto attualmente disponibili in piattaforma:
${inventorySnapshot}

Rispondi rigorosamente in formato JSON valido che rispetti questo schema:
{
  "response": "La tua risposta discorsiva con consigli, domande sui parametri mancanti, e l'elenco delle scelte/auto trovate...",
  "filters": {
    "marca": "...",
    "modello": "...",
    "fuel": "...",
    "min_price": "...",
    "max_price": "...",
    "max_km": null o intero,
    "search": "..."
  }
}`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              response: { type: Type.STRING },
              filters: {
                type: Type.OBJECT,
                properties: {
                  marca: { type: Type.STRING },
                  modello: { type: Type.STRING },
                  fuel: { type: Type.STRING },
                  min_price: { type: Type.STRING },
                  max_price: { type: Type.STRING },
                  max_km: { type: Type.INTEGER },
                  search: { type: Type.STRING }
                },
                required: []
              }
            },
            required: ['response', 'filters']
          }
        }
      });

      const text = response.text;
      if (!text) {
        throw new Error('Nessuna risposta ricevuta da Gemini');
      }

      console.log(`Guido AI raw output: ${text}`);
      const parsed = JSON.parse(text.trim());
      const cleanedFilters = cleanVocalFilters(parsed.filters || {});
      
      // Accumulate filters across Gemini's output, history, and activeFilters
      let combinedMarca = cleanedFilters.marca || '';
      let combinedModello = cleanedFilters.modello || '';
      let combinedFuel = cleanedFilters.fuel || '';
      let combinedMaxKm = cleanedFilters.max_km && cleanedFilters.max_km !== 250000 ? cleanedFilters.max_km : null;
      let combinedMaxPrice = cleanedFilters.max_price || '';
      let combinedMinPrice = cleanedFilters.min_price || '';
      let combinedSearch = cleanedFilters.search || '';

      // Merge from activeFilters to preserve context
      if (activeFilters) {
        if (!combinedMarca && activeFilters.marca) combinedMarca = activeFilters.marca;
        if (!combinedModello && activeFilters.modello) combinedModello = activeFilters.modello;
        if (!combinedFuel && activeFilters.fuel) combinedFuel = activeFilters.fuel;
        if (!combinedMaxKm && activeFilters.max_km && activeFilters.max_km !== 250000) combinedMaxKm = activeFilters.max_km;
        if (!combinedMaxPrice && activeFilters.max_price) combinedMaxPrice = activeFilters.max_price;
        if (!combinedMinPrice && activeFilters.min_price) combinedMinPrice = activeFilters.min_price;
        if (!combinedSearch && activeFilters.search) combinedSearch = activeFilters.search;
      }

      // Merge from history of user inputs to prevent loss of information
      if (history && Array.isArray(history)) {
        history.forEach((msg: any) => {
          if (msg.sender === 'user') {
            const hParsed = parseQueryHeuristics(msg.text);
            if (hParsed.marca && !combinedMarca) combinedMarca = hParsed.marca;
            if (hParsed.modello && !combinedModello) combinedModello = hParsed.modello;
            if (hParsed.fuel && !combinedFuel) combinedFuel = hParsed.fuel;
            if (hParsed.max_km && !combinedMaxKm) combinedMaxKm = hParsed.max_km;
            if (hParsed.max_price && !combinedMaxPrice) combinedMaxPrice = hParsed.max_price;
            if (hParsed.min_price && !combinedMinPrice) combinedMinPrice = hParsed.min_price;
          }
        });
      }

      // Smart contextual parsing based on what was last asked by the assistant
      let lastBotMessage = '';
      if (history && Array.isArray(history)) {
        for (let i = history.length - 1; i >= 0; i--) {
          if (history[i].sender === 'assistant' || history[i].sender === 'bot') {
            lastBotMessage = history[i].text.toLowerCase();
            break;
          }
        }
      }

      const queryClean = query.toLowerCase();

      if (lastBotMessage) {
        // If assistant asked for KM, try to parse any number in user's response as KM
        if (lastBotMessage.includes('chilometri') || lastBotMessage.includes('chilometraggio') || lastBotMessage.includes('km')) {
          const numMatch = queryClean.match(/\b\d+[\s.]?\d*\b/);
          if (numMatch) {
            let val = parseInt(numMatch[0].replace(/[\s.]/g, ''), 10);
            if (queryClean.includes('mila') && val < 1000) val *= 1000;
            if (!isNaN(val) && val > 0) {
              combinedMaxKm = val;
            }
          }
        }

        // If assistant asked for Anno, try to parse any 4-digit year or range
        if (lastBotMessage.includes('anno') || lastBotMessage.includes('immatricolazione') || lastBotMessage.includes('età')) {
          const yearMatch = queryClean.match(/\b(201\d|202\d)\b/);
          if (yearMatch) {
            const val = parseInt(yearMatch[1], 10);
            if (!isNaN(val)) {
              combinedSearch = combinedSearch ? `${combinedSearch} ${val}` : String(val);
            }
          } else if (queryClean.includes('recente') || queryClean.includes('recenti')) {
            combinedSearch = combinedSearch ? `${combinedSearch} recente` : 'recente';
          }
        }

        // If assistant asked for Fuel, try to parse fuel type
        if (lastBotMessage.includes('alimentazione') || lastBotMessage.includes('carburante')) {
          if (queryClean.includes('benzina')) combinedFuel = 'benzina';
          else if (queryClean.includes('diesel') || queryClean.includes('gasolio')) combinedFuel = 'diesel';
          else if (queryClean.includes('gpl')) combinedFuel = 'gpl';
          else if (queryClean.includes('metano')) combinedFuel = 'metano';
          else if (queryClean.includes('elettric')) combinedFuel = 'elettrica';
          else if (queryClean.includes('ibrid')) combinedFuel = 'ibrida';
        }
      }

      // Try to filter cars in real database that match
      let matchingCars = uniqueCars.filter((car: any) => {
        if (combinedMarca && !car.marca.toLowerCase().includes(combinedMarca.toLowerCase()) && !combinedMarca.toLowerCase().includes(car.marca.toLowerCase())) return false;
        if (combinedModello && !car.modello.toLowerCase().includes(combinedModello.toLowerCase()) && !combinedModello.toLowerCase().includes(car.modello.toLowerCase())) return false;
        if (combinedFuel && car.carburante.toLowerCase() !== combinedFuel.toLowerCase()) return false;
        if (combinedMaxKm && car.km > combinedMaxKm) return false;
        
        if (combinedSearch) {
          const yearMatch = combinedSearch.match(/\b(201\d|202\d)\b/);
          if (yearMatch) {
            const yearVal = parseInt(yearMatch[1], 10);
            if (car.anno < yearVal) return false;
          }
        }
        return true;
      });

      // Fallback matching if zero matches (keep brand and model constraint, ignore km/year/fuel constraints to list options)
      if (matchingCars.length === 0 && (combinedMarca || combinedModello)) {
        matchingCars = uniqueCars.filter((car: any) => {
          if (combinedMarca && !car.marca.toLowerCase().includes(combinedMarca.toLowerCase()) && !combinedMarca.toLowerCase().includes(car.marca.toLowerCase())) return false;
          if (combinedModello && !car.modello.toLowerCase().includes(combinedModello.toLowerCase()) && !combinedModello.toLowerCase().includes(car.modello.toLowerCase())) return false;
          return true;
        });
      }

      let responseMsg = parsed.response || 'Ecco i risultati per la tua ricerca.';

      // Append top 3 matches directly in the response text
      if (matchingCars.length > 0) {
        const topMatches = matchingCars.slice(0, 3);
        const matchesList = topMatches.map((car: any) => {
          const priceFormatted = car.prezzo.toLocaleString('it-IT');
          const kmFormatted = car.km.toLocaleString('it-IT');
          const srcText = car.source === 'noleggio' ? 'Noleggio NLT' : 'In Vendita';
          return `- **${car.marca} ${car.modello}** (${car.anno})
  Prezzo: **€${priceFormatted}** | Km: **${kmFormatted}** | Alimentazione: **${car.carburante}**
  *Canale: ${srcText} | Dealer: ${car.dealer?.nome || 'N/D'}*`;
        }).join('\n\n');

        responseMsg += `\n\nEcco le migliori scelte disponibili direttamente nel nostro inventario che corrispondono alla tua richiesta:\n\n${matchesList}`;
      } else if (combinedMarca || combinedModello) {
        // Suggest alternatives from the same brand if any
        const brandAlts = uniqueCars.filter((car: any) => car.marca.toLowerCase() === combinedMarca.toLowerCase()).slice(0, 3);
        if (brandAlts.length > 0) {
          const altList = brandAlts.map((car: any) => {
            const priceFormatted = car.prezzo.toLocaleString('it-IT');
            const kmFormatted = car.km.toLocaleString('it-IT');
            const srcText = car.source === 'noleggio' ? 'Noleggio NLT' : 'In Vendita';
            return `- **${car.marca} ${car.modello}** (${car.anno})
  Prezzo: **€${priceFormatted}** | Km: **${kmFormatted}** | Alimentazione: **${car.carburante}**
  *Canale: ${srcText}*`;
          }).join('\n\n');

          responseMsg += `\n\nNon ho attualmente vetture con tutti questi filtri esatti in inventario, ma ecco delle ottime alternative della marca **${combinedMarca}** che ti consiglio di valutare:\n\n${altList}`;
        }
      }

      const finalFilters = {
        marca: combinedMarca,
        modello: combinedModello,
        fuel: combinedFuel,
        min_price: combinedMinPrice,
        max_price: combinedMaxPrice,
        max_km: combinedMaxKm || 250000,
        search: combinedSearch
      };

      res.json({
        response: responseMsg,
        filters: finalFilters
      });
    } catch (err: any) {
      console.error('Errore nell\'analisi della query con Guido AI, falling back to heuristics:', err);
      try {
        const parsedFilters = parseQueryHeuristics(query);
        const cleaned = cleanVocalFilters(parsedFilters);
        res.json({
          response: `Ciao! Ho analizzato la tua richiesta per "${query}" ed ho impostato i filtri adatti per te nel feed delle auto.`,
          filters: cleaned
        });
      } catch (fallbackErr: any) {
        console.error('Heuristic parser also failed:', fallbackErr);
        res.status(500).json({ error: 'Errore nell\'elaborazione della query', details: err.message });
      }
    }
  });

  // Dettaglio veicolo proxy or fallback
  app.get('/api/listing/:id', async (req, res) => {
    const { id } = req.params;

    // 1. Check Nolecar cache first
    try {
      const now = Date.now();
      if (!cachedNolecarListings || (now - nolecarCacheTimestamp > CACHE_DURATION)) {
        cachedNolecarListings = await fetchNolecarListings();
        nolecarCacheTimestamp = now;
      }
      const nltCar = cachedNolecarListings.find(c => c.id === id);
      if (nltCar) {
        return res.json(nltCar);
      }
    } catch (nltErr) {
      console.error('Error checking Nolecar listings cache:', nltErr);
    }

    // 2. Check Supabase cached listings
    if (cachedListings) {
      const match = cachedListings.find(c => c.id === id);
      if (match) {
        return res.json(match);
      }
    }

    // 3. Fallback to upstream proxy or MOCK_LISTINGS lookup
    const apiKey = getApiKey();

    if (apiKey) {
      try {
        const url = `${API_BASE_URL}/listing/${id}`;
        console.log(`Proxying single listing request: ${url}`);
        const response = await fetch(url, {
          headers: {
            'x-api-key': apiKey,
          },
        });

        if (response.ok) {
          const item = await response.json();
          // Normalize format
          const brand = item.marca || item.brand || 'Auto';
          const model = item.modello || item.model || 'Generica';
          const price = Number(item.prezzo || item.price || 0);
          const km = Number(item.km || item.mileage || 0);
          const carFuel = item.carburante || item.fuel || 'Benzina';
          const year = Number(item.anno || item.year || 2023);
          const loc = item.location || 'Italia';
          const description = item.descrizione || item.description || '';
          const itemSource = item.source || (id.startsWith('d-') ? 'dealer' : 'stock_italia');

          const dealerData = item.dealer || {};
          const itemDealerId = dealerData.id || item.dealerId || 'dealer-default';
          const dealer = {
            id: itemDealerId,
            nome: dealerData.nome || dealerData.name || item.dealerName || 'Dealer Partner',
            logo: dealerData.logo || item.dealerLogo || 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?auto=format&fit=crop&q=80&w=150',
            telefono: dealerData.telefono || dealerData.phone || item.dealerPhone || '+39 02 000000',
            valutazione: Number(dealerData.valutazione || dealerData.rating || 4.5),
            recensioni: Number(dealerData.recensioni || dealerData.reviewCount || 15),
            indirizzo: dealerData.indirizzo || dealerData.address || 'Italia',
          };

          let imgs: string[] = [];
          const rawImages = item.immagini || item.images || item.image;
          if (Array.isArray(rawImages)) {
            rawImages.forEach((img: any) => {
              if (typeof img === 'string') {
                if (img.includes(',')) {
                  imgs.push(...img.split(',').map((s: string) => s.trim()).filter(Boolean));
                } else {
                  imgs.push(img.trim());
                }
              }
            });
          } else if (typeof rawImages === 'string') {
            if (rawImages.includes(',')) {
              imgs = rawImages.split(',').map((s: string) => s.trim()).filter(Boolean);
            } else {
              imgs = [rawImages.trim()];
            }
          }
          if (imgs.length === 0) {
            imgs = ['https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&q=80&w=800'];
          }

          return res.json({
            id,
            marca: brand,
            modello: model,
            prezzo: price,
            km,
            carburante: carFuel,
            anno: year,
            location: loc,
            immagini: imgs,
            descrizione: description,
            source: itemSource,
            dealer,
            likesCount: Number(item.likesCount || Math.floor(Math.random() * 500) + 50),
            comments: Array.isArray(item.comments) ? item.comments : [],
            versione: item.versione || '',
            cambio: item.cambio || 'Automatico',
            colore: item.colore || 'N/D',
            tipo_veicolo: item.tipo_veicolo || 'Usato',
            monthly: item.monthly || 0,
            prezzo_b2b: item.prezzo_b2b || 0,
            markup: item.markup || 0,
          });
        }
      } catch (err) {
        console.error('Error fetching single listing from upstream:', err);
      }
    }

    res.status(404).json({ error: 'Listing not found' });
  });

  // Dati pubblici del dealer proxy or fallback
  app.get('/api/dealer/:dealerId', async (req, res) => {
    const { dealerId } = req.params;

    if (dealerId && dealerId.startsWith('nlt-')) {
      const provider = dealerId.replace('nlt-', '');
      const providerCapitalized = provider.charAt(0).toUpperCase() + provider.slice(1);
      return res.json({
        id: dealerId,
        nome: `Noleggio ${providerCapitalized}`,
        logo: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?auto=format&fit=crop&q=80&w=150',
        telefono: '+39 02 8295 8624',
        valutazione: 4.8,
        recensioni: 240,
        indirizzo: 'Milano, Italia'
      });
    }

    const apiKey = getApiKey();

    if (apiKey) {
      try {
        const url = `${API_BASE_URL}/dealer/${dealerId}`;
        console.log(`Proxying dealer request: ${url}`);
        const response = await fetch(url, {
          headers: {
            'x-api-key': apiKey,
          },
        });

        if (response.ok) {
          const data = await response.json();
          return res.json(data);
        }
      } catch (err) {
        console.error('Error fetching dealer from upstream, using mock:', err);
      }
    }

    // Local lookup
    const localDealer = MOCK_DEALERS[dealerId] || MOCK_DEALERS['dealer-1'];
    res.json(localDealer);
  });

  // --- DATABASE & USER AUTHENTICATION SYSTEM ---
  const DB_FILE = path.join(process.cwd(), 'users_db.json');

  const defaultStats = {
    totalViews: 412,
    dealerPageClicks: 84,
    callsStarted: 19,
    whatsappStarted: 32,
    leadsSent: 11,
    anonymousVisits: 148,
    registeredVisits: 37,
    totalPlatformSeconds: 43200, // 12 hours in seconds
    platformSessionCount: 185, // 185 sessions
    totalFeedSeconds: 22100,
    totalFeedCount: 412,
    feedItemStayStats: {
      "Fiat 500 Hybrid": { totalSeconds: 840, viewCount: 62 },
      "Alfa Romeo Tonale": { totalSeconds: 1210, viewCount: 48 },
      "Jeep Renegade 1.6": { totalSeconds: 980, viewCount: 35 },
      "Audi A3 Sportback": { totalSeconds: 1540, viewCount: 55 },
      "BMW Serie 1": { totalSeconds: 1120, viewCount: 40 }
    }
  };

  function readDB() {
    try {
      if (!fs.existsSync(DB_FILE)) {
        const seedData = {
          users: {
            'admin-1': {
              id: 'admin-1',
              email: 'soundworks2005@gmail.com',
              password: 'admin',
              nome: 'Amministratore Motix',
              telefono: '+39 02 1234567',
              concessionaria: 'Motix Concessionaria',
              role: 'admin',
              favorites: [],
              followedDealers: [],
              comparisons: []
            },
            'user-1': {
              id: 'user-1',
              email: 'demo@motix.it',
              password: 'demo',
              nome: 'Demo Venditore',
              telefono: '+39 345 6789012',
              concessionaria: 'Demo Car Group',
              role: 'user',
              favorites: [],
              followedDealers: [],
              comparisons: []
            }
          },
          viewStats: { ...defaultStats }
        };
        fs.writeFileSync(DB_FILE, JSON.stringify(seedData, null, 2), 'utf-8');
        return seedData;
      }
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      const data = JSON.parse(content);
      
      // Ensure viewStats is fully initialized with all required fields
      if (!data.viewStats) {
        data.viewStats = { ...defaultStats };
      } else {
        // Merge in any missing metrics with defaults
        data.viewStats = {
          ...defaultStats,
          ...data.viewStats,
          feedItemStayStats: {
            ...defaultStats.feedItemStayStats,
            ...(data.viewStats.feedItemStayStats || {})
          }
        };
      }
      if (!data.leads) {
        data.leads = [];
      }
      if (!data.comments) {
        data.comments = [];
      }
      if (!data.nltLeads) {
        data.nltLeads = [];
      }
      return data;
    } catch (err) {
      console.error('Error reading user DB:', err);
      return { 
        users: {}, 
        viewStats: { ...defaultStats } 
      };
    }
  }

  function writeDB(data: any) {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Error writing user DB:', err);
    }
  }

  // Register API
  app.post('/api/auth/register', (req, res) => {
    const { email, password, nome, telefono, concessionaria, role } = req.body;
    if (!email || !password || !nome) {
      return res.status(400).json({ error: 'Campi obbligatori mancanti (email, password, nome)' });
    }

    const dbData = readDB();
    const emailNormalized = email.toLowerCase().trim();

    // Check if user already exists
    const exists = Object.values(dbData.users).some((u: any) => u.email.toLowerCase() === emailNormalized);
    if (exists) {
      return res.status(400).json({ error: 'Un utente con questa email esiste già' });
    }

    const userId = `u-${Date.now()}`;
    const newUser = {
      id: userId,
      email: emailNormalized,
      password,
      nome: nome.trim(),
      telefono: (telefono || '').trim(),
      concessionaria: (concessionaria || '').trim(),
      role: role === 'admin' ? 'admin' : 'user',
      favorites: [],
      followedDealers: [],
      comparisons: []
    };

    dbData.users[userId] = newUser;
    writeDB(dbData);

    const { password: _, ...userWithoutPassword } = newUser;
    res.status(201).json(userWithoutPassword);
  });

  // Login API
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email e password richieste' });
    }

    const dbData = readDB();
    const emailNormalized = email.toLowerCase().trim();

    const user: any = Object.values(dbData.users).find(
      (u: any) => u.email.toLowerCase() === emailNormalized && u.password === password
    );

    if (!user) {
      return res.status(401).json({ error: 'Credenziali non valide o password errata' });
    }

    const { password: _, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  });

  // Update Profile API
  app.post('/api/auth/update-profile', (req, res) => {
    const { userId, nome, telefono, concessionaria, role } = req.body;
    if (!userId) {
      return res.status(400).json({ error: 'User ID richiesto' });
    }

    const dbData = readDB();
    if (!dbData.users[userId]) {
      return res.status(404).json({ error: 'Utente non trovato' });
    }

    const user = dbData.users[userId];
    if (nome) user.nome = nome.trim();
    if (telefono !== undefined) user.telefono = telefono.trim();
    if (concessionaria !== undefined) user.concessionaria = concessionaria.trim();
    if (role === 'admin' || role === 'user') user.role = role;

    writeDB(dbData);

    const { password: _, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  });

  // Sync favorites/followed/comparisons API
  app.post('/api/user/sync', (req, res) => {
    const { userId, favorites, followedDealers, comparisons } = req.body;
    if (!userId) {
      return res.status(400).json({ error: 'User ID richiesto' });
    }

    const dbData = readDB();
    if (!dbData.users[userId]) {
      return res.status(404).json({ error: 'Utente non trovato' });
    }

    const user = dbData.users[userId];
    if (Array.isArray(favorites)) user.favorites = favorites;
    if (Array.isArray(followedDealers)) user.followedDealers = followedDealers;
    if (Array.isArray(comparisons)) user.comparisons = comparisons;

    writeDB(dbData);
    res.json({ success: true, user: { id: user.id, email: user.email, nome: user.nome, favorites: user.favorites, followedDealers: user.followedDealers, comparisons: user.comparisons } });
  });

  // Increment view/click statistic metric
  app.post('/api/stats/increment', (req, res) => {
    const { metric } = req.body;
    const allowedMetrics = [
      'totalViews', 
      'dealerPageClicks', 
      'callsStarted', 
      'whatsappStarted', 
      'leadsSent',
      'anonymousVisits',
      'registeredVisits'
    ];
    if (!metric || !allowedMetrics.includes(metric)) {
      return res.status(400).json({ error: 'Metrica non valida' });
    }

    const dbData = readDB();
    if (!dbData.viewStats) {
      dbData.viewStats = { ...defaultStats };
    }
    dbData.viewStats[metric] = (dbData.viewStats[metric] || 0) + 1;

    // Increment session count on visits
    if (metric === 'anonymousVisits' || metric === 'registeredVisits') {
      dbData.viewStats.platformSessionCount = (dbData.viewStats.platformSessionCount || 0) + 1;
    }

    writeDB(dbData);
    res.json({ success: true, count: dbData.viewStats[metric] });
  });

  // Track platform stay duration
  app.post('/api/stats/session-duration', (req, res) => {
    const { durationSeconds } = req.body;
    const secs = Number(durationSeconds);
    if (isNaN(secs) || secs <= 0) {
      return res.status(400).json({ error: 'Durata non valida' });
    }

    const dbData = readDB();
    if (!dbData.viewStats) {
      dbData.viewStats = { ...defaultStats };
    }
    dbData.viewStats.totalPlatformSeconds = (dbData.viewStats.totalPlatformSeconds || 0) + secs;
    writeDB(dbData);
    res.json({ success: true, totalPlatformSeconds: dbData.viewStats.totalPlatformSeconds });
  });

  // Track single feed item view duration
  app.post('/api/stats/feed-view-duration', (req, res) => {
    const { carId, durationSeconds, carInfo } = req.body;
    const secs = Number(durationSeconds);
    if (!carInfo || isNaN(secs) || secs <= 0) {
      return res.status(400).json({ error: 'Dati incompleti o non validi' });
    }

    const dbData = readDB();
    if (!dbData.viewStats) {
      dbData.viewStats = { ...defaultStats };
    }
    
    // Increment global feed timers
    dbData.viewStats.totalFeedSeconds = (dbData.viewStats.totalFeedSeconds || 0) + secs;
    dbData.viewStats.totalFeedCount = (dbData.viewStats.totalFeedCount || 0) + 1;

    // Increment item-specific timers
    if (!dbData.viewStats.feedItemStayStats) {
      dbData.viewStats.feedItemStayStats = {};
    }
    if (!dbData.viewStats.feedItemStayStats[carInfo]) {
      dbData.viewStats.feedItemStayStats[carInfo] = { totalSeconds: 0, viewCount: 0 };
    }
    dbData.viewStats.feedItemStayStats[carInfo].totalSeconds += secs;
    dbData.viewStats.feedItemStayStats[carInfo].viewCount += 1;

    writeDB(dbData);
    res.json({ success: true });
  });

  // Get Statistics for Admin Panel
  app.get('/api/admin/stats', (req, res) => {
    const dbData = readDB();
    const usersList = Object.values(dbData.users).map(({ password: _, ...u }: any) => u);
    
    const totalUsers = usersList.length;
    const adminUsers = usersList.filter((u: any) => u.role === 'admin').length;
    const regularUsers = totalUsers - adminUsers;

    let totalFavorites = 0;
    let totalFollows = 0;
    usersList.forEach((u: any) => {
      totalFavorites += (u.favorites || []).length;
      totalFollows += (u.followedDealers || []).length;
    });

    // Brand, Fuel, and Model Spaccato breakdown stats from listings
    const listingsList = cachedListings || [];
    const totalCars = listingsList.length;
    
    const fuelCounts: Record<string, number> = {};
    const brandDetails: Record<string, { count: number; totalPrice: number; models: Record<string, { count: number; totalPrice: number }> }> = {};
    
    listingsList.forEach((car: any) => {
      const fuel = car.carburante || 'Altro';
      const brand = car.marca || 'Altro';
      const model = car.modello || 'Altro';
      const price = Number(car.prezzo) || 0;
      
      // Fuel distribution
      fuelCounts[fuel] = (fuelCounts[fuel] || 0) + 1;
      
      // Brand & Model breakdown
      if (!brandDetails[brand]) {
        brandDetails[brand] = { count: 0, totalPrice: 0, models: {} };
      }
      brandDetails[brand].count++;
      brandDetails[brand].totalPrice += price;
      
      if (!brandDetails[brand].models[model]) {
        brandDetails[brand].models[model] = { count: 0, totalPrice: 0 };
      }
      brandDetails[brand].models[model].count++;
      brandDetails[brand].models[model].totalPrice += price;
    });

    const brandStatsList = Object.entries(brandDetails).map(([brand, data]) => {
      const modelsList = Object.entries(data.models).map(([model, mData]) => ({
        model,
        count: mData.count,
        avgPrice: mData.count > 0 ? Math.round(mData.totalPrice / mData.count) : 0
      })).sort((a, b) => b.count - a.count);

      return {
        brand,
        count: data.count,
        avgPrice: data.count > 0 ? Math.round(data.totalPrice / data.count) : 0,
        models: modelsList
      };
    }).sort((a, b) => b.count - a.count);

    res.json({
      totalUsers,
      adminUsers,
      regularUsers,
      totalFavorites,
      totalFollows,
      totalCars,
      brandStatsList,
      viewStats: dbData.viewStats || { ...defaultStats },
      users: usersList,
      fuelStats: fuelCounts
    });
  });

  // GET /api/export/leads - Export contact forms per dealer to external CRM
  app.get('/api/export/leads', (req, res) => {
    const { dealerId } = req.query;
    const dbData = readDB();
    let leads = dbData.leads || [];

    if (dealerId) {
      leads = leads.filter((l: any) => String(l.dealerId) === String(dealerId));
    }

    res.json({
      success: true,
      count: leads.length,
      data: leads
    });
  });

  // GET /api/export/comments - Export comments per dealer
  app.get('/api/export/comments', (req, res) => {
    const { dealerId } = req.query;
    const dbData = readDB();
    let comments = dbData.comments || [];

    if (dealerId) {
      const combined = [...(cachedListings || []), ...MOCK_LISTINGS];
      const dealerCarIds = new Set(
        combined.filter((car: any) => String(car.dealer?.id) === String(dealerId)).map((car: any) => car.id)
      );
      comments = comments.filter((c: any) => dealerCarIds.has(c.carId));
    }

    res.json({
      success: true,
      count: comments.length,
      data: comments
    });
  });

  // GET /api/export/nlt-leads - Export NLT contact forms with configuration (referred to MotixDrive)
  app.get('/api/export/nlt-leads', (req, res) => {
    const dbData = readDB();
    const nltLeads = dbData.nltLeads || [];

    res.json({
      success: true,
      count: nltLeads.length,
      data: nltLeads
    });
  });

  // POST /api/leads - Save standard contact form
  app.post('/api/leads', (req, res) => {
    const { name, phone, message, carId, carMarca, carModello, carPrezzo, dealerId, dealerNome, source } = req.body;
    if (!name || !phone) {
      return res.status(400).json({ error: 'Nome e telefono sono obbligatori' });
    }

    const dbData = readDB();
    const newLead = {
      id: `lead-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      name,
      phone,
      message: message || '',
      carId: carId || '',
      carMarca: carMarca || '',
      carModello: carModello || '',
      carPrezzo: Number(carPrezzo) || 0,
      dealerId: dealerId || '',
      dealerNome: dealerNome || '',
      source: source || 'vendita',
      timestamp: new Date().toISOString()
    };

    dbData.leads.push(newLead);
    writeDB(dbData);
    res.status(201).json({ success: true, lead: newLead });
  });

  // POST /api/nlt-leads - Save NLT rental form with configuration
  app.post('/api/nlt-leads', (req, res) => {
    const { name, phone, carId, carMarca, carModello, carPrezzo, configuration, dealerId, dealerNome } = req.body;
    if (!name || !phone) {
      return res.status(400).json({ error: 'Nome e telefono sono obbligatori' });
    }

    const dbData = readDB();
    const newNltLead = {
      id: `nlt-lead-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      name,
      phone,
      carId: carId || '',
      carMarca: carMarca || '',
      carModello: carModello || '',
      carPrezzo: Number(carPrezzo) || 0,
      configuration: configuration || { anticipo: 0, durata: 36, kmAnnui: 15000, canoneCalcolato: 0 },
      dealerId: dealerId || 'motixdrive',
      dealerNome: dealerNome || 'MotixDrive',
      timestamp: new Date().toISOString()
    };

    dbData.nltLeads.push(newNltLead);
    writeDB(dbData);
    res.status(201).json({ success: true, lead: newNltLead });
  });

  // POST /api/comments - Save comment
  app.post('/api/comments', (req, res) => {
    const { carId, carName, username, text } = req.body;
    if (!carId || !text) {
      return res.status(400).json({ error: 'Car ID e testo del commento sono obbligatori' });
    }

    const dbData = readDB();
    const newComment = {
      id: `comment-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      carId,
      carName: carName || '',
      username: username || 'utente_motix',
      text,
      timestamp: new Date().toISOString()
    };

    dbData.comments.push(newComment);
    writeDB(dbData);

    // Update in-memory cached listings comments if cachedListings is active
    if (cachedListings) {
      const match = cachedListings.find((c: any) => c.id === carId);
      if (match) {
        if (!match.comments) match.comments = [];
        match.comments.push({
          id: newComment.id,
          username: newComment.username,
          text: newComment.text,
          timestamp: 'Adesso'
        });
      }
    }

    res.status(201).json({ success: true, comment: newComment });
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      try {
        const dealerId = req.query.dealer as string;
        let html = fs.readFileSync(path.join(distPath, 'index.html'), 'utf-8');

        if (dealerId) {
          const dealerObj = MOCK_DEALERS[dealerId] ||
                            { id: dealerId, nome: 'Concessionaria Partner', logo: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?auto=format&fit=crop&q=80&w=150' };

          if (dealerObj) {
            const ogTags = `
    <title>Parco Auto di ${dealerObj.nome} - MotixDrive</title>
    <meta property="og:title" content="Parco Auto di ${dealerObj.nome} - MotixDrive" />
    <meta property="og:description" content="Sfoglia l'esclusivo stock di auto certificate e offerte di noleggio di ${dealerObj.nome} su MotixDrive." />
    <meta property="og:image" content="${dealerObj.logo}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${req.protocol}://${req.get('host')}${req.originalUrl}" />
            `;
            html = html.replace('<title>Motixdrive Live - Social Automotive Commerce</title>', ogTags);
          }
        }
        res.send(html);
      } catch (err) {
        res.sendFile(path.join(distPath, 'index.html'));
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
