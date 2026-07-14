import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, MessageCircle, Share2, MapPin, Calendar, Gauge, Fuel, PhoneCall } from 'lucide-react';
import { CarListing, Comment } from '../types';
import { KenBurnsCarousel } from './KenBurnsCarousel';
import { ContactDrawer } from './ContactDrawer';
import { DealerModal } from './DealerModal';
import { ListingDetailDrawer } from './ListingDetailDrawer';

interface FeedItemProps {
  listing: CarListing;
  isActive: boolean;
  isFavorited: boolean;
  onToggleFavorite: () => void;
  onAddCommentToCar: (carId: string, commentText: string) => void;
  showToast: (msg: string) => void;
  followedDealerIds: string[];
  onToggleFollowDealer: (dealerId: string) => void;
  index?: number;
  onFilterByDealer?: (dealerId: string) => void;
}

export const FeedItem: React.FC<FeedItemProps> = React.memo(({
  listing,
  isActive,
  isFavorited,
  onToggleFavorite,
  onAddCommentToCar,
  showToast,
  followedDealerIds = [],
  onToggleFollowDealer,
  index,
  onFilterByDealer,
}) => {
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isDealerOpen, setIsDealerOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // Lifted image carousel index for gesture synchronization
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const touchStartRef = React.useRef({ x: 0, y: 0, time: 0 });

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
    };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;
    const deltaTime = Date.now() - touchStartRef.current.time;

    // A swipe is a horizontal movement of sufficient velocity/distance
    const isSwipe = Math.abs(deltaX) > 40 || Math.abs(deltaY) > 40;

    if (isSwipe && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < -50) {
        // Swipe left -> next image
        setCurrentImageIndex((prev) => (prev + 1) % listing.immagini.length);
      } else if (deltaX > 50) {
        // Swipe right -> previous image
        setCurrentImageIndex((prev) => (prev - 1 + listing.immagini.length) % listing.immagini.length);
      }
    }
  };

  // local count representation to immediately reflect like updates
  const [localLikesOffset, setLocalLikesOffset] = useState(0);
  const displayLikes = listing.likesCount + (isFavorited ? 1 : 0) - (listing.likesCount % 2 === 0 && !isFavorited ? 0 : 0);

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const shareUrl = `${window.location.origin}/listing/${listing.id}`;
    navigator.clipboard.writeText(shareUrl)
      .then(() => {
        showToast('Link copiato negli appunti!');
      })
      .catch(() => {
        showToast('Condivisione non supportata dal browser');
      });
  };

  const handleLikeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleFavorite();
  };

  return (
    <div 
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      data-index={index}
      className="relative w-full h-full snap-start snap-always overflow-hidden bg-black flex flex-col justify-end"
    >
      {/* Dynamic Ken Burns Carousel Background with Reel Cover support */}
      <KenBurnsCarousel 
        images={[listing.immagini[0]]} 
        isActive={isActive} 
        currentIndex={0}
        onChangeIndex={() => {}}
        brand={listing.marca}
        model={listing.modello}
        year={listing.anno}
        price={listing.prezzo}
      />

      {/* Background Central Tap Trigger (Tap center area to open details modal) */}
      <div 
        onClick={() => setIsDetailOpen(true)}
        className="absolute left-[15%] right-[15%] top-[120px] bottom-[200px] z-20 cursor-pointer"
        id={`tap-center-trigger-${listing.id}`}
        title="Clicca per i dettagli dell'auto"
      />

      {/* Floating Overlay Controls / Interactive Right Sidebar */}
      <div className="absolute right-4 bottom-32 z-30 flex flex-col items-center gap-6">
        {/* Dealer Profile Clickable Circle */}
        <div 
          onClick={() => {
            setIsDealerOpen(true);
            fetch('/api/stats/increment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ metric: 'dealerPageClicks' }),
            }).catch(() => {});
          }}
          className="group cursor-pointer relative flex flex-col items-center"
        >
          <div className="w-12 h-12 rounded-full border overflow-hidden shadow-xl transition transform active:scale-95 group-hover:scale-105 p-0.5 bg-white border-neutral-200 shadow-md">
            <img 
              src={listing.dealer.logo} 
              alt={listing.dealer.nome} 
              className="w-full h-full object-cover rounded-full"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className={`absolute -bottom-1 text-[9px] font-black px-1.5 py-0.2 rounded-full scale-90 shadow-md ${
            listing.source === 'noleggio'
              ? 'bg-blue-600 text-white'
              : 'bg-neutral-900 text-white'
          }`}>
            +
          </div>
        </div>

        {/* Heart / Favorite Button */}
        <button 
          onClick={handleLikeClick}
          className="flex flex-col items-center group focus:outline-none"
          id={`like-btn-${listing.id}`}
        >
          <div className="w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 active:scale-90 border bg-white border-neutral-200 text-neutral-800 hover:bg-neutral-50 shadow-md">
            <Heart 
              size={20} 
              fill={isFavorited ? (listing.source === 'noleggio' ? '#2563EB' : '#171717') : 'none'} 
              className={`${isFavorited ? 'animate-heart-pop' : ''} ${isFavorited ? (listing.source === 'noleggio' ? 'text-blue-600' : 'text-neutral-950') : ''}`} 
            />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider mt-1.5 shadow-sm text-neutral-800">
            {listing.likesCount + (isFavorited ? 1 : 0)}
          </span>
        </button>

        {/* Share Button */}
        <button 
          onClick={handleShare}
          className="flex flex-col items-center group focus:outline-none"
          id={`share-btn-${listing.id}`}
        >
          <div className="w-12 h-12 rounded-full flex items-center justify-center transition active:scale-90 border bg-white border-neutral-200 text-neutral-800 hover:bg-neutral-50 shadow-md">
            <Share2 size={18} />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider mt-1.5 shadow-sm text-neutral-850">
            Condividi
          </span>
        </button>
      </div>

      {/* Bottom Information Details Overlay */}
      <div className="absolute bottom-0 left-0 right-0 z-25 p-6 pt-24 pointer-events-none transition-all duration-300 bg-gradient-to-t from-white via-white/95 to-transparent">
        <div className="pointer-events-auto w-full space-y-4">
          
          {/* Dealer Mini Row */}
          <div 
            onClick={() => setIsDealerOpen(true)}
            className="flex items-center gap-2.5 mb-1.5 cursor-pointer self-start inline-flex pointer-events-auto"
          >
            <div className="w-8 h-8 rounded-full border border-neutral-200 bg-white overflow-hidden shrink-0">
               <img 
                 src={listing.dealer.logo} 
                 alt={listing.dealer.nome} 
                 className="w-full h-full object-cover"
                 referrerPolicy="no-referrer"
               />
            </div>
            <div className="flex flex-col text-left leading-none">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm tracking-tight text-neutral-900 font-extrabold">{listing.dealer.nome}</span>
                <span className={`text-[8px] px-1 py-0.2 rounded uppercase font-black tracking-widest border ${
                  listing.source === 'noleggio'
                    ? 'bg-blue-50 border-blue-200 text-blue-600'
                    : 'bg-neutral-100 border-neutral-200 text-neutral-800'
                }`}>PRO</span>
              </div>
              <span className="text-[9px] uppercase tracking-wider mt-0.5 font-medium text-neutral-500">{listing.location}</span>
            </div>
          </div>

          {/* Car Brand & Model (Italian luxury layout) */}
          <div className="space-y-1">
            <h2 className="text-2xl font-black leading-tight uppercase italic tracking-tighter text-neutral-950 font-black">
              {listing.marca} {listing.modello}
            </h2>
            
            {/* Horizontal list of metadata specs separated by | */}
            <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-widest font-bold text-neutral-600">
              <span>{listing.anno}</span>
              <span className="text-neutral-300">|</span>
              {listing.source !== 'noleggio' && (
                <>
                  <span>{listing.km.toLocaleString('it-IT')} KM</span>
                  <span className="text-neutral-300">|</span>
                </>
              )}
              <span>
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
          </div>

          {/* Price & Contact Buttons stacked with space on the right for floating assistant mic */}
          <div className="space-y-3 pt-1">
            <div className="flex flex-col text-left">
               <span className="text-[9px] uppercase tracking-widest font-bold text-neutral-400">
                 {listing.source === 'noleggio' ? 'Canone Mensile Base' : 'Prezzo'}
               </span>
               <span className={`text-xl font-black italic font-mono leading-none ${
                 listing.source === 'noleggio' ? 'text-blue-600' : 'text-neutral-950'
               }`}>
                 € {listing.prezzo.toLocaleString('it-IT')}{listing.source === 'noleggio' && <span className="text-[10px] font-bold text-neutral-500"> / mese</span>}
               </span>
            </div>
            
            <div className="flex items-center gap-3 w-[72%] max-w-[72%] pointer-events-auto">
              <button
                onClick={() => setIsDetailOpen(true)}
                className="flex-1 font-black py-3 px-2 rounded-xl uppercase tracking-tighter text-[10px] transition duration-200 shadow-md text-center transform active:scale-95 border bg-neutral-100 hover:bg-neutral-200 text-neutral-800 border-neutral-200"
                id={`detail-sheet-${listing.id}`}
              >
                {listing.source === 'noleggio' ? 'Configura Canone' : 'Scheda Auto'}
              </button>

              <button
                onClick={() => setIsContactOpen(true)}
                className={`flex-1 font-black py-3 px-2 rounded-xl uppercase tracking-tighter text-[10px] transition duration-200 shadow-md text-center transform active:scale-95 border ${
                  listing.source === 'noleggio'
                    ? 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600'
                    : 'bg-neutral-900 hover:bg-neutral-800 text-white border-transparent'
                }`}
                id={`contact-seller-${listing.id}`}
              >
                Contatta
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Slide-Up Contact Drawer */}
      <ContactDrawer
        isOpen={isContactOpen}
        onClose={() => setIsContactOpen(false)}
        listing={listing}
      />

      {/* Dealer Public Profile Modal */}
      <DealerModal
        isOpen={isDealerOpen}
        onClose={() => setIsDealerOpen(false)}
        dealer={listing.dealer}
        isFollowed={followedDealerIds.includes(listing.dealer.id)}
        onToggleFollow={onToggleFollowDealer}
        onFilterByDealer={onFilterByDealer}
        showToast={showToast}
      />

      {/* AutoScout24-style Technical Sheet Modal */}
      <ListingDetailDrawer
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        listing={listing}
        onToggleFavorite={onToggleFavorite}
        isFavorited={isFavorited}
        showToast={showToast}
      />
    </div>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.isActive === nextProps.isActive &&
    prevProps.isFavorited === nextProps.isFavorited &&
    prevProps.listing.id === nextProps.listing.id &&
    (prevProps.listing.comments?.length || 0) === (nextProps.listing.comments?.length || 0) &&
    prevProps.followedDealerIds.includes(prevProps.listing.dealer.id) === nextProps.followedDealerIds.includes(nextProps.listing.dealer.id) &&
    prevProps.index === nextProps.index
  );
});
