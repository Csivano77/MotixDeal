export interface Dealer {
  id: string;
  nome: string;
  logo: string;
  telefono: string;
  valutazione: number;
  recensioni: number;
  indirizzo: string;
}

export interface Comment {
  id: string;
  username: string;
  text: string;
  timestamp: string;
}

export interface CarListing {
  id: string;
  marca: string;
  modello: string;
  prezzo: number;
  km: number;
  carburante: string;
  anno: number;
  location: string;
  immagini: string[];
  descrizione?: string;
  source: 'dealer' | 'stock_italia' | 'noleggio';
  dealer: Dealer;
  likesCount: number;
  comments: Comment[];
  versione?: string;
  cambio?: string;
  colore?: string;
  tipo_veicolo?: string;
  monthly?: number;
  prezzo_b2b?: number;
  markup?: number;
  lat?: number;
  lon?: number;
  // NLT specifics
  nlt_duration?: number;
  nlt_deposit?: number;
  nlt_distance?: number;
  nlt_services?: { name: string; slug: string }[];
  nlt_provider?: string;
  nlt_notes?: string;
}

export interface CarFilters {
  marca: string;
  modello: string;
  fuel: string;
  min_price: string;
  max_price: string;
  search: string;
  source: 'all' | 'dealer' | 'stock_italia' | 'noleggio';
  max_km?: number;
  regione?: string;
  provincia?: string;
  vicino_a_me?: boolean;
  limit?: number;
  offset?: number;
  dealerId?: string;
}
