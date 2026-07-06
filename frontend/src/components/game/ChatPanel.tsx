import { useEffect, useRef, useState } from 'react';
import type { ChatEntry } from '../../types';

const PRESET_EMOJIS = ['😂', '🔥', '👏', '💀', '🤔', '😎', '🥶', '😤'];

interface Props {
  messages: ChatEntry[];
  onSendReaction: (emoji: string) => void;
  onSendChat: (message: string) => void;
  gamemasterId?: string | null;
}

export default function ChatPanel({ messages, onSendReaction, onSendChat, gamemasterId }: Props) {
  const [input, setInput] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    onSendChat(input);
    setInput('');
  }

  return (
    <div
      className="rounded-2xl border border-white/10 bg-game-panel flex flex-col overflow-hidden"
      style={{ height: '260px' }}
    >
      <div className="px-3 py-2 border-b border-white/10">
        <p className="text-xs uppercase tracking-widest text-gray-400">Chat</p>
      </div>

      {/* Emoji reaction buttons */}
      <div className="px-2 py-1.5 flex gap-1 border-b border-white/10 flex-wrap">
        {PRESET_EMOJIS.map(emoji => (
          <button
            key={emoji}
            type="button"
            onClick={() => onSendReaction(emoji)}
            className="text-lg leading-none hover:scale-125 active:scale-95 transition-transform duration-100 p-0.5 rounded"
            title={`React ${emoji}`}
          >
            {emoji}
          </button>
        ))}
      </div>

      {/* Message list */}
      <div ref={listRef} className="flex-1 overflow-y-auto px-2 py-1.5 space-y-1">
        {messages.length === 0 && (
          <p className="text-xs text-gray-600 text-center pt-3">No messages yet</p>
        )}
        {messages.map(msg => {
          if (msg.type === 'system') {
            return (
              <div key={msg.id} className="px-1 py-0.5 text-center">
                <p className="text-xs font-bold text-red-400">{msg.message}</p>
              </div>
            );
          }
          const isGm = !!gamemasterId && msg.userId === gamemasterId;
          return (
            <div key={msg.id} className="flex items-start gap-1.5 min-w-0">
              <span className="text-base shrink-0 leading-none mt-0.5">{msg.avatar}</span>
              <p className="text-xs min-w-0 break-words leading-relaxed">
                <span className={isGm ? 'text-amber-400 font-bold' : 'text-gray-500'}>
                  {isGm && '🎙 '}{msg.username}
                  {isGm && <span className="ml-1 text-amber-500/70 font-normal">[GM]</span>}
                </span>{' '}
                {msg.type === 'reaction' ? (
                  <span className="text-lg leading-none">{msg.message}</span>
                ) : (
                  <span className="text-gray-200">{msg.message}</span>
                )}
              </p>
            </div>
          );
        })}
      </div>

      {/* Text input */}
      <form onSubmit={handleSubmit} className="flex gap-1.5 px-2 py-1.5 border-t border-white/10">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Say something…"
          maxLength={100}
          className="flex-1 min-w-0 bg-white/5 rounded text-xs text-white placeholder-gray-600 px-2 py-1 outline-none focus:ring-1 focus:ring-game-gold/40"
        />
        <button
          type="submit"
          className="text-xs font-bold text-game-gold px-2 py-1 hover:opacity-80 shrink-0"
        >
          Send
        </button>
      </form>
    </div>
  );
}
