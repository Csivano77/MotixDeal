import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Star, Phone, MapPin, Award, MessageSquare, Car, Share2 } from 'lucide-react';
import { Dealer } from '../types';

interface DealerModalProps {
  isOpen: boolean;
  onClose: () => void;
  dealer: Dealer;
  isFollowed?: boolean;
  onToggleFollow?: (dealerId: string) => void;
  onFilterByDealer?: (dealerId: string) => void;
  showToast: (msg: string) => void;
}

export const DealerModal: React.FC<DealerModalProps> = ({ 
  isOpen, 
  onClose, 
  dealer,
  isFollowed = false,
  onToggleFollow,
  onFilterByDealer,
  showToast
}) => {
  const handleShareDealer = (e: React.MouseEvent) => {
    e.stopPropagation();
    const shareUrl = `${window.location.origin}/?dealer=${dealer.id}`;
    navigator.clipboard.writeText(shareUrl)
      .then(() => {
        showToast('✓ Link parco auto copiato!');
      })
      .catch(() => {
        showToast('Errore nella copia del link');
      });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop + Centering Container */}
          <motion.div
            className="absolute inset-0 bg-black/75 z-40 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          >
            {/* Modal Container */}
            <motion.div
              className="w-full max-w-sm bg-white border border-neutral-200 rounded-3xl p-6 z-50 shadow-2xl relative overflow-hidden"
              initial={{ opacity: 0, scale: 0.9, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 15 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-1.5 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 transition"
                id="close-dealer-modal-btn"
              >
                <X size={16} />
              </button>

              {/* Profile Header */}
              <div className="flex flex-col items-center text-center mt-2">
                <img
                  src={dealer.logo}
                  alt={dealer.nome}
                  className="w-20 h-20 rounded-2xl object-cover border-2 border-neutral-150 shadow-md mb-3"
                  referrerPolicy="no-referrer"
                />
                <div className="flex items-center gap-1.5 bg-neutral-50 px-2.5 py-1 rounded-full border border-neutral-150 mb-2">
                  <Award size={14} className="text-amber-500" />
                  <span className="text-[10px] font-bold text-neutral-600 uppercase tracking-wider">
                    Partner Certificato
                  </span>
                </div>
                <h3 className="text-neutral-900 font-bold text-lg leading-tight mb-1">{dealer.nome}</h3>

                {/* Rating */}
                <div className="flex items-center gap-1 text-sm text-neutral-700 mb-4">
                  <div className="flex text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        size={14}
                        fill={i < Math.floor(dealer.valutazione) ? 'currentColor' : 'none'}
                      />
                    ))}
                  </div>
                  <span className="font-bold ml-1 text-neutral-900">{dealer.valutazione}</span>
                  <span className="text-neutral-400 text-xs font-mono">({dealer.recensioni} recensioni)</span>
                </div>
              </div>

              {/* Actions Grid */}
              <div className="flex flex-col gap-2 mb-4">
                {/* Follow Dealer Button CTA */}
                {onToggleFollow && (
                  <button
                    onClick={() => onToggleFollow(dealer.id)}
                    className={`w-full py-3 rounded-xl text-[10px] uppercase tracking-widest font-black transition-all cursor-pointer border ${
                      isFollowed
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100'
                        : 'bg-neutral-900 border-neutral-900 text-white hover:bg-neutral-800'
                    }`}
                    id={`follow-dealer-btn-${dealer.id}`}
                  >
                    {isFollowed ? '✓ Segui Già' : '+ Segui Concessionario'}
                  </button>
                )}

                {/* View Stock Button */}
                {onFilterByDealer && (
                  <button
                    onClick={() => {
                      onFilterByDealer(dealer.id);
                      onClose();
                    }}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white border border-blue-600 rounded-xl text-[10px] uppercase tracking-widest font-black transition-all cursor-pointer flex items-center justify-center gap-2"
                    id={`view-stock-dealer-btn-${dealer.id}`}
                  >
                    <Car size={13} />
                    Vedi Stock Auto
                  </button>
                )}

                {/* Share Dealer Button */}
                <button
                  onClick={handleShareDealer}
                  className="w-full py-3 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 border border-neutral-200 rounded-xl text-[10px] uppercase tracking-widest font-black transition-all cursor-pointer flex items-center justify-center gap-2"
                  id={`share-dealer-btn-${dealer.id}`}
                >
                  <Share2 size={13} />
                  Condividi tutto il parco auto
                </button>
              </div>

              {/* Contacts & Specs */}
              <div className="space-y-3.5 border-t border-neutral-100 pt-5 text-sm text-left">
                <div className="flex items-start gap-3 text-neutral-600">
                  <MapPin size={16} className="text-neutral-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-xs font-bold text-neutral-400 uppercase tracking-wider font-mono">
                      Indirizzo
                    </span>
                    <p className="text-neutral-700 text-xs leading-relaxed">{dealer.indirizzo}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 text-neutral-600">
                  <Phone size={16} className="text-neutral-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-xs font-bold text-neutral-400 uppercase tracking-wider font-mono">
                      Telefono Diretto
                    </span>
                    <a
                      href={`tel:${dealer.telefono.replace(/\s+/g, '')}`}
                      className="text-neutral-800 hover:underline font-mono text-xs"
                    >
                      {dealer.telefono}
                    </a>
                  </div>
                </div>
              </div>

              {/* Direct Connect CTA */}
              <div className="mt-6 pt-4 border-t border-neutral-100 flex gap-2">
                <a
                  href={`tel:${dealer.telefono.replace(/\s+/g, '')}`}
                  className="flex-1 flex items-center justify-center gap-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-850 font-medium text-xs py-2.5 rounded-xl transition border border-neutral-200"
                  id="dealer-phone-btn"
                >
                  <Phone size={14} />
                  Chiama
                </a>
                <a
                  href={`https://wa.me/${dealer.telefono.replace(/\s+/g, '')}?text=Salve!%20Vi%20contatto%20da%20Motixdrive.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs py-2.5 rounded-xl transition"
                  id="dealer-whatsapp-btn"
                >
                  <MessageSquare size={14} />
                  WhatsApp
                </a>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
