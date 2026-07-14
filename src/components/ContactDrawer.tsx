import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Phone, MessageSquare, Mail, CheckCircle2, ShieldCheck } from 'lucide-react';
import { CarListing } from '../types';

interface ContactDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  listing: CarListing;
}

export const ContactDrawer: React.FC<ContactDrawerProps> = ({ isOpen, onClose, listing }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState(
    `Salve, sono interessato alla ${listing.marca} ${listing.modello} inserzionata a € ${listing.prezzo.toLocaleString('it-IT')}. Desidero ricevere maggiori informazioni.`
  );
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setIsSubmitted(true);
    
    // Track lead sent in real analytics
    fetch('/api/stats/increment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ metric: 'leadsSent' }),
    }).catch((err) => console.error('Error reporting lead:', err));

    // Post lead form data to server for persistent CRM storage
    fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        phone,
        message,
        carId: listing.id,
        carMarca: listing.marca,
        carModello: listing.modello,
        carPrezzo: listing.prezzo,
        dealerId: listing.dealer.id,
        dealerNome: listing.dealer.nome,
        source: listing.source,
      }),
    }).catch((err) => console.error('Error saving lead to backend:', err));

    // Auto-close after 3 seconds of success animation
    setTimeout(() => {
      onClose();
      setIsSubmitted(false);
      setName('');
      setPhone('');
    }, 3500);
  };

  // Pre-formatted WhatsApp text
  const waText = encodeURIComponent(
    `Ciao! Ho visto la ${listing.marca} ${listing.modello} su Motixdrive (Prezzo: €${listing.prezzo.toLocaleString('it-IT')}). Vorrei fissare un appuntamento o ricevere dettagli.`
  );
  const cleanPhone = listing.dealer.telefono.replace(/\s+/g, '');
  const waUrl = `https://wa.me/${cleanPhone}?text=${waText}`;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/60 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Drawer Container */}
          <motion.div
            className="absolute bottom-0 left-0 right-0 max-h-[85%] bg-white rounded-t-3xl z-50 flex flex-col overflow-hidden border-t border-neutral-200"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          >
            {/* Header Handle */}
            <div className="flex justify-center py-2.5">
              <div className="w-12 h-1 rounded-full bg-neutral-300" />
            </div>

            {/* Title & Close */}
            <div className="flex items-center justify-between px-5 pb-4 border-b border-neutral-100">
              <div>
                <h3 className="text-neutral-900 font-medium text-base">Contatta il Concessionario</h3>
                <p className="text-emerald-600 text-xs flex items-center gap-1 mt-0.5 font-semibold">
                  <ShieldCheck size={12} /> Dealer Certificato Motixdrive
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 transition"
                id="close-contact-btn"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 text-neutral-800">
              <AnimatePresence mode="wait">
                {!isSubmitted ? (
                  <motion.div
                    key="form"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-5"
                  >
                    {/* Vehicle Quick Summary Card */}
                    <div className="bg-neutral-50 rounded-2xl p-4 flex gap-4 border border-neutral-150">
                      <img
                        src={listing.immagini[0]}
                        alt={listing.modello}
                        className="w-20 h-16 object-cover rounded-lg shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="flex flex-col justify-center text-left">
                        <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-bold">
                          {listing.marca}
                        </span>
                        <span className="text-sm font-bold text-neutral-900 line-clamp-1">
                          {listing.modello}
                        </span>
                        <span className="text-sm font-mono text-neutral-700 font-bold mt-0.5">
                          € {listing.prezzo.toLocaleString('it-IT')}
                        </span>
                      </div>
                    </div>

                    {/* Fast Direct Action Buttons */}
                    <div className="grid grid-cols-2 gap-3">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          fetch('/api/stats/increment', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ metric: 'whatsappStarted' }),
                          }).catch(() => {});
                        }}
                        className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm py-3 px-4 rounded-xl transition duration-200"
                        id="whatsapp-contact-link"
                      >
                        <MessageSquare size={16} />
                        WhatsApp
                      </a>
                      <a
                        href={`tel:${cleanPhone}`}
                        onClick={() => {
                          fetch('/api/stats/increment', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ metric: 'callsStarted' }),
                          }).catch(() => {});
                        }}
                        className="flex items-center justify-center gap-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-medium text-sm py-3 px-4 rounded-xl transition duration-200 border border-neutral-250"
                        id="phone-contact-link"
                      >
                        <Phone size={16} />
                        Chiama Ora
                      </a>
                    </div>

                    <div className="relative flex py-2 items-center">
                      <div className="flex-grow border-t border-neutral-200"></div>
                      <span className="flex-shrink mx-4 text-xs font-mono text-neutral-400 uppercase">Oppure Invia Email</span>
                      <div className="flex-grow border-t border-neutral-200"></div>
                    </div>

                    {/* Interactive Form */}
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <div className="text-left">
                        <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1.5">
                          Nome e Cognome *
                        </label>
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="es. Mario Rossi"
                          className="w-full bg-white text-neutral-900 text-sm px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:border-neutral-400 placeholder-neutral-400"
                          id="contact-name-input"
                        />
                      </div>

                      <div className="text-left">
                        <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1.5">
                          Numero di Telefono *
                        </label>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="es. +39 333 1234567"
                          className="w-full bg-white text-neutral-900 text-sm px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:border-neutral-400 placeholder-neutral-400"
                          id="contact-phone-input"
                        />
                      </div>

                      <div className="text-left">
                        <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1.5">
                          Messaggio
                        </label>
                        <textarea
                          rows={3}
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          className="w-full bg-white text-neutral-900 text-sm px-4 py-3 rounded-xl border border-neutral-200 focus:outline-none focus:border-neutral-400 resize-none"
                          id="contact-msg-input"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full bg-neutral-900 text-white font-semibold text-sm py-3.5 rounded-xl hover:bg-neutral-800 transition duration-200 mt-2 flex items-center justify-center gap-2 shadow-lg"
                        id="contact-form-submit-btn"
                      >
                        <Mail size={16} />
                        Invia Richiesta Diretta
                      </button>
                    </form>

                    <div className="text-center">
                      <span className="text-[10px] text-neutral-400">
                        Inviando la richiesta accetti i termini di servizio e privacy policy di Motixdrive.
                      </span>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="h-full flex flex-col items-center justify-center text-center py-12 px-6"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: [0, 1.2, 1] }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                      className="text-emerald-500 mb-6"
                    >
                      <CheckCircle2 size={72} className="mx-auto" />
                    </motion.div>
                    <h4 className="text-xl font-bold text-neutral-950 mb-2">Richiesta Inviata!</h4>
                    <p className="text-neutral-500 text-sm max-w-xs leading-relaxed">
                      Grazie <span className="text-neutral-900 font-semibold">{name}</span>, la tua richiesta per la{' '}
                      <span className="text-neutral-900 font-semibold">
                        {listing.marca} {listing.modello}
                      </span>{' '}
                      è stata inoltrata con successo a{' '}
                      <span className="text-neutral-900 font-semibold">{listing.dealer.nome}</span>.
                    </p>
                    <p className="text-neutral-400 text-xs mt-6 animate-pulse">
                      Questa finestra si chiuderà automaticamente...
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
