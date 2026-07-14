import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Calendar, Gauge, Fuel, MapPin, Phone, MessageSquare, Shield, Sparkles, Coins, Info, ShieldCheck, Tag, ChevronLeft, ChevronRight, Search, Mail, Send, Check } from 'lucide-react';
import { CarListing } from '../types';

interface ListingDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  listing: CarListing | null;
  onToggleFavorite: () => void;
  isFavorited: boolean;
  showToast: (msg: string) => void;
  isDesktop?: boolean;
  onFilterByDealer?: (dealerId: string) => void;
}

export const ListingDetailDrawer: React.FC<ListingDetailDrawerProps> = ({
  isOpen,
  onClose,
  listing: incomingListing,
  onToggleFavorite,
  isFavorited,
  showToast,
  isDesktop = false,
  onFilterByDealer,
}) => {
  const [activeImgIndex, setActiveImgIndex] = useState(0);
  const [anticipo, setAnticipo] = useState(0);
  const [durata, setDurata] = useState(84);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  // Rental specific states
  const [nltAnticipo, setNltAnticipo] = useState(0);
  const [nltDurata, setNltDurata] = useState(36);
  const [nltKmAnnui, setNltKmAnnui] = useState(15000);
  const [nltNome, setNltNome] = useState('');
  const [nltTelefono, setNltTelefono] = useState('');
  const [nltInviato, setNltInviato] = useState(false);

  // Standard Contact Form states (for Desktop "Contatta Venditore")
  const [isContactFormOpen, setIsContactFormOpen] = useState(false);
  const [cfNome, setCfNome] = useState('');
  const [cfEmail, setCfEmail] = useState('');
  const [cfTelefono, setCfTelefono] = useState('');
  const [cfMessaggio, setCfMessaggio] = useState('');
  const [cfGdpr, setCfGdpr] = useState(true);
  const [cfInviando, setCfInviando] = useState(false);
  const [cfInviato, setCfInviato] = useState(false);

  // Keep a local cached version of listing so that when closed/unset, the exit transition doesn't crash.
  const [localListing, setLocalListing] = useState<CarListing | null>(incomingListing || null);

  useEffect(() => {
    if (incomingListing) {
      setLocalListing(incomingListing);
    }
  }, [incomingListing]);

  const listing = localListing;

  // Reset image index and financing when listing changes or modal reopens
  const listingId = listing?.id;
  useEffect(() => {
    if (!listing) return;
    setActiveImgIndex(0);
    setAnticipo(0);
    setDurata(84);
    setIsLightboxOpen(false);
    setLightboxIndex(0);

    // Dynamic defaults for Rental
    setNltAnticipo(listing?.nlt_deposit || 0);
    setNltDurata(listing?.nlt_duration || 36);
    setNltKmAnnui(listing?.nlt_distance || 15000);
    setNltNome('');
    setNltTelefono('');
    setNltInviato(false);

    // Standard Contact Form defaults
    setIsContactFormOpen(false);
    setCfNome('');
    setCfEmail('');
    setCfTelefono('');
    setCfMessaggio(`Salve, vorrei ricevere maggiori informazioni riguardo al veicolo ${listing.marca} ${listing.modello} al prezzo di € ${listing.prezzo.toLocaleString('it-IT')}. Grazie.`);
    setCfGdpr(true);
    setCfInviando(false);
    setCfInviato(false);
  }, [listingId, isOpen]);

  if (!listing) return null;

  const handleContactFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cfNome.trim()) {
      showToast('Nome e Cognome sono obbligatori');
      return;
    }
    if (!cfEmail.trim()) {
      showToast("L'indirizzo email è obbligatorio");
      return;
    }
    if (!cfTelefono.trim()) {
      showToast('Il numero di telefono è obbligatorio');
      return;
    }
    if (!cfGdpr) {
      showToast('È necessario acconsentire al trattamento dei dati');
      return;
    }

    setCfInviando(true);
    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cfNome,
          phone: cfTelefono,
          message: `${cfMessaggio} (Email: ${cfEmail})`,
          carId: listing.id,
          carMarca: listing.marca,
          carModello: listing.modello,
          carPrezzo: listing.prezzo,
          dealerId: listing.dealer.id,
          dealerNome: listing.dealer.nome,
          source: listing.source || 'vendita'
        })
      });

      if (response.ok) {
        setCfInviato(true);
        showToast('Messaggio inviato e registrato nel CRM!');
        
        // Also increment lead counter on server stats
        fetch('/api/stats/increment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ metric: 'leadsSent' }),
        }).catch(() => {});
        
        setTimeout(() => {
          setIsContactFormOpen(false);
          setCfInviato(false);
        }, 3000);
      } else {
        showToast('Errore durante l\'invio');
      }
    } catch (err) {
      console.error(err);
      showToast('Errore durante l\'invio');
    } finally {
      setCfInviando(false);
    }
  };

  const handleNltSubmit = async () => {
    if (!nltNome.trim() || !nltTelefono.trim()) {
      showToast('Inserisci Nome e Telefono');
      return;
    }
    
    try {
      const response = await fetch('/api/nlt-leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: nltNome,
          phone: nltTelefono,
          carId: listing.id,
          carMarca: listing.marca,
          carModello: listing.modello,
          carPrezzo: listing.prezzo,
          configuration: {
            anticipo: nltAnticipo,
            durata: nltDurata,
            kmAnnui: nltKmAnnui,
            canoneCalcolato: calcolataNltRata
          },
          dealerId: 'motixdrive',
          dealerNome: 'MotixDrive'
        })
      });
      
      if (response.ok) {
        setNltInviato(true);
        showToast('Richiesta NLT inviata con successo!');
        // Also increment lead counter
        fetch('/api/stats/increment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ metric: 'leadsSent' }),
        }).catch(() => {});
      } else {
        showToast('Errore durante l\'invio');
      }
    } catch (err) {
      console.error(err);
      showToast('Errore durante l\'invio');
    }
  };

  const handleCall = (e: React.MouseEvent) => {
    e.stopPropagation();
    window.open(`tel:${listing.dealer.telefono}`, '_blank');
    showToast(`Chiamata avviata verso ${listing.dealer.nome}`);
  };

  const handleWhatsApp = (e: React.MouseEvent) => {
    e.stopPropagation();
    const contactPrice = listing.source === 'noleggio' ? `${listing.prezzo}/mese (Noleggio)` : `€ ${listing.prezzo.toLocaleString('it-IT')}`;
    const message = encodeURIComponent(
      `Ciao! Sono interessato alla ${listing.marca} ${listing.modello} (${listing.anno}) da ${contactPrice}. È ancora disponibile? (Rif. Motixdrive)`
    );
    window.open(`https://wa.me/${listing.dealer.telefono.replace(/\s+/g, '')}?text=${message}`, '_blank');
    showToast('Apertura WhatsApp...');
  };

  const allImages = listing.immagini || [];

  // Touch start and end refs for swipe gestures on main detail image
  const mainTouchStartRef = React.useRef({ x: 0, y: 0 });
  const handleMainTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    mainTouchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };
  const handleMainTouchEnd = (e: React.TouchEvent) => {
    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - mainTouchStartRef.current.x;
    const deltaY = touch.clientY - mainTouchStartRef.current.y;
    if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < -50) {
        // Swipe left -> next image
        setActiveImgIndex((prev) => (prev + 1) % allImages.length);
      } else if (deltaX > 50) {
        // Swipe right -> previous image
        setActiveImgIndex((prev) => (prev - 1 + allImages.length) % allImages.length);
      }
    }
  };

  // Touch handlers for Lightbox swipe
  const lightboxTouchStartRef = React.useRef({ x: 0, y: 0 });
  const handleLightboxTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    lightboxTouchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };
  const handleLightboxTouchEnd = (e: React.TouchEvent) => {
    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - lightboxTouchStartRef.current.x;
    const deltaY = touch.clientY - lightboxTouchStartRef.current.y;
    if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < -50) {
        // Swipe left -> next image
        setLightboxIndex((prev) => (prev + 1) % allImages.length);
      } else if (deltaX > 50) {
        // Swipe right -> previous image
        setLightboxIndex((prev) => (prev - 1 + allImages.length) % allImages.length);
      }
    }
  };

  // Calculate dynamic financing monthly installment
  // Interest rate TAN = 6.95% (annual interest rate)
  const tan = 0.0695;
  const importoFinanziato = Math.max(0, listing.prezzo - anticipo);
  
  let rataMensile = 0;
  if (importoFinanziato > 0) {
    const r = tan / 12; // monthly rate
    const n = durata; // term in months
    rataMensile = Math.round(
      importoFinanziato * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1)
    );
  }

  // Calculate dynamic rental monthly fee (NLT)
  let calcolataNltRata = listing.prezzo;
  if (listing.source === 'noleggio') {
    const baseDuration = listing.nlt_duration || 36;
    const baseDeposit = listing.nlt_deposit || 0;
    const baseDistance = listing.nlt_distance || 15000;

    // Adjust for deposit difference
    const depositDiff = nltAnticipo - baseDeposit;
    calcolataNltRata -= Math.round((depositDiff * 0.025));

    // Adjust for duration difference
    if (nltDurata === 24) {
      calcolataNltRata = calcolataNltRata * 1.12;
    } else if (nltDurata === 48) {
      calcolataNltRata = calcolataNltRata * 0.92;
    }

    // Adjust for annual mileage difference
    if (nltKmAnnui === 10000) {
      calcolataNltRata -= 15;
    } else if (nltKmAnnui === 20000) {
      calcolataNltRata += 20;
    } else if (nltKmAnnui === 25000) {
      calcolataNltRata += 40;
    }

    calcolataNltRata = Math.round(Math.max(120, calcolataNltRata));
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className={`${isDesktop ? 'fixed z-[1000]' : 'absolute z-40'} inset-0 bg-black/75 backdrop-blur-sm`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Drawer container (Light Theme: white background, gray text/borders) */}
          <motion.div
            className={`${
              isDesktop 
                ? 'fixed bottom-5 left-[5%] right-[5%] lg:max-w-none' 
                : 'absolute bottom-0 left-0 right-0 lg:left-4 lg:right-4 lg:max-w-5xl lg:mx-auto'
            } h-[92%] lg:h-[90%] bg-white rounded-t-[32px] lg:rounded-[24px] z-[1001] flex flex-col overflow-hidden border border-neutral-200 text-neutral-900 shadow-2xl`}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 220 }}
            id="autoscout-detail-modal"
          >
            {/* Header Handle / Pull Indicator (mobile only) */}
            <div className="flex justify-center py-3 shrink-0 lg:hidden">
              <div className="w-12 h-1.5 rounded-full bg-neutral-200" />
            </div>

            {/* Title / Header Row */}
            <div className="flex items-center justify-between px-5 lg:px-8 py-4 lg:py-5 border-b border-neutral-100 shrink-0">
              <div className="text-left">
                <span className="text-[10px] lg:text-xs uppercase tracking-widest font-black text-neutral-400">Scheda Tecnica Pro</span>
                <h3 className="text-neutral-900 font-black text-base lg:text-2xl uppercase italic tracking-tighter leading-none mt-1">
                  {listing.marca} <span className="text-neutral-500 font-medium">{listing.modello}</span>
                </h3>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 lg:p-2 rounded-full bg-neutral-50 border border-neutral-200 text-neutral-500 hover:text-neutral-900 transition-all cursor-pointer"
                id="close-detail-modal-btn"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden p-5 lg:p-8 space-y-6 lg:space-y-8 scrollbar-thin scrollbar-thumb-neutral-200 pb-40 lg:pb-52 text-neutral-900">
              
              {/* Top Section Grid (Desktop Split, Mobile Stacked) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start">
                
                {/* Left Column: Image Gallery & Description */}
                <div className="space-y-6 lg:space-y-8">
                  {/* Interactive Image Gallery */}
                  <div className="space-y-2">
                    <div 
                      onClick={() => {
                        setLightboxIndex(activeImgIndex);
                        setIsLightboxOpen(true);
                      }}
                      onTouchStart={handleMainTouchStart}
                      onTouchEnd={handleMainTouchEnd}
                      className="relative w-full aspect-video lg:max-h-[350px] rounded-2xl overflow-hidden bg-black border border-neutral-100 cursor-pointer group shadow-sm"
                    >
                      <img
                        src={allImages[activeImgIndex] || 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&q=80&w=800'}
                        alt={`${listing.marca} ${listing.modello}`}
                        className="w-full h-full object-cover transition-all duration-300 group-hover:scale-102"
                        referrerPolicy="no-referrer"
                      />
                      
                      {/* Floating Prev/Next Buttons on Desktop/Touch */}
                      {allImages.length > 1 && (
                        <>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveImgIndex((prev) => (prev === 0 ? allImages.length - 1 : prev - 1));
                            }}
                            className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white transition-all transform active:scale-90 z-20"
                            title="Immagine precedente"
                          >
                            <ChevronLeft size={20} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveImgIndex((prev) => (prev === allImages.length - 1 ? 0 : prev + 1));
                            }}
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white transition-all transform active:scale-90 z-20"
                            title="Prossima immagine"
                          >
                            <ChevronRight size={20} />
                          </button>
                        </>
                      )}
                      
                      {/* Photo counter badge */}
                      <span className="absolute bottom-3 right-3 bg-black/75 backdrop-blur-md text-white text-[10px] lg:text-xs font-mono px-2.5 py-1 rounded-full border border-white/10">
                        {activeImgIndex + 1} / {allImages.length} Foto
                      </span>

                      {/* Dealer branding overlay */}
                      <span className="absolute top-3 left-3 bg-white/10 backdrop-blur-md text-white text-[8px] lg:text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border border-white/10">
                        {listing.source === 'dealer' ? 'Dealer Partner' : 'Stock Italia'}
                      </span>
                    </div>

                    {/* Horizontal thumbnails scroller */}
                    {allImages.length > 1 && (
                      <div className="flex gap-2 overflow-x-auto py-1 scrollbar-none snap-x pointer-events-auto">
                        {allImages.map((imgUrl, idx) => (
                          <button
                            key={idx}
                            onClick={() => setActiveImgIndex(idx)}
                            className={`relative w-16 lg:w-20 aspect-video rounded-lg overflow-hidden shrink-0 snap-center transition-all border ${
                              idx === activeImgIndex 
                                ? 'border-neutral-900 scale-95 ring-2 ring-neutral-900/10' 
                                : 'border-neutral-200 opacity-60 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={imgUrl}
                              alt=""
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Box Descrizione (Full Description text) */}
                  <div className="space-y-2 lg:space-y-3">
                    <h4 className="text-[10px] lg:text-xs uppercase tracking-widest text-neutral-400 font-black text-left">Descrizione dell'annuncio</h4>
                    <div className="bg-neutral-50 p-4 lg:p-6 rounded-2xl border border-neutral-100 text-left">
                      <p className="text-xs lg:text-base text-neutral-700 leading-relaxed font-sans whitespace-pre-line">
                        {listing.descrizione || `Questo splendido esemplare di ${listing.marca} ${listing.modello} si presenta in condizioni eccellenti ed è stato sottoposto a rigorosi controlli di qualità e sicurezza presso la nostra officina autorizzata. Il veicolo è in pronta consegna e disponibile per qualsiasi prova su strada o controllo tecnico. 

Presso il nostro showroom partner offriamo soluzioni di finanziamento flessibili e tassi agevolati personalizzabili, servizi di estensione della garanzia ufficiale, pacchetti assicurativi e gestione completa delle pratiche di permuta del vostro usato. Contattaci subito per ricevere una consulenza dedicata, chiarire qualsiasi dubbio o prenotare un appuntamento.`}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Right Column: Pricing Highlights & Specifications */}
                <div className="space-y-6 lg:space-y-8">
                  {/* Highlighted Price & Financing Side-by-Side Grid */}
                  <div className="grid grid-cols-2 gap-3 w-full">
                    {/* Prezzo Box */}
                    <div className="bg-neutral-50 border border-neutral-100 p-4 lg:p-5 rounded-2xl text-left flex flex-col justify-between shadow-xs">
                      <div>
                        <span className="text-[9px] lg:text-xs uppercase tracking-widest text-neutral-400 font-bold block font-sans">
                          {listing.source === 'noleggio' ? 'Canone Base (NLT)' : 'Prezzo di Vendita'}
                        </span>
                        <span className="text-2xl lg:text-3xl font-black text-neutral-900 font-mono mt-1.5 block leading-none">
                          € {listing.prezzo.toLocaleString('it-IT')} {listing.source === 'noleggio' && <span className="text-xs lg:text-sm font-bold text-neutral-400">/m</span>}
                        </span>
                      </div>
                      <span className="text-[8px] lg:text-[10px] text-neutral-400 uppercase font-extrabold tracking-wider block mt-2">
                        {listing.source === 'noleggio' ? 'IVA Esclusa' : 'IVA Esposta'}
                      </span>
                    </div>

                    {/* Highlighted Financing or Custom NLT Rate Box */}
                    {listing.source === 'noleggio' ? (
                      <div className="bg-blue-50 border border-blue-200 p-4 lg:p-5 rounded-2xl text-left flex flex-col justify-between relative overflow-hidden shadow-xs">
                        <div className="absolute right-0 top-0 translate-x-1/4 -translate-y-1/4 w-12 h-12 rounded-full bg-blue-400/20 blur-md pointer-events-none" />
                        <div>
                          <span className="text-[9px] lg:text-xs uppercase tracking-widest text-blue-700 font-black block font-sans">Noleggio Attivo</span>
                          <span className="text-xs lg:text-sm text-neutral-500 font-semibold block mt-0.5">Canone Personalizzato:</span>
                        </div>
                        <div className="mt-2.5">
                          <span className="text-2xl lg:text-3xl font-black text-blue-600 font-mono leading-none block">
                            € {calcolataNltRata} <span className="text-[10px] lg:text-xs font-bold text-neutral-500">/ mese</span>
                          </span>
                          <span className="text-[8px] lg:text-[10px] text-neutral-500 uppercase font-extrabold tracking-wider block mt-1">
                            {nltDurata} Mesi • {nltKmAnnui.toLocaleString('it-IT')} km/anno
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-amber-500/10 border border-amber-500/30 p-4 lg:p-5 rounded-2xl text-left flex flex-col justify-between relative overflow-hidden shadow-xs">
                        <div className="absolute right-0 top-0 translate-x-1/4 -translate-y-1/4 w-12 h-12 rounded-full bg-amber-500/10 blur-md pointer-events-none" />
                        <div>
                          <span className="text-[9px] lg:text-xs uppercase tracking-widest text-amber-800 font-black block font-sans">Finanziamento</span>
                          <span className="text-xs lg:text-sm text-amber-700/80 font-semibold block mt-0.5">Rata mensile da:</span>
                        </div>
                        <div className="mt-2.5">
                          <span className="text-2xl lg:text-3xl font-black text-amber-600 font-mono leading-none block">
                            € {rataMensile} <span className="text-[10px] lg:text-xs font-bold text-amber-600/80">/ mese</span>
                          </span>
                          <span className="text-[8px] lg:text-[10px] text-amber-700/80 uppercase font-extrabold tracking-wider block mt-1">
                            {durata} Mesi • Anticipo €{anticipo.toLocaleString('it-IT')}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Expanded Technical Specifications */}
                  <div className="space-y-3">
                    <h4 className="text-[10px] lg:text-xs uppercase tracking-widest text-neutral-400 font-black text-left flex items-center gap-1.5">
                      <Info size={11} className="lg:w-4 lg:h-4" />
                      Dati Principali del Veicolo
                    </h4>
                    
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-neutral-50 p-3 lg:p-4 rounded-xl border border-neutral-100 text-left flex flex-col justify-between shadow-xs">
                        <span className="text-[9px] lg:text-xs text-neutral-400 uppercase tracking-wider font-bold">Marca</span>
                        <span className="text-xs lg:text-base text-neutral-800 font-black uppercase mt-0.5">{listing.marca}</span>
                      </div>

                      <div className="bg-neutral-50 p-3 lg:p-4 rounded-xl border border-neutral-100 text-left flex flex-col justify-between shadow-xs">
                        <span className="text-[9px] lg:text-xs text-neutral-400 uppercase tracking-wider font-bold">Modello</span>
                        <span className="text-xs lg:text-base text-neutral-800 font-black uppercase mt-0.5 truncate">{listing.modello}</span>
                      </div>

                      {listing.versione && (
                        <div className="col-span-2 bg-neutral-50 p-3 lg:p-4 rounded-xl border border-neutral-100 text-left shadow-xs">
                          <span className="text-[9px] lg:text-xs text-neutral-400 uppercase tracking-wider font-bold block">Allestimento / Versione</span>
                          <span className="text-xs lg:text-base text-neutral-800 font-bold uppercase mt-0.5 block leading-tight">{listing.versione}</span>
                        </div>
                      )}

                      <div className="bg-neutral-50 p-3 lg:p-4 rounded-xl border border-neutral-100 text-left shadow-xs">
                        <div className="flex items-center gap-1">
                          <Calendar size={11} className="text-neutral-400 lg:w-4 lg:h-4" />
                          <span className="text-[9px] lg:text-xs text-neutral-400 uppercase tracking-wider font-bold">Immatricolazione</span>
                        </div>
                        <span className="text-xs lg:text-base text-neutral-800 font-mono font-bold block mt-1">{listing.anno}</span>
                      </div>

                      <div className="bg-neutral-50 p-3 lg:p-4 rounded-xl border border-neutral-100 text-left shadow-xs">
                        <div className="flex items-center gap-1">
                          <Gauge size={11} className="text-neutral-400 lg:w-4 lg:h-4" />
                          <span className="text-[9px] lg:text-xs text-neutral-400 uppercase tracking-wider font-bold">Chilometri</span>
                        </div>
                        <span className="text-xs lg:text-base text-neutral-800 font-mono font-bold block mt-1">{listing.km.toLocaleString('it-IT')} km</span>
                      </div>

                      <div className="bg-neutral-50 p-3 lg:p-4 rounded-xl border border-neutral-100 text-left shadow-xs">
                        <div className="flex items-center gap-1">
                          <Fuel size={11} className="text-neutral-400 lg:w-4 lg:h-4" />
                          <span className="text-[9px] lg:text-xs text-neutral-400 uppercase tracking-wider font-bold">Alimentazione</span>
                        </div>
                        <span className="text-xs lg:text-base text-neutral-800 font-bold uppercase block mt-1">
                          {(() => {
                            const f = listing.carburante || '';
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
                        </span>
                      </div>

                      <div className="bg-neutral-50 p-3 lg:p-4 rounded-xl border border-neutral-100 text-left shadow-xs">
                        <span className="text-[9px] lg:text-xs text-neutral-400 uppercase tracking-wider font-bold">Cambio</span>
                        <span className="text-xs lg:text-base text-neutral-800 font-bold uppercase block mt-1">{listing.cambio || 'Automatico'}</span>
                      </div>

                      <div className="bg-neutral-50 p-3 lg:p-4 rounded-xl border border-neutral-100 text-left shadow-xs">
                        <span className="text-[9px] lg:text-xs text-neutral-400 uppercase tracking-wider font-bold">Colore Esterno</span>
                        <span className="text-xs lg:text-base text-neutral-800 font-bold uppercase block mt-1 truncate">{listing.colore || 'Grigio Metallizzato'}</span>
                      </div>

                      <div className="bg-neutral-50 p-3 lg:p-4 rounded-xl border border-neutral-100 text-left shadow-xs">
                        <span className="text-[9px] lg:text-xs text-neutral-400 uppercase tracking-wider font-bold">Tipo di veicolo</span>
                        <span className="text-xs lg:text-base text-neutral-800 font-bold uppercase block mt-1">{listing.tipo_veicolo || 'Usato Garantito'}</span>
                      </div>

                      {/* Engine capacity (cilindrata) & Power (potenza_cv / kw) */}
                      <div className="bg-neutral-50 p-3 lg:p-4 rounded-xl border border-neutral-100 text-left shadow-xs">
                        <span className="text-[9px] lg:text-xs text-neutral-400 uppercase tracking-wider font-bold block">Cilindrata</span>
                        <span className="text-xs lg:text-base text-neutral-800 font-bold uppercase mt-1 block">1.995 cm³</span>
                      </div>

                      <div className="bg-neutral-50 p-3 lg:p-4 rounded-xl border border-neutral-100 text-left shadow-xs">
                        <span className="text-[9px] lg:text-xs text-neutral-400 uppercase tracking-wider font-bold block">Potenza Motore</span>
                        <span className="text-xs lg:text-base text-neutral-800 font-bold uppercase mt-1 block">150 CV / 110 kW</span>
                      </div>

                      <div className="col-span-2 bg-neutral-50 p-3 lg:p-4 rounded-xl border border-neutral-100 text-left flex items-center justify-between shadow-xs">
                        <div>
                          <div className="flex items-center gap-1">
                            <MapPin size={11} className="text-neutral-400 lg:w-4 lg:h-4" />
                            <span className="text-[9px] lg:text-xs text-neutral-400 uppercase tracking-wider font-bold">Sede Concessionaria</span>
                          </div>
                          <span className="text-xs lg:text-base text-neutral-800 font-bold uppercase block mt-1">{listing.location}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

              </div>

              {/* Bottom Section Grid: Finanziamento / NLT (Col 1) & Informazioni Venditore (Col 2) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 pt-6 border-t border-neutral-200">
                
                {/* Column 1: Interactive Financing Simulator Panel or NLT Configurator */}
                <div>
                  {listing.source === 'noleggio' ? (
                    /* NLT rental fee configurator - Light / White Theme */
                    <div className="bg-gradient-to-br from-blue-50/50 via-white to-neutral-50/50 border border-blue-200/60 p-5 lg:p-6 rounded-2xl text-left space-y-4 shadow-sm">
                      <div className="flex items-center justify-between border-b border-blue-100 pb-4 gap-3 flex-wrap">
                        <div className="flex items-center gap-2">
                          <Sparkles size={18} className="text-blue-600 animate-pulse lg:w-5 lg:h-5" />
                          <h4 className="text-[11px] lg:text-sm uppercase tracking-widest text-blue-800 font-black">
                            Configuratore Noleggio Nolecar
                          </h4>
                        </div>
                        <div className="bg-blue-50 px-4 py-2 rounded-xl border border-blue-100">
                          <span className="text-[8px] lg:text-[10px] uppercase tracking-widest text-blue-700 font-black block leading-none">Canone Calcolato</span>
                          <span className="text-xl lg:text-2xl font-black text-blue-600 mt-1 block leading-none font-mono">
                            € {calcolataNltRata} <span className="text-[10px] lg:text-xs font-bold text-neutral-500">/ mese</span>
                          </span>
                          <span className="text-[7px] lg:text-[9px] text-blue-600 font-bold uppercase tracking-tight mt-1 block">
                            IVA Esclusa • Tutto Incluso
                          </span>
                        </div>
                      </div>

                      {/* Anticipo NLT Slider */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-baseline">
                          <span className="text-[10px] lg:text-xs text-neutral-500 font-bold uppercase tracking-wider">Anticipo (Iniziale)</span>
                          <span className="text-sm lg:text-base font-black text-neutral-900 font-mono">
                            € {nltAnticipo.toLocaleString('it-IT')}
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="8000"
                          step="1000"
                          value={nltAnticipo}
                          onChange={(e) => setNltAnticipo(Number(e.target.value))}
                          className="w-full h-1.5 bg-neutral-200 rounded-lg appearance-none cursor-pointer accent-blue-600 focus:outline-none"
                        />
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {[0, 1500, 3000, 5000].map((val) => (
                            <button
                              key={val}
                              onClick={() => setNltAnticipo(val)}
                              className={`text-[9px] lg:text-xs font-black uppercase px-2.5 py-1.5 rounded-lg border transition cursor-pointer ${
                                nltAnticipo === val
                                  ? 'bg-blue-600 text-white border-blue-600 font-black shadow-sm'
                                  : 'bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50'
                              }`}
                            >
                              {val === 0 ? 'Senza Anticipo' : `€ ${val.toLocaleString('it-IT')}`}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Durata NLT Buttons */}
                      <div className="space-y-1.5">
                        <span className="block text-[10px] lg:text-xs text-neutral-500 font-bold uppercase tracking-wider">Durata Contrattuale</span>
                        <div className="grid grid-cols-3 gap-2">
                          {[24, 36, 48].map((m) => (
                            <button
                              key={m}
                              onClick={() => setNltDurata(m)}
                              className={`py-2 rounded-xl text-xs lg:text-sm font-bold transition-all border cursor-pointer ${
                                nltDurata === m
                                  ? 'bg-blue-600 text-white border-blue-600 font-black shadow-sm'
                                  : 'bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50'
                              }`}
                            >
                              {m} Mesi
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Percorrenza Annua Buttons */}
                      <div className="space-y-1.5">
                        <span className="block text-[10px] lg:text-xs text-neutral-500 font-bold uppercase tracking-wider">Chilometri Annui Inclusi</span>
                        <div className="grid grid-cols-4 gap-2">
                          {[10000, 15000, 20000, 25000].map((km) => (
                            <button
                              key={km}
                              onClick={() => setNltKmAnnui(km)}
                              className={`py-2 rounded-xl text-[10px] lg:text-xs font-bold transition-all border cursor-pointer ${
                                nltKmAnnui === km
                                  ? 'bg-blue-600 text-white border-blue-600 font-black shadow-sm'
                                  : 'bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50'
                              }`}
                            >
                              {km.toLocaleString('it-IT')} km
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Included Services list */}
                      {listing.nlt_services && (
                        <div className="space-y-2 pt-3 border-t border-neutral-200">
                          <span className="block text-[10px] lg:text-xs text-blue-700 font-bold uppercase tracking-wider">Servizi Inclusi nel canone:</span>
                          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10px] lg:text-xs text-neutral-600 font-medium">
                            {listing.nlt_services.map((srv, sIdx) => (
                              <div key={sIdx} className="flex items-center gap-1.5">
                                <span className="text-blue-500 font-bold">•</span>
                                <span className="truncate">{srv.name}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Form contatti NLT */}
                      <div className="space-y-3 pt-3 border-t border-neutral-200 bg-blue-50/50 -mx-5 -mb-5 p-5 lg:-mx-6 lg:-mb-6 p-5 lg:p-6 rounded-b-2xl mt-4">
                        <span className="block text-[10px] lg:text-xs text-blue-700 font-extrabold uppercase tracking-widest">
                          Richiedi Preventivo NLT con questa configurazione
                        </span>
                        
                        {nltInviato ? (
                          <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl text-center space-y-1.5 animate-fade-in">
                            <span className="text-emerald-700 font-bold text-xs lg:text-sm block">Richiesta Ricevuta!</span>
                            <p className="text-[10px] lg:text-xs text-neutral-600">
                              Un consulente ti contatterà a breve per finalizzare la pratica di noleggio a lungo termine.
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="text"
                                placeholder="Il tuo nome"
                                value={nltNome}
                                onChange={(e) => setNltNome(e.target.value)}
                                className="bg-white border border-neutral-200 rounded-xl px-3 py-2 text-xs lg:text-sm focus:ring-1 focus:ring-blue-500 focus:outline-none w-full"
                              />
                              <input
                                type="tel"
                                placeholder="Telefono"
                                value={nltTelefono}
                                onChange={(e) => setNltTelefono(e.target.value)}
                                className="bg-white border border-neutral-200 rounded-xl px-3 py-2 text-xs lg:text-sm focus:ring-1 focus:ring-blue-500 focus:outline-none w-full"
                              />
                            </div>
                            <button
                              onClick={handleNltSubmit}
                              className="w-full bg-blue-600 hover:bg-blue-700 active:scale-[0.98] transition-all text-white py-2.5 rounded-xl font-bold text-xs lg:text-sm uppercase tracking-wider cursor-pointer"
                            >
                              Invia Richiesta Configurazione
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    /* Interactive Financing Simulator Panel with dynamic rate embedded */
                    <div className="bg-amber-500/5 border border-amber-500/20 p-5 lg:p-6 rounded-2xl text-left space-y-4 shadow-sm">
                      <div className="flex items-center justify-between border-b border-amber-500/10 pb-4 gap-3 flex-wrap">
                        <div className="flex items-center gap-2">
                          <Coins size={18} className="text-amber-600 lg:w-5 lg:h-5" />
                          <h4 className="text-[11px] lg:text-sm uppercase tracking-widest text-neutral-800 font-black">
                            Simulatore Finanziamento Motix
                          </h4>
                        </div>
                        {/* Dynamic rate display inside the simulator */}
                        <div className="text-left md:text-right bg-amber-500/10 px-4 py-2 rounded-xl border border-amber-500/20 shadow-xs">
                          <span className="text-[8px] lg:text-[10px] uppercase tracking-widest text-amber-800 font-black block leading-none">Rata Calcolata</span>
                          <span className="text-xl lg:text-2xl font-black text-amber-600 mt-1 block leading-none font-mono">
                            € {rataMensile} <span className="text-[10px] lg:text-xs font-bold text-amber-700/80">/ mese</span>
                          </span>
                          <span className="text-[7px] text-amber-800 font-bold uppercase tracking-tight mt-1 block">
                            TAN 6.95% • TAEG 7.49%
                          </span>
                        </div>
                      </div>

                      {/* Anticipo Slider Section */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-baseline">
                          <span className="text-[10px] lg:text-xs text-neutral-500 font-bold uppercase tracking-wider">Anticipo</span>
                          <span className="text-sm lg:text-base font-black text-neutral-800 font-mono">
                            € {anticipo.toLocaleString('it-IT')}
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max={Math.round(listing.prezzo * 0.5)}
                          step="500"
                          value={anticipo}
                          onChange={(e) => setAnticipo(Number(e.target.value))}
                          className="w-full h-1 bg-neutral-200 rounded-lg appearance-none cursor-pointer accent-neutral-900 focus:outline-none"
                          id="finance-downpayment-slider"
                        />
                        <div className="flex gap-1.5 pt-1 flex-wrap">
                          {[0, 2000, 5000, 10000].map((val) => (
                            <button
                              key={val}
                              onClick={() => {
                                if (val <= listing.prezzo * 0.5) {
                                  setAnticipo(val);
                                }
                              }}
                              className={`text-[9px] lg:text-xs font-black uppercase px-2.5 py-1.5 rounded border transition cursor-pointer ${
                                anticipo === val
                                  ? 'bg-neutral-900 text-white border-neutral-900 font-black'
                                  : 'bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50'
                              }`}
                            >
                              {val === 0 ? 'Zero' : `€ ${val.toLocaleString('it-IT')}`}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Durata Select buttons */}
                      <div className="space-y-1.5">
                        <span className="text-[10px] lg:text-xs text-neutral-500 font-bold uppercase tracking-wider block">Durata (Mesi)</span>
                        <div className="grid grid-cols-6 gap-1.5">
                          {[24, 36, 48, 60, 72, 84].map((mesi) => (
                            <button
                              key={mesi}
                              onClick={() => setDurata(mesi)}
                              className={`text-[10px] font-mono font-black py-2 rounded border transition cursor-pointer ${
                                durata === mesi
                                  ? 'bg-neutral-900 text-white border-neutral-900 shadow-xs'
                                  : 'bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50'
                              }`}
                            >
                              {mesi}m
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Summary Row */}
                      <div className="bg-white border border-neutral-150 p-3 rounded-xl flex flex-wrap justify-between items-center text-[10px] lg:text-xs gap-2">
                        <div className="text-neutral-500 font-bold uppercase tracking-wider">
                          Importo Finanziato: <span className="text-neutral-800 font-black font-mono">€ {importoFinanziato.toLocaleString('it-IT')}</span>
                        </div>
                        <div className="text-neutral-400 font-medium">
                          TAN <span className="text-neutral-700 font-bold">6,95%</span> • TAEG <span className="text-neutral-700 font-bold">7,49%</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Column 2: Dealer Concessionaria Profile Block */}
                <div className="space-y-3">
                  <h4 className="text-[10px] lg:text-sm uppercase tracking-widest text-neutral-400 font-black text-left">Informazioni Venditore</h4>
                  
                  <div className="bg-neutral-50 border border-neutral-100 p-4 lg:p-6 rounded-2xl text-left space-y-4 shadow-sm h-full flex flex-col justify-between">
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 lg:w-16 lg:h-16 rounded-full overflow-hidden bg-neutral-200 border border-neutral-300 shrink-0">
                          <img
                            src={listing.dealer.logo}
                            alt={listing.dealer.nome}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 leading-none">
                            <h5 className="text-neutral-900 font-black text-sm lg:text-lg uppercase italic tracking-tight">{listing.dealer.nome}</h5>
                            <span className="bg-neutral-900 text-white text-[8px] lg:text-[10px] font-black tracking-widest px-1.5 py-0.5 rounded uppercase">PRO</span>
                          </div>
                          <span className="text-neutral-500 text-[9px] lg:text-xs uppercase tracking-wider block mt-1.5 font-bold">{listing.location}</span>
                          
                          {/* Rating stars */}
                          <div className="flex items-center gap-1 mt-1">
                            <span className="text-amber-500 text-xs lg:text-sm">★</span>
                            <span className="text-neutral-800 font-bold text-[10px] lg:text-xs">{listing.dealer.valutazione.toFixed(1)}</span>
                            <span className="text-neutral-400 text-[9px] lg:text-xs">({listing.dealer.recensioni} recensioni)</span>
                          </div>
                        </div>
                      </div>

                      {/* Dealer address */}
                      <div className="text-[10px] lg:text-sm text-neutral-600 space-y-1 pt-3 border-t border-neutral-200">
                        <div className="flex items-start gap-1">
                          <MapPin size={11} className="text-neutral-400 shrink-0 mt-0.5 lg:w-4 lg:h-4" />
                          <span className="lg:text-sm leading-tight">{listing.dealer.indirizzo}</span>
                        </div>
                      </div>
                    </div>

                    {/* Filter only dealer's listings action button */}
                    {onFilterByDealer && (
                      <div className="pt-4 border-t border-neutral-200 mt-auto">
                        <button
                          onClick={() => {
                            onFilterByDealer(listing.dealer.id);
                            onClose();
                            showToast(`Filtro applicato: Annunci di ${listing.dealer.nome}`);
                          }}
                          className="w-full bg-neutral-950 hover:bg-neutral-800 text-white font-black text-xs lg:text-sm uppercase tracking-wider py-3.5 px-4 rounded-xl transition shadow-md flex items-center justify-center gap-2 cursor-pointer transform hover:scale-[1.01] active:scale-[0.99]"
                        >
                          <Search size={14} className="lg:w-4 lg:h-4" />
                          Scopri Annunci del Venditore
                        </button>
                      </div>
                    )}
                  </div>
                </div>

              </div>

            </div>

            {/* Sticky Action Footer */}
            <div className="absolute bottom-0 left-0 right-0 p-5 bg-white border-t border-neutral-200 flex gap-3 backdrop-blur-md shrink-0 z-30">
              {isDesktop ? (
                <div className="w-full flex items-center justify-between gap-4">
                  {/* Brand and Model - Price */}
                  <div className="text-left font-black tracking-tight text-neutral-900 text-sm lg:text-base uppercase italic flex items-center">
                    <span>{listing.marca} {listing.modello}</span>
                    <span className="text-neutral-300 mx-3 font-normal">|</span>
                    <span className="text-neutral-950 font-mono font-black">
                      € {listing.prezzo.toLocaleString('it-IT')}
                      {listing.source === 'noleggio' && <span className="text-xs text-neutral-500 font-sans font-bold"> / mese</span>}
                    </span>
                  </div>

                  {/* Desktop Action Buttons */}
                  <div className="flex gap-3 shrink-0">
                    <button
                      onClick={() => setIsContactFormOpen(true)}
                      className="bg-neutral-950 hover:bg-neutral-850 text-white font-black text-xs uppercase tracking-widest py-3 px-5 rounded-xl transition flex items-center gap-2 shadow-md hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
                      id={`modal-crm-contact-${listing.id}`}
                    >
                      <Mail size={14} />
                      Contatta Venditore
                    </button>
                    <button
                      onClick={handleWhatsApp}
                      className="bg-[#25D366] hover:bg-[#20ba59] text-white font-black text-xs uppercase tracking-widest py-3 px-5 rounded-xl transition flex items-center gap-2 shadow-md hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
                      id={`modal-wa-btn-${listing.id}`}
                    >
                      <MessageSquare size={14} />
                      WhatsApp
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <button
                    onClick={handleCall}
                    className="flex-1 bg-neutral-100 hover:bg-neutral-200 border border-neutral-200 text-neutral-800 font-black text-[10px] py-4 rounded-xl transition uppercase tracking-widest flex items-center justify-center gap-1.5"
                    id={`modal-call-btn-${listing.id}`}
                  >
                    <Phone size={13} />
                    Chiama Ora
                  </button>
                  <button
                    onClick={handleWhatsApp}
                    className="flex-1 bg-[#25D366] hover:bg-[#20ba59] text-white font-black text-[10px] py-4 rounded-xl transition uppercase tracking-widest flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-950/20"
                    id={`modal-wa-btn-${listing.id}`}
                  >
                    <MessageSquare size={13} />
                    WhatsApp
                  </button>
                </>
              )}
            </div>

            {/* Lightbox Overlay */}
            <AnimatePresence>
              {isLightboxOpen && (
                <motion.div
                  className="fixed inset-0 bg-black/95 z-[2000] flex flex-col justify-between p-4"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsLightboxOpen(false)}
                >
                  {/* Top Bar */}
                  <div className="flex items-center justify-between text-white pb-2" onClick={(e) => e.stopPropagation()}>
                    <span className="text-xs font-mono font-bold">
                      {lightboxIndex + 1} / {allImages.length} Foto
                    </span>
                    <button
                      onClick={() => setIsLightboxOpen(false)}
                      className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition text-white"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  {/* Main Content (Image & Navigation) */}
                  <div 
                    className="flex-1 flex items-center justify-center relative select-none cursor-pointer" 
                    onTouchStart={handleLightboxTouchStart}
                    onTouchEnd={handleLightboxTouchEnd}
                    onClick={() => setIsLightboxOpen(false)}
                  >
                    {/* Prev button */}
                    {allImages.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setLightboxIndex((prev) => (prev === 0 ? allImages.length - 1 : prev - 1));
                        }}
                        className="absolute left-2 p-3 bg-black/50 hover:bg-black/80 rounded-full text-white/85 transition z-[2010]"
                      >
                        <ChevronLeft size={24} />
                      </button>
                    )}

                    {/* Central Image */}
                    <img
                      src={allImages[lightboxIndex]}
                      alt=""
                      className="max-h-[75vh] max-w-full object-contain rounded-lg animate-fade-in"
                      referrerPolicy="no-referrer"
                      onClick={(e) => e.stopPropagation()}
                    />

                    {/* Next button */}
                    {allImages.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setLightboxIndex((prev) => (prev === allImages.length - 1 ? 0 : prev + 1));
                        }}
                        className="absolute right-2 p-3 bg-black/50 hover:bg-black/80 rounded-full text-white/85 transition z-[2010]"
                      >
                        <ChevronRight size={24} />
                      </button>
                    )}
                  </div>

                  {/* Thumbnails row at bottom of Lightbox */}
                  {allImages.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto justify-center py-2 shrink-0 scrollbar-none" onClick={(e) => e.stopPropagation()}>
                      {allImages.map((imgUrl, idx) => (
                        <button
                          key={idx}
                          onClick={() => setLightboxIndex(idx)}
                          className={`relative w-12 aspect-video rounded-md overflow-hidden shrink-0 transition-all ${
                            idx === lightboxIndex ? 'border-2 border-white scale-105' : 'opacity-50 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={imgUrl}
                            alt=""
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* CRM Contact Form Modal Overlay */}
            <AnimatePresence>
              {isContactFormOpen && (
                <div className="fixed inset-0 bg-neutral-950/60 z-[2010] flex items-center justify-center p-4 backdrop-blur-xs">
                  <motion.div
                    className="bg-white rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden border border-neutral-200 text-neutral-900"
                    initial={{ opacity: 0, scale: 0.95, y: 15 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 15 }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Header */}
                    <div className="bg-neutral-900 text-white p-6 flex justify-between items-center">
                      <div>
                        <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-extrabold block mb-0.5">Richiesta Informazioni</span>
                        <h3 className="font-black text-lg lg:text-xl uppercase italic tracking-tight">Contatta Venditore</h3>
                      </div>
                      <button
                        onClick={() => setIsContactFormOpen(false)}
                        className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition text-white"
                      >
                        <X size={20} />
                      </button>
                    </div>

                    {/* Body */}
                    <div className="p-6">
                      {cfInviato ? (
                        <div className="flex flex-col items-center justify-center py-10 text-center space-y-4">
                          <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center border border-emerald-100 text-emerald-600">
                            <Check size={32} />
                          </div>
                          <h4 className="text-xl font-extrabold uppercase italic tracking-tight text-neutral-900">
                            Grazie per l'interesse!
                          </h4>
                          <p className="text-neutral-500 text-sm max-w-sm">
                            La tua richiesta per <strong>{listing.marca} {listing.modello}</strong> è stata inviata ed esportata con successo nel CRM del concessionario.
                          </p>
                          <span className="text-[10px] text-neutral-400 uppercase tracking-widest font-black">
                            Sarai ricontattato a breve
                          </span>
                        </div>
                      ) : (
                        <form onSubmit={handleContactFormSubmit} className="space-y-4">
                          {/* Info Banner */}
                          <div className="flex items-center gap-3 bg-neutral-50 border border-neutral-100 rounded-2xl p-3 text-left">
                            <div className="w-14 aspect-video rounded-lg overflow-hidden shrink-0 border border-neutral-200 bg-neutral-100">
                              <img
                                src={allImages[0]}
                                alt=""
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                            <div>
                              <h5 className="font-extrabold text-xs uppercase tracking-tight text-neutral-900">
                                {listing.marca} {listing.modello}
                              </h5>
                              <span className="text-neutral-500 text-[10px] block mt-0.5">
                                Concessionaria: <strong className="text-neutral-700">{listing.dealer.nome}</strong>
                              </span>
                              <span className="font-mono font-extrabold text-xs text-neutral-950 mt-1 block">
                                € {listing.prezzo.toLocaleString('it-IT')}
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Nome e Cognome */}
                            <div className="space-y-1 text-left">
                              <label className="text-[10px] text-neutral-500 uppercase tracking-wider font-extrabold block">
                                Nome e Cognome *
                              </label>
                              <input
                                type="text"
                                required
                                value={cfNome}
                                onChange={(e) => setCfNome(e.target.value)}
                                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl py-3 px-4 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-neutral-900"
                                placeholder="Mario Rossi"
                              />
                            </div>

                            {/* Telefono */}
                            <div className="space-y-1 text-left">
                              <label className="text-[10px] text-neutral-500 uppercase tracking-wider font-extrabold block">
                                Telefono *
                              </label>
                              <input
                                type="tel"
                                required
                                value={cfTelefono}
                                onChange={(e) => setCfTelefono(e.target.value)}
                                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl py-3 px-4 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-neutral-900"
                                placeholder="+39 345 6789012"
                              />
                            </div>
                          </div>

                          {/* Email */}
                          <div className="space-y-1 text-left">
                            <label className="text-[10px] text-neutral-500 uppercase tracking-wider font-extrabold block">
                              Indirizzo Email *
                            </label>
                            <input
                              type="email"
                              required
                              value={cfEmail}
                              onChange={(e) => setCfEmail(e.target.value)}
                              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl py-3 px-4 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-neutral-900"
                              placeholder="mario.rossi@example.com"
                            />
                          </div>

                          {/* Messaggio */}
                          <div className="space-y-1 text-left">
                            <label className="text-[10px] text-neutral-500 uppercase tracking-wider font-extrabold block">
                              Messaggio
                            </label>
                            <textarea
                              rows={3}
                              value={cfMessaggio}
                              onChange={(e) => setCfMessaggio(e.target.value)}
                              className="w-full bg-neutral-50 border border-neutral-200 rounded-xl py-3 px-4 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-neutral-900 resize-none"
                            />
                          </div>

                          {/* GDPR */}
                          <div className="flex items-start gap-2 pt-1 text-left">
                            <input
                              type="checkbox"
                              id="cfGdpr"
                              checked={cfGdpr}
                              onChange={(e) => setCfGdpr(e.target.checked)}
                              className="w-4 h-4 rounded mt-0.5 accent-neutral-950 cursor-pointer"
                            />
                            <label htmlFor="cfGdpr" className="text-[10px] text-neutral-500 leading-tight select-none cursor-pointer">
                              Accetto il trattamento dei dati personali in conformità al GDPR e acconsento alla trasmissione di questa richiesta ai fini di export verso il CRM esterno del venditore.
                            </label>
                          </div>

                          {/* Action Button */}
                          <div className="pt-2">
                            <button
                              type="submit"
                              disabled={cfInviando}
                              className="w-full bg-neutral-900 hover:bg-neutral-800 disabled:bg-neutral-400 text-white font-black text-xs uppercase tracking-widest py-4 px-4 rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-md"
                            >
                              {cfInviando ? (
                                <>Inviando richiesta...</>
                              ) : (
                                <>
                                  <Send size={14} />
                                  Invia Richiesta al CRM
                                </>
                              )}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
