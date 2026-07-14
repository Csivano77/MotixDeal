import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Send, User } from 'lucide-react';
import { Comment } from '../types';

interface CommentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  comments: Comment[];
  onAddComment: (commentText: string) => void;
  carName: string;
}

export const CommentDrawer: React.FC<CommentDrawerProps> = ({
  isOpen,
  onClose,
  comments,
  onAddComment,
  carName,
}) => {
  const [newComment, setNewComment] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    onAddComment(newComment.trim());
    setNewComment('');
  };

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

          {/* Drawer container */}
          <motion.div
            className="absolute bottom-0 left-0 right-0 h-[60%] bg-white rounded-t-3xl z-50 flex flex-col overflow-hidden border-t border-neutral-200"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          >
            {/* Header handle */}
            <div className="flex justify-center py-2.5">
              <div className="w-12 h-1 rounded-full bg-neutral-300" />
            </div>

            {/* Title & Close */}
            <div className="flex items-center justify-between px-5 pb-4 border-b border-neutral-100">
              <div>
                <h3 className="text-neutral-900 font-medium text-base">Commenti</h3>
                <p className="text-neutral-500 text-xs font-mono">{carName}</p>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 transition"
                id="close-comments-btn"
              >
                <X size={18} />
              </button>
            </div>

            {/* Comments List */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {comments.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-8">
                  <div className="w-12 h-12 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-400 mb-2">
                    <User size={24} />
                  </div>
                  <p className="text-neutral-500 text-sm">Nessun commento ancora</p>
                  <p className="text-neutral-400 text-xs mt-1">Sii il primo a commentare questa auto!</p>
                </div>
              ) : (
                comments.map((comment) => (
                  <div key={comment.id} className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-neutral-100 border border-neutral-200 flex items-center justify-center text-neutral-600 font-bold text-xs shrink-0 uppercase">
                      {comment.username.slice(0, 2)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-baseline justify-between mb-1">
                        <span className="text-xs font-semibold text-neutral-800">@{comment.username}</span>
                        <span className="text-[10px] text-neutral-400 font-mono">{comment.timestamp}</span>
                      </div>
                      <p className="text-sm text-neutral-600 break-words leading-relaxed">{comment.text}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Comment Form */}
            <form
              onSubmit={handleSubmit}
              className="p-4 bg-neutral-50 border-t border-neutral-100 flex gap-2 items-center"
            >
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Aggiungi un commento pubblico..."
                className="flex-1 bg-white text-neutral-900 text-sm px-4 py-3 rounded-full border border-neutral-200 focus:outline-none focus:border-neutral-400 placeholder-neutral-400"
                id="comment-input"
              />
              <button
                type="submit"
                disabled={!newComment.trim()}
                className="w-10 h-10 rounded-full bg-neutral-900 text-white flex items-center justify-center hover:bg-neutral-800 transition disabled:opacity-40 disabled:hover:bg-neutral-900 shrink-0"
                id="send-comment-btn"
              >
                <Send size={16} />
              </button>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
