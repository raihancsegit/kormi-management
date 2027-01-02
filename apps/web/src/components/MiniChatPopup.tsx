'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Send, X, Minus, Maximize2, CheckCheck, Megaphone } from 'lucide-react';
import { CadreUser, TeamMessage } from '@kormi/shared-types';

interface MiniChatPopupProps {
  currentUser: CadreUser;
  peerId: string; // cadre_id or 'GROUP_ALL'
  peerUser: CadreUser | null;
  messages: TeamMessage[];
  onSendMessage: (text: string, peerId: string, peerName: string, isBroadcast: boolean) => Promise<void>;
  onClose: () => void;
  onExpandFullMessenger: (peerId: string) => void;
}

export const MiniChatPopup: React.FC<MiniChatPopupProps> = ({
  currentUser,
  peerId,
  peerUser,
  messages,
  onSendMessage,
  onClose,
  onExpandFullMessenger
}) => {
  const [minimized, setMinimized] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const isBroadcast = peerId === 'GROUP_ALL';
  const title = isBroadcast ? 'দলীয় টিম ব্রডকাস্ট' : peerUser?.full_name || 'নেতাকর্মী';
  const subtitle = isBroadcast ? 'সকল কর্মী চ্যানেল' : peerUser?.designation_bn || 'সক্রিয়';

  const threadMessages = messages.filter((m) => {
    if (isBroadcast) return m.is_broadcast || m.receiver_id === 'GROUP_ALL';
    return (
      !m.is_broadcast &&
      ((m.sender_id === currentUser.id && m.receiver_id === peerId) ||
        (m.sender_id === peerId && m.receiver_id === currentUser.id))
    );
  });

  useEffect(() => {
    if (!minimized) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [threadMessages.length, minimized, peerId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const txt = draft.trim();
    if (!txt || sending) return;
    setSending(true);
    setDraft('');
    try {
      await onSendMessage(txt, peerId, title, isBroadcast);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-0 right-5 z-50 w-[340px] max-w-[92vw] bg-slate-900 border border-slate-700/90 rounded-t-2xl shadow-2xl shadow-black/70 flex flex-col overflow-hidden">
      {/* Facebook Messenger-style Top Bar */}
      <div
        className="flex items-center justify-between gap-2 px-3 py-2.5 bg-gradient-to-r from-[#006A4E] to-emerald-800 border-b border-emerald-600/40 cursor-pointer select-none"
        onClick={() => setMinimized((m) => !m)}
      >
        <div className="flex items-center gap-2 min-w-0">
          {isBroadcast ? (
            <div className="w-8 h-8 rounded-full bg-amber-500/25 border border-amber-400/60 flex items-center justify-center text-amber-200 shrink-0">
              <Megaphone className="w-4 h-4" />
            </div>
          ) : (
            <div className="relative shrink-0">
              <img
                src={peerUser?.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'}
                alt={title}
                className="w-8 h-8 rounded-full object-cover border border-white/40"
              />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-emerald-900 absolute -bottom-0.5 -right-0.5" />
            </div>
          )}
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-white truncate whitespace-nowrap">{title}</div>
            <div className="text-[10px] text-emerald-100/80 truncate whitespace-nowrap">{subtitle}</div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => onExpandFullMessenger(peerId)}
            className="p-1.5 rounded-lg hover:bg-white/15 text-emerald-100 transition-colors"
            title="পূর্ণ মেসেঞ্জারে খুলুন"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setMinimized((m) => !m)}
            className="p-1.5 rounded-lg hover:bg-white/15 text-emerald-100 transition-colors"
            title="মিনিমাইজ করুন"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-rose-500/30 text-white transition-colors"
            title="বন্ধ করুন"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!minimized && (
        <>
          {/* Chat Messages Thread */}
          <div className="h-[290px] overflow-y-auto p-3 space-y-2.5 bg-obsidian-950/95">
            {threadMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 px-4">
                <span className="text-2xl mb-1.5">💬</span>
                <p className="text-xs font-bold text-slate-300">{title}-এর সাথে কথোপকথন শুরু করুন</p>
                <p className="text-[10px] text-slate-500 mt-1">
                  মেসেজ পাঠালেই তার বেল আইকন ও মেসেঞ্জারে নোটিফিকেশন চলে যাবে।
                </p>
              </div>
            ) : (
              threadMessages.map((m) => {
                const mine = m.sender_id === currentUser.id;
                return (
                  <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                    {!mine && isBroadcast && (
                      <span className="text-[10px] text-emerald-400 font-bold mb-0.5 px-1">
                        {m.sender_name}
                      </span>
                    )}
                    <div
                      className={`max-w-[82%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                        mine
                          ? 'bg-emerald-600 text-white rounded-br-sm'
                          : 'bg-slate-800 text-slate-100 border border-slate-700/70 rounded-bl-sm'
                      }`}
                    >
                      {m.image_data_url && (
                        <img
                          src={m.image_data_url}
                          alt="attachment"
                          className="rounded-lg max-h-36 mb-1.5 object-cover"
                        />
                      )}
                      {m.text && <p className="break-words">{m.text}</p>}
                      <div
                        className={`flex items-center justify-end gap-1 mt-1 text-[9px] ${
                          mine ? 'text-emerald-100/80' : 'text-slate-400'
                        }`}
                      >
                        <span>
                          {(() => {
                            const d = new Date(m.created_at || '');
                            if (Number.isNaN(d.getTime())) return m.created_at;
                            return d.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
                          })()}
                        </span>
                        {mine && <CheckCheck className="w-3 h-3" />}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={endRef} />
          </div>

          {/* Quick Reply Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 p-2.5 bg-slate-900 border-t border-slate-800"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="মেসেজ লিখুন..."
              className="flex-1 bg-slate-950 border border-slate-700/80 focus:border-emerald-500 rounded-full px-3.5 py-1.5 text-xs text-white placeholder-slate-500 outline-none"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              className="w-8 h-8 rounded-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-colors"
              title="পাঠান"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </>
      )}
    </div>
  );
};
