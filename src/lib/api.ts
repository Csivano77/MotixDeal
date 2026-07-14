import { CarListing, Dealer, CarFilters } from '../types';

export async function fetchListings(filters: Partial<CarFilters> = {}): Promise<CarListing[]> {
  const query = new URLSearchParams();
  
  if (filters.marca) query.append('marca', filters.marca);
  if (filters.modello) query.append('modello', filters.modello);
  if (filters.fuel) query.append('fuel', filters.fuel);
  if (filters.min_price) query.append('min_price', filters.min_price);
  if (filters.max_price) query.append('max_price', filters.max_price);
  if (filters.search) query.append('search', filters.search);
  if (filters.source) query.append('source', filters.source);
  if (filters.max_km !== undefined) query.append('max_km', filters.max_km.toString());
  if (filters.regione) query.append('regione', filters.regione);
  if (filters.provincia) query.append('provincia', filters.provincia);
  if (filters.dealerId) query.append('dealerId', filters.dealerId);
  if (filters.limit !== undefined) query.append('limit', filters.limit.toString());
  if (filters.offset !== undefined) query.append('offset', filters.offset.toString());

  const res = await fetch(`/api/listings?${query.toString()}`);
  if (!res.ok) {
    throw new Error('Failed to fetch listings');
  }
  return res.json();
}

export async function fetchListingById(id: string): Promise<CarListing> {
  const res = await fetch(`/api/listing/${id}`);
  if (!res.ok) {
    throw new Error('Failed to fetch listing');
  }
  return res.json();
}

export async function fetchDealerById(dealerId: string): Promise<Dealer> {
  const res = await fetch(`/api/dealer/${dealerId}`);
  if (!res.ok) {
    throw new Error('Failed to fetch dealer');
  }
  return res.json();
}

export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch('/api/health');
    return res.ok;
  } catch {
    return false;
  }
}
