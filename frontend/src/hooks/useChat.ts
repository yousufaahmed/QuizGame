import { useEffect, useState } from 'react';
import { SOCKET_EVENTS } from '../sockets/events';
import type { ChatEntry, FloatingReaction } from '../types';
import { useSocket } from './useSocket';

let _id = 0;
const uid = () => `chat-${++_id}`;

export interface UseChatResult {
  messages: ChatEntry[];
  floatingReactions: FloatingReaction[];
  sendReaction: (emoji: string) => void;
  sendChat: (message: string) => void;
}

export function useChat(): UseChatResult {
  const socket = useSocket();
  const [messages, setMessages] = useState<ChatEntry[]>([]);
  const [floatingReactions, setFloatingReactions] = useState<FloatingReaction[]>([]);

  useEffect(() => {
    if (!socket) return;
    const tids: ReturnType<typeof setTimeout>[] = [];

    const onReaction = (data: {
      userId: string;
      username: string;
      avatar: string;
      emoji: string;
    }) => {
      const id = uid();
      setMessages(prev =>
        [
          ...prev,
          {
            id,
            userId: data.userId,
            username: data.username,
            avatar: data.avatar,
            message: data.emoji,
            type: 'reaction' as const,
            timestamp: Date.now(),
          },
        ].slice(-50),
      );
      const fid = `f-${id}`;
      setFloatingReactions(prev => [
        ...prev,
        { id: fid, emoji: data.emoji, x: Math.random() * 60 + 20 },
      ]);
      const tid = setTimeout(
        () => setFloatingReactions(prev => prev.filter(r => r.id !== fid)),
        2100,
      );
      tids.push(tid);
    };

    const onChat = (data: {
      id?: string;
      userId: string;
      username: string;
      avatar: string;
      message: string;
      type?: string;
    }) => {
      const msgType = data.type === 'system' ? 'system' : 'chat';
      setMessages(prev =>
        [
          ...prev,
          {
            id: data.id ?? uid(),
            userId: data.userId,
            username: data.username,
            avatar: data.avatar,
            message: data.message,
            type: msgType as 'chat' | 'system',
            timestamp: Date.now(),
          },
        ].slice(-50),
      );
    };

    socket.on(SOCKET_EVENTS.REACTION, onReaction);
    socket.on(SOCKET_EVENTS.CHAT_MESSAGE, onChat);

    return () => {
      socket.off(SOCKET_EVENTS.REACTION, onReaction);
      socket.off(SOCKET_EVENTS.CHAT_MESSAGE, onChat);
      tids.forEach(clearTimeout);
    };
  }, [socket]);

  const sendReaction = (emoji: string) =>
    socket?.emit(SOCKET_EVENTS.SEND_REACTION, { emoji });

  const sendChat = (message: string) => {
    const trimmed = message.trim();
    if (trimmed) socket?.emit(SOCKET_EVENTS.SEND_CHAT, { message: trimmed });
  };

  return { messages, floatingReactions, sendReaction, sendChat };
}
