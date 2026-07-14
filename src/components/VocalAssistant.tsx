import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, X, Send, Loader2, Sparkles } from 'lucide-react';
import { CarFilters } from '../types';

interface VocalAssistantProps {
  onApplyFilters: (filters: CarFilters) => void;
  showToast: (msg: string) => void;
  activeFilters: CarFilters;
  inline?: boolean;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
}

export const VocalAssistant: React.FC<VocalAssistantProps> = ({
  onApplyFilters,
  showToast,
  activeFilters,
  inline = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [queryText, setQueryText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);

  // ChatGPT messages history state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Ciao! Sono Guido, il tuo consulente auto AI. Che tipo di vettura stai cercando oggi?',
    },
  ]);

  const recognitionRef = useRef<any>(null);
  const isEngineActiveRef = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const renderMessageText = (text: string) => {
    const lines = text.split('\n');
    return (
      <div className="flex flex-col gap-2">
        {lines.map((line, i) => {
          let currentLine = line;
          
          // Check for bullet list item
          const isBullet = currentLine.trim().startsWith('-') || currentLine.trim().startsWith('*');
          if (isBullet) {
            currentLine = currentLine.replace(/^[\s-*]+/, '');
          }

          // Replace **text** with bold strong elements
          const parts = [];
          const regex = /\*\*([^*]+)\*\*/g;
          let match;
          let lastIndex = 0;
          
          while ((match = regex.exec(currentLine)) !== null) {
            const before = currentLine.substring(lastIndex, match.index);
            if (before) parts.push(before);
            parts.push(<strong key={match.index} className="font-semibold text-neutral-900">{match[1]}</strong>);
            lastIndex = regex.lastIndex;
          }
          const remaining = currentLine.substring(lastIndex);
          if (remaining) parts.push(remaining);

          const content = parts.length > 0 ? parts : currentLine;

          if (isBullet) {
            return (
              <div key={i} className="flex items-start gap-2 pl-1.5 py-0.5">
                <span className="text-blue-500 mt-1.5 shrink-0 text-xs">•</span>
                <span className="text-neutral-700 leading-relaxed text-sm">{content}</span>
              </div>
            );
          }

          return (
            <p key={i} className="text-neutral-800 leading-relaxed text-sm">
              {content}
            </p>
          );
        })}
      </div>
    );
  };

  // Auto-scroll to bottom of conversation
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isProcessing]);

  useEffect(() => {
    try {
      // Check Speech Recognition support
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      
      if (!SpeechRecognition) {
        setSpeechSupported(false);
      } else {
        const rec = new SpeechRecognition();
        rec.continuous = false;
        rec.interimResults = false;
        rec.lang = 'it-IT';

        rec.onstart = () => {
          setIsListening(true);
          isEngineActiveRef.current = true;
        };

        rec.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          setQueryText(transcript);
          setIsListening(false);
          isEngineActiveRef.current = false;
          showToast('Voce trascritta! Tocca invia per cercare.');
        };

        rec.onerror = (event: any) => {
          console.warn('Speech recognition status:', event.error);
          setIsListening(false);
          isEngineActiveRef.current = false;
          
          if (event.error === 'no-speech') {
            showToast('Nessun comando vocale rilevato. Riprova o scrivi la tua ricerca.');
          } else if (event.error === 'not-allowed' || event.error === 'permission-denied') {
            showToast('Accesso al microfono non consentito. Puoi comunque scrivere la ricerca.');
          } else if (event.error === 'aborted') {
            console.log('Riconoscimento vocale annullato.');
          } else {
            showToast('Il microfono non è disponibile. Puoi digitare la tua richiesta nella casella di testo!');
          }
        };

        rec.onend = () => {
          setIsListening(false);
          isEngineActiveRef.current = false;
        };

        recognitionRef.current = rec;
      }
    } catch (err) {
      console.warn('Failed to initialize SpeechRecognition safely:', err);
      setSpeechSupported(false);
    }
  }, []);

  const toggleListening = () => {
    if (!speechSupported) {
      showToast('Riconoscimento vocale non supportato in questo browser. Puoi scrivere la query!');
      return;
    }

    if (isListening || isEngineActiveRef.current) {
      try {
        recognitionRef.current?.stop();
      } catch (err) {
        console.warn('Error stopping recognition:', err);
      }
      setIsListening(false);
      isEngineActiveRef.current = false;
    } else {
      setQueryText('');
      try {
        recognitionRef.current?.start();
        isEngineActiveRef.current = true;
        setIsListening(true);
      } catch (err: any) {
        console.warn('Failed to start recognition, checking if already active:', err);
        if (err.message?.includes('already started') || err.name === 'InvalidStateError') {
          isEngineActiveRef.current = true;
          setIsListening(true);
        } else {
          try {
            recognitionRef.current?.abort();
          } catch (abortErr) {}
          isEngineActiveRef.current = false;
          setIsListening(false);
          setTimeout(() => {
            try {
              recognitionRef.current?.start();
              isEngineActiveRef.current = true;
              setIsListening(true);
            } catch (retryErr) {
              console.error('Retry speech recognition start failed:', retryErr);
            }
          }, 150);
        }
      }
    }
  };

  const handleSendQuery = async (textToSend: string) => {
    const text = textToSend || queryText;
    if (!text.trim()) {
      showToast('Inserisci o detta una richiesta');
      return;
    }

    // Add user message to state
    const userMsgId = `user-${Date.now()}`;
    const newMessages = [...messages, { id: userMsgId, sender: 'user' as const, text: text }];
    setMessages(newMessages);
    setQueryText('');
    setIsProcessing(true);

    try {
      const response = await fetch('/api/search/vocal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: text,
          history: newMessages.map(m => ({ sender: m.sender, text: m.text })),
          activeFilters: activeFilters
        }),
      });

      if (!response.ok) {
        throw new Error('Errore nella risposta del server');
      }

      const data = await response.json();
      const assistantResponse = data.response || 'Ecco i risultati per la tua ricerca.';
      const filters = data.filters;

      // Add assistant message to state
      setMessages(prev => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          sender: 'assistant',
          text: assistantResponse,
        },
      ]);

      if (filters) {
        const sanitizeVal = (val: any) => {
          if (!val) return '';
          const lower = String(val).toLowerCase().trim();
          if (['null', 'undefined', 'qualsiasi', 'non specificato', 'non specificata', 'n/d', 'nd', 'tutti', 'tutte', 'tutto', 'all', 'nessuno', 'nessuna'].includes(lower)) {
            return '';
          }
          return String(val).trim();
        };

        const finalFilters: CarFilters = {
          marca: sanitizeVal(filters.marca) || activeFilters.marca || '',
          modello: sanitizeVal(filters.modello) || activeFilters.modello || '',
          fuel: (sanitizeVal(filters.fuel) || activeFilters.fuel || '').toLowerCase(),
          min_price: sanitizeVal(filters.min_price) || activeFilters.min_price || '',
          max_price: sanitizeVal(filters.max_price) || activeFilters.max_price || '',
          search: sanitizeVal(filters.search) || activeFilters.search || '',
          source: activeFilters.source || 'all',
          max_km: Number(filters.max_km) || activeFilters.max_km || 250000,
          regione: activeFilters.regione || '',
          provincia: activeFilters.provincia || '',
        };

        // Apply filters to real-time feed in the background!
        onApplyFilters(finalFilters);
        showToast('Filtri di ricerca aggiornati con successo!');
      }
    } catch (err) {
      console.error(err);
      setMessages(prev => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          sender: 'assistant',
          text: 'Scusami, ho riscontrato un piccolo problema nell\'analizzare la tua richiesta. Riprova con una richiesta diversa!',
        },
      ]);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      {/* Floating Trigger Button: Chiedi a Guido AI */}
      {!inline && (
        <button
          onClick={() => {
            setIsOpen(true);
          }}
          className="fixed bottom-26 right-6 md:absolute md:bottom-26 md:right-6 z-40 p-4 rounded-full bg-blue-600 text-white shadow-lg border border-blue-700 active:scale-95 transition-all hover:bg-blue-500 flex items-center justify-center cursor-pointer group"
          title="Chiedi a Guido AI"
          id="vocal-assistant-trigger-btn"
        >
          <Mic size={24} className="text-white group-hover:scale-110 transition-transform" />
          <span className="absolute right-14 bg-blue-600 text-white text-xs font-semibold px-3 py-1.5 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-md pointer-events-none border border-blue-700">
            Chiedi a Guido AI
          </span>
        </button>
      )}

      {inline ? (
        <div className="w-full h-[400px] flex flex-col bg-[#f4f4f5] overflow-hidden rounded-b-3xl">
          {/* Chat messages area */}
          <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-4 font-sans">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'} items-start gap-2.5`}
                >
                  {!isUser && (
                    <div className="w-7 h-7 rounded-full bg-neutral-900 text-amber-400 flex items-center justify-center font-bold text-[11px] shrink-0 select-none shadow-sm border border-neutral-800">
                      G
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      isUser
                        ? 'bg-neutral-900 text-white rounded-tr-sm shadow-sm whitespace-pre-line'
                        : 'bg-white text-neutral-800 rounded-tl-sm border border-neutral-200/80 shadow-sm'
                    }`}
                  >
                    {isUser ? msg.text : renderMessageText(msg.text)}
                  </div>
                </div>
              );
            })}

            {/* Loading typing bubble */}
            {isProcessing && (
              <div className="flex justify-start items-start gap-2.5">
                <div className="w-7 h-7 rounded-full bg-neutral-900 text-amber-400 flex items-center justify-center font-bold text-[11px] shrink-0 select-none shadow-sm animate-pulse border border-neutral-800">
                  G
                </div>
                <div className="bg-white text-neutral-500 rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-xs border border-neutral-200/80 shadow-sm flex items-center gap-1.5">
                  <Loader2 size={12} className="animate-spin text-amber-500" />
                  <span>Guido sta analizzando...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Bottom writing bar */}
          <div className="border-t border-neutral-200/60 bg-[#f4f4f5] px-3 py-3 shrink-0">
            <div className="relative flex items-center bg-white border border-neutral-200 rounded-full px-4 py-2.5 shadow-sm focus-within:border-neutral-400 focus-within:shadow transition duration-200">
              <input
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && queryText.trim()) {
                    handleSendQuery(queryText);
                  }
                }}
                placeholder="Chiedi a Guido AI..."
                className="flex-1 bg-transparent text-xs text-neutral-800 focus:outline-none placeholder-neutral-400 pr-18 font-sans"
                disabled={isProcessing}
              />
              <div className="absolute right-1.5 flex items-center gap-1">
                <button
                  onClick={toggleListening}
                  className={`p-1.5 rounded-full transition duration-150 ${
                    isListening
                      ? 'bg-red-500 text-white animate-pulse shadow-md shadow-red-500/20'
                      : 'text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100'
                  }`}
                  title={isListening ? 'Interrompi ascolto' : 'Parla'}
                  disabled={isProcessing}
                >
                  <Mic size={15} />
                </button>
                <button
                  onClick={() => handleSendQuery(queryText)}
                  disabled={isProcessing || !queryText.trim()}
                  className="p-2 rounded-full bg-neutral-950 text-white hover:bg-neutral-800 active:scale-95 transition disabled:opacity-20 disabled:pointer-events-none"
                >
                  <Send size={11} />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ChatGPT-style Interactive Overlay */
        <AnimatePresence>
          {isOpen && (
            <div className="absolute inset-0 z-[10000] flex flex-col bg-[#f4f4f5] overflow-hidden">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 30 }}
                transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                className="w-full h-full bg-[#f4f4f5] text-neutral-800 flex flex-col overflow-hidden relative"
              >
                {/* Header */}
                <div className="h-16 flex items-center justify-between px-6 border-b border-neutral-200/60 bg-[#f4f4f5] shrink-0">
                  <span className="text-base font-semibold text-neutral-800 font-sans tracking-tight">
                    Chiedi a Guido Ai
                  </span>
                  <button
                    onClick={() => setIsOpen(false)}
                    className="p-1.5 rounded-full hover:bg-neutral-200 text-neutral-500 hover:text-neutral-800 transition"
                    title="Chiudi"
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Chat messages area */}
                <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-4 font-sans">
                  {messages.map((msg) => {
                    const isUser = msg.sender === 'user';
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isUser ? 'justify-end' : 'justify-start'} items-start gap-3`}
                      >
                        {!isUser && (
                          <div className="w-8 h-8 rounded-full bg-neutral-900 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0 select-none shadow-sm border border-neutral-800">
                            G
                          </div>
                        )}
                        <div
                          className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                            isUser
                              ? 'bg-neutral-900 text-white rounded-tr-sm shadow-sm whitespace-pre-line'
                              : 'bg-white text-neutral-800 rounded-tl-sm border border-neutral-200/80 shadow-sm'
                          }`}
                        >
                          {isUser ? msg.text : renderMessageText(msg.text)}
                        </div>
                      </div>
                    );
                  })}

                  {/* Loading typing bubble */}
                  {isProcessing && (
                    <div className="flex justify-start items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-neutral-900 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0 select-none shadow-sm animate-pulse border border-neutral-800">
                        G
                      </div>
                      <div className="bg-white text-neutral-500 rounded-2xl rounded-tl-sm px-4 py-3.5 text-sm border border-neutral-200/80 shadow-sm flex items-center gap-2">
                        <Loader2 size={14} className="animate-spin text-amber-500" />
                        <span>Guido sta analizzando...</span>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Bottom writing bar */}
                <div className="border-t border-neutral-200/60 bg-[#f4f4f5] px-4 py-4 pb-6 shrink-0">
                  <div className="relative flex items-center bg-white border border-neutral-200 rounded-full px-5 py-3 shadow-sm focus-within:border-neutral-400 focus-within:shadow transition duration-200">
                    <input
                      type="text"
                      value={queryText}
                      onChange={(e) => setQueryText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && queryText.trim()) {
                          handleSendQuery(queryText);
                        }
                      }}
                      placeholder="Chiedi a Guido AI..."
                      className="flex-1 bg-transparent text-sm text-neutral-800 focus:outline-none placeholder-neutral-400 pr-24 font-sans"
                      disabled={isProcessing}
                    />
                    <div className="absolute right-2 flex items-center gap-1.5">
                      <button
                        onClick={toggleListening}
                        className={`p-2 rounded-full transition duration-150 ${
                          isListening
                            ? 'bg-red-500 text-white animate-pulse shadow-md shadow-red-500/20'
                            : 'text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100'
                        }`}
                        title={isListening ? 'Interrompi ascolto' : 'Parla'}
                        disabled={isProcessing}
                      >
                        <Mic size={18} />
                      </button>
                      <button
                        onClick={() => handleSendQuery(queryText)}
                        disabled={isProcessing || !queryText.trim()}
                        className="p-2.5 rounded-full bg-neutral-950 text-white hover:bg-neutral-800 active:scale-95 transition disabled:opacity-20 disabled:pointer-events-none"
                      >
                        <Send size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      )}
    </>
  );
};
