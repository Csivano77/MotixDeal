import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Maximize2, RefreshCw } from 'lucide-react';

interface KenBurnsCarouselProps {
  images: string[];
  isActive: boolean;
  currentIndex: number;
  onChangeIndex: (index: number) => void;
  brand?: string;
  model?: string;
  year?: number;
  price?: number;
}

export const KenBurnsCarousel: React.FC<KenBurnsCarouselProps> = React.memo(({
  images,
  isActive,
  currentIndex,
  onChangeIndex,
  brand = 'Auto',
  model = 'Generica',
  year = 2023,
  price = 0,
}) => {
  // Local toggle for AI Magic Expansion format (defaults to true)
  const [aiExpansion, setAiExpansion] = useState(true);

  const imagesKey = (images || []).join(',');
  useEffect(() => {
    if (!isActive || !images || images.length <= 1) return;

    const interval = setInterval(() => {
      onChangeIndex((currentIndex + 1) % images.length);
    }, 5500); // cycle every 5.5 seconds

    return () => clearInterval(interval);
  }, [imagesKey, isActive, currentIndex, onChangeIndex]);

  if (!images || images.length === 0) {
    return (
      <div className="absolute inset-0 bg-neutral-50 flex items-center justify-center">
        <span className="text-neutral-400 font-mono text-xs uppercase tracking-widest">Nessuna Immagine</span>
      </div>
    );
  }

  const safeIndex = currentIndex < images.length ? currentIndex : 0;
  const activeImage = images[safeIndex];

  if (!isActive) {
    // Extreme performance optimization for non-active slides in the list:
    // Still matches the visual aspect and structure of active slides to prevent layout shift or image flicker!
    return (
      <div className="absolute inset-0 overflow-hidden bg-white select-none">
        {/* Visual background element */}
        <div className="absolute inset-0 bg-gradient-to-t from-white/90 via-white/35 to-transparent z-10 pointer-events-none" />
        
        {/* Same layout as active slide so that when it activates there is absolutely zero visual jump or opacity flicker! */}
        <div className="absolute inset-0 w-full h-full flex flex-col justify-center items-center">
          {/* Blurred vertical background container */}
          <div className="absolute inset-0 w-full h-full overflow-hidden scale-125 select-none opacity-45 pointer-events-none">
            <img
              src={images[0]}
              alt=""
              className="w-full h-full object-cover blur-[28px] origin-center"
              referrerPolicy="no-referrer"
            />
          </div>

          {/* Center uncropped, fully visible car image frame */}
          <div className="absolute inset-0 z-15 flex items-center justify-center">
            <div className="absolute inset-0 w-full h-full overflow-hidden flex items-center justify-center bg-transparent">
              {/* Blurred backdrop image specifically for filling the top and bottom of the vertical box */}
              <img
                src={images[0]}
                alt=""
                className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-60 scale-110 pointer-events-none select-none"
                referrerPolicy="no-referrer"
              />
              
              {/* Subtle light gradient overlay */}
              <div className="absolute inset-0 bg-white/30 pointer-events-none" />

              {/* Main uncropped fully visible image on top */}
              <img
                src={images[0]}
                alt="Car Cover"
                className="relative z-10 w-full h-full object-contain pointer-events-none select-none"
                referrerPolicy="no-referrer"
              />

              {/* Premium AI Expansion indicator watermark badge */}
              <div className="absolute top-20 left-4 z-20 flex items-center gap-1.5 bg-black/60 backdrop-blur-md text-white border border-white/15 px-2.5 py-1.5 rounded-full shadow-lg">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
                </span>
                <Sparkles size={11} className="text-cyan-300 animate-pulse" />
                <span className="text-[9px] font-extrabold uppercase tracking-widest font-sans">Guido AI ✦ Espansione Verticale</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Animation variants for standard view (Ken Burns pan + zoom)
  const kenBurnsVariants = {
    initial: { scale: 1, opacity: 0.9 },
    animate: {
      scale: 1.12,
      opacity: 1,
      transition: {
        opacity: { duration: 0.3 },
        scale: { duration: 6, ease: 'linear' },
      },
    },
    exit: { opacity: 0.9, transition: { duration: 0.3 } },
  };

  // Animation variants for AI glassmorphic cover center frame
  // Uses high initial opacity to prevent any black/white flash when activating!
  const centerFrameVariants = {
    initial: { scale: 1, opacity: 0.9 },
    animate: { 
      scale: 1, 
      opacity: 1, 
      transition: { duration: 0.3 }
    },
    exit: { scale: 1, opacity: 0.9, transition: { duration: 0.2 } },
  };

  return (
    <div className="absolute inset-0 overflow-hidden bg-white select-none">
      {/* Visual background element */}
      <div className="absolute inset-0 bg-gradient-to-t from-white/90 via-white/35 to-transparent z-10 pointer-events-none" />

      {/* AI magic expansion layout or traditional full screen crop */}
      {aiExpansion ? (
        <div className="absolute inset-0 w-full h-full flex flex-col justify-center items-center">
          
          {/* Blurred vertical background container (simulates the height expansion) */}
          <div className="absolute inset-0 w-full h-full overflow-hidden scale-125 select-none opacity-45 pointer-events-none">
            <img
              src={activeImage}
              alt=""
              className="w-full h-full object-cover blur-[28px] origin-center"
              referrerPolicy="no-referrer"
            />
          </div>

          {/* Center uncropped, fully visible car image frame - STRETCHED TO FULL SCREEN */}
          <div className="absolute inset-0 z-15 flex items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={safeIndex}
                variants={centerFrameVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                className="absolute inset-0 w-full h-full overflow-hidden flex items-center justify-center bg-transparent"
              >
                {/* Blurred backdrop image specifically for filling the top and bottom of the vertical box */}
                <img
                  src={activeImage}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-60 scale-110 pointer-events-none select-none"
                  referrerPolicy="no-referrer"
                />
                
                {/* Subtle light gradient overlay to make the centered main image pop */}
                <div className="absolute inset-0 bg-white/30 pointer-events-none" />

                {/* Main uncropped fully visible image on top */}
                <img
                  src={activeImage}
                  alt={`Car Reel Cover ${safeIndex}`}
                  className="relative z-10 w-full h-full object-contain pointer-events-none select-none"
                  referrerPolicy="no-referrer"
                />

                {/* Premium AI Expansion indicator watermark badge */}
                <div className="absolute top-20 left-4 z-20 flex items-center gap-1.5 bg-black/60 backdrop-blur-md text-white border border-white/15 px-2.5 py-1.5 rounded-full shadow-lg">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
                  </span>
                  <Sparkles size={11} className="text-cyan-300 animate-pulse" />
                  <span className="text-[9px] font-extrabold uppercase tracking-widest font-sans">Guido AI ✦ Espansione Verticale</span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

        </div>
      ) : (
        /* Traditional Full Screen Ken Burns Crop */
        <AnimatePresence mode="wait">
          <motion.img
            key={safeIndex}
            src={activeImage}
            alt={`Car Slide ${safeIndex}`}
            className="absolute inset-0 w-full h-full object-cover origin-center"
            variants={kenBurnsVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            referrerPolicy="no-referrer"
          />
        </AnimatePresence>
      )}

      {/* Mode Control Toggle Floating Button */}
      <div className="absolute top-24 right-5 z-35">
        <button
          onClick={(e) => {
            e.stopPropagation();
            setAiExpansion(!aiExpansion);
          }}
          className={`p-2.5 rounded-full backdrop-blur-md border shadow-lg transition-all active:scale-90 flex items-center justify-center ${
            aiExpansion 
              ? 'bg-amber-400/20 text-amber-800 border-amber-400/40 hover:bg-amber-400/30' 
              : 'bg-white/10 text-neutral-800 border-neutral-200 hover:bg-neutral-50'
          }`}
          title={aiExpansion ? 'Mostra a Tutto Schermo' : 'Attiva Reel Cover AI'}
          id="toggle-ai-reel-cover-btn"
        >
          {aiExpansion ? <Maximize2 size={13} /> : <Sparkles size={13} className="animate-pulse" />}
        </button>
      </div>

      {/* Dot Indicators at the top */}
      {images.length > 1 && (
        <div className="absolute top-15 left-0 right-0 z-20 flex justify-center gap-1 px-10 pointer-events-none">
          {images.map((_, i) => (
            <div
              key={i}
              className="h-1 flex-1 max-w-[32px] rounded-full overflow-hidden bg-black/20"
            >
              <div
                className={`h-full bg-black transition-all duration-300 ${
                  i === safeIndex ? 'w-full' : 'w-0'
                }`}
                style={{
                  transitionDuration: i === safeIndex ? '5500ms' : '250ms',
                  transitionTimingFunction: 'linear',
                }}
              />
            </div>
          ))}
        </div>
      )}

      {/* Swipe Assist Tap Areas (For clicks on non-touch screens) */}
      <div
        className="absolute inset-y-0 right-0 w-1/5 z-15 cursor-pointer"
        onClick={(e) => {
          e.stopPropagation();
          onChangeIndex((currentIndex + 1) % images.length);
        }}
      />
      <div
        className="absolute inset-y-0 left-0 w-1/5 z-15 cursor-pointer"
        onClick={(e) => {
          e.stopPropagation();
          onChangeIndex((currentIndex - 1 + images.length) % images.length);
        }}
      />
    </div>
  );
});
