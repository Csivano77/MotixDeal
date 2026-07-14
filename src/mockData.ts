import { CarListing, Dealer } from './types';

export const MOCK_DEALERS: Record<string, Dealer> = {
  'dealer-1': {
    id: 'dealer-1',
    nome: 'AutoLuxe Milano',
    logo: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?auto=format&fit=crop&q=80&w=150',
    telefono: '+39 02 8765432',
    valutazione: 4.9,
    recensioni: 124,
    indirizzo: 'Viale della Liberazione 15, Milano'
  },
  'dealer-2': {
    id: 'dealer-2',
    nome: 'Scuderia Roma',
    logo: 'https://images.unsplash.com/photo-1516841273335-e39b37888115?auto=format&fit=crop&q=80&w=150',
    telefono: '+39 06 9876543',
    valutazione: 4.8,
    recensioni: 98,
    indirizzo: 'Via Veneto 42, Roma'
  },
  'dealer-3': {
    id: 'dealer-3',
    nome: 'GT Performance Torino',
    logo: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=150',
    telefono: '+39 011 5556677',
    valutazione: 4.7,
    recensioni: 64,
    indirizzo: 'Corso Vittorio Emanuele II 101, Torino'
  },
  'dealer-4': {
    id: 'dealer-4',
    nome: 'Stock Italia Premium',
    logo: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&q=80&w=150',
    telefono: '+39 051 1234567',
    valutazione: 4.6,
    recensioni: 250,
    indirizzo: 'Bologna Business Park, Bologna'
  }
};

export const MOCK_LISTINGS: CarListing[] = [
  {
    id: 'd-porsche-911-gt3',
    marca: 'Porsche',
    modello: '911 GT3 RS',
    prezzo: 245000,
    km: 4200,
    carburante: 'Benzina',
    anno: 2024,
    location: 'Milano, IT',
    source: 'dealer',
    immagini: [
      'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&q=80&w=1200',
      'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&q=80&w=1200',
      'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&q=80&w=1200'
    ],
    descrizione: 'Porsche 911 GT3 RS in condizioni pari al nuovo. Pacchetto Weissach, sollevatore asse anteriore, freni carbo-ceramici PCCB, fari LED Matrix neri PDLS Plus. Unico proprietario, garanzia ufficiale Porsche Approved.',
    dealer: MOCK_DEALERS['dealer-1'],
    likesCount: 1420,
    comments: [
      { id: 'c1', username: 'andrea_sportcar', text: 'Un capolavoro assoluto su quattro ruote! 😍', timestamp: '2 ore fa' },
      { id: 'c2', username: 'car_collector_99', text: 'Prezzo impegnativo ma li vale tutti per questa configurazione.', timestamp: '4 ore fa' },
      { id: 'c3', username: 'marcolino_gt3', text: 'Il sound del 4.0 aspirato a 9000 giri è indescrivibile!', timestamp: '1 giorno fa' }
    ]
  },
  {
    id: 'si-tesla-model-s',
    marca: 'Tesla',
    modello: 'Model S Plaid',
    prezzo: 112900,
    km: 18500,
    carburante: 'Elettrica',
    anno: 2023,
    location: 'Roma, IT',
    source: 'stock_italia',
    immagini: [
      'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&q=80&w=1200',
      'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&q=80&w=1200'
    ],
    descrizione: 'Tesla Model S Plaid 1020 CV. Accelerazione 0-100 in 2.1s. Autopilot avanzato, cerchi Arachnid da 21", interni in fibra di carbonio con volante Yoke. Autonomia reale di oltre 550km. Prezzo comprensivo di markup Stock Premium.',
    dealer: MOCK_DEALERS['dealer-4'],
    likesCount: 890,
    comments: [
      { id: 'c4', username: 'electric_future', text: 'La macchina più veloce del pianeta in rettilineo. Impressionante.', timestamp: '3 ore fa' },
      { id: 'c5', username: 'luca_rossi', text: 'Configurazione fantastica con i cerchi neri!', timestamp: '6 ore fa' }
    ]
  },
  {
    id: 'd-bmw-m4',
    marca: 'BMW',
    modello: 'M4 Competition xDrive',
    prezzo: 98500,
    km: 24000,
    carburante: 'Benzina',
    anno: 2023,
    location: 'Torino, IT',
    source: 'dealer',
    immagini: [
      'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&q=80&w=1200',
      'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&q=80&w=1200'
    ],
    descrizione: 'Splendida BMW M4 Competition Coupe xDrive 510 CV. Colore Grigio Dravit metallizzato con interni in pelle merino totale arancione Kyalami. Sedili a guscio in carbonio M, impianto di scarico M Performance, fari Laser.',
    dealer: MOCK_DEALERS['dealer-3'],
    likesCount: 1105,
    comments: [
      { id: 'c6', username: 'bimmer_guy', text: 'Il contrasto grigio/arancione è semplicemente perfetto!', timestamp: '1 ora fa' },
      { id: 'c7', username: 'stefano_m', text: 'Macchina fantastica sia per la pista che per tutti i giorni.', timestamp: '5 ore fa' }
    ]
  },
  {
    id: 'd-audi-rs6',
    marca: 'Audi',
    modello: 'RS6 Avant performance',
    prezzo: 148000,
    km: 15200,
    carburante: 'Ibrida',
    anno: 2023,
    location: 'Milano, IT',
    source: 'dealer',
    immagini: [
      'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?auto=format&fit=crop&q=80&w=1200',
      'https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?auto=format&fit=crop&q=80&w=1200'
    ],
    descrizione: 'Audi RS6 Avant performance 630 CV. Colore Grigio Nardo con pacchetto estetico carbonio lucido. Cerchi in lega da 22" Audi Sport, scarico sportivo RS, asse posteriore sterzante, impianto audio Bang & Olufsen 3D.',
    dealer: MOCK_DEALERS['dealer-1'],
    likesCount: 2310,
    comments: [
      { id: 'c8', username: 'familiare_da_pista', text: 'La station wagon definitiva. Nardo Grey è una garanzia.', timestamp: '10 min fa' },
      { id: 'c9', username: 'giulia_rs', text: 'Il sound del V8 biturbo mette i brividi.', timestamp: '2 ore fa' }
    ]
  },
  {
    id: 'si-mercedes-amg',
    marca: 'Mercedes-Benz',
    modello: 'AMG GT 63 S E-Performance',
    prezzo: 189000,
    km: 9800,
    carburante: 'Ibrida',
    anno: 2023,
    location: 'Roma, IT',
    source: 'stock_italia',
    immagini: [
      'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&q=80&w=1200',
      'https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&q=80&w=1200'
    ],
    descrizione: 'Mercedes-AMG GT 4 porte 63 S E-Performance. Motore ibrido da 843 CV complessivi. Trazione integrale 4MATIC+, sospensioni AMG Ride Control+, freni ceramici ad alte prestazioni AMG, interni Exclusive in pelle nappa.',
    dealer: MOCK_DEALERS['dealer-2'],
    likesCount: 1540,
    comments: [
      { id: 'c10', username: 'amg_beast', text: '843 cavalli... un vero mostro di potenza tecnologica.', timestamp: '30 min fa' },
      { id: 'c11', username: 'matteo_roma', text: 'Lusso estremo e prestazioni da supercar.', timestamp: '1 giorno fa' }
    ]
  },
  {
    id: 'd-ferrari-roma',
    marca: 'Ferrari',
    modello: 'Roma 3.9 V8',
    prezzo: 215000,
    km: 5600,
    carburante: 'Benzina',
    anno: 2022,
    location: 'Roma, IT',
    source: 'dealer',
    immagini: [
      'https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&q=80&w=1200',
      'https://images.unsplash.com/photo-1627454820516-dc767bcb4d3e?auto=format&fit=crop&q=80&w=1200'
    ],
    descrizione: 'Ferrari Roma V8 620 CV in colore Rosso Corsa con interni in pelle totale nera e cuciture rosse. Cerchi forgiati da 20", fari Full LED Matrix, display passeggero, sensori di parcheggio e retrocamera.',
    dealer: MOCK_DEALERS['dealer-2'],
    likesCount: 3120,
    comments: [
      { id: 'c12', username: 'cavallino_fan', text: 'La Ferrari più elegante degli ultimi venti anni! Bella da togliere il fiato.', timestamp: '5 min fa' },
      { id: 'c13', username: 'italy_design', text: 'La "Nuova Dolce Vita" in forma automobilistica.', timestamp: '12 ore fa' }
    ]
  },
  {
    id: 'd-ford-focus-wagon',
    marca: 'Ford',
    modello: 'Focus Active Co-Pilot Wagon',
    prezzo: 12900,
    km: 94000,
    carburante: 'Diesel',
    anno: 2020,
    location: 'Milano (MI), IT',
    source: 'dealer',
    immagini: [
      'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&q=80&w=1200'
    ],
    descrizione: 'Spaziosa Ford Focus Wagon in allestimento Active Co-Pilot. Ideale station wagon per famiglie con consumi irrisori. Cambio automatico a 8 rapporti, navigatore touch, fari full LED, cruise control adattivo, sensori anteriori/posteriori. Unico proprietario, km certificati.',
    dealer: MOCK_DEALERS['dealer-1'],
    likesCount: 423,
    comments: [
      { id: 'c14', username: 'familyman', text: 'La station wagon perfetta per le vacanze, spaziosa e comoda!', timestamp: '2 ore fa' }
    ]
  },
  {
    id: 'si-fiat-panda-gpl',
    marca: 'Fiat',
    modello: 'Panda 1.2 EasyPower',
    prezzo: 8700,
    km: 72000,
    carburante: 'GPL',
    anno: 2019,
    location: 'Roma (RM), IT',
    source: 'stock_italia',
    immagini: [
      'https://images.unsplash.com/photo-1506015391300-4802dc74de2e?auto=format&fit=crop&q=80&w=1200'
    ],
    descrizione: 'Fiat Panda EasyPower con impianto GPL originale della casa. Bassissimi costi di gestione, esente da blocchi del traffico. Perfetta per neopatentati, dotata di climatizzatore, radio Uconnect con bluetooth, modalità City.',
    dealer: MOCK_DEALERS['dealer-4'],
    likesCount: 512,
    comments: [
      { id: 'c15', username: 'citydriver', text: 'Praticissima in città e con il GPL non spendi nulla.', timestamp: '5 ore fa' }
    ]
  }
];
