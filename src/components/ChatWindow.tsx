'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Image from 'next/image';
import {
  collection, addDoc, onSnapshot, query, orderBy,
  serverTimestamp, doc, setDoc, updateDoc, Timestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth-context';
import { getConversationId, formatTime } from '@/lib/chat-utils';
import {
  Send, ArrowLeft, Smile, Image as ImageIcon, Layers as Sticker,
  Mic, Phone, Video, MoreVertical, Check, CheckCheck, Play, Pause,
} from 'lucide-react';

// ─── Types ──────────────────────────────────────────────────────────────────

interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
}

interface Reaction {
  emoji: string;
  uids: string[];
}

interface Message {
  id: string;
  text: string;
  senderId: string;
  timestamp: Date;
  type: 'text' | 'image' | 'sticker' | 'voice';
  imageUrl?: string;
  stickerCode?: string;
  voiceDuration?: number;
  reactions?: Record<string, Reaction>;
  status?: 'sent' | 'delivered' | 'read';
}

interface ChatWindowProps {
  recipient: UserProfile;
  onBack?: () => void;
}

// ─── Emoji Data ──────────────────────────────────────────────────────────────

const EMOJI_CATEGORIES: Record<string, string[]> = {
  '😊 Smileys': ['😀','😃','😄','😁','😆','😅','😂','🤣','😊','😇','🙂','🙃','😉','😌','😍','🥰','😘','😎','🤩','🥳','😏','😒','😞','😔','😟','😕','🙁','☹️','😣','😖','😫','😩','🥺','😢','😭','😤','😠','😡','🤬','🤯','😳','🥵','🥶','😱'],
  '❤️ Hearts': ['❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❣️','💕','💞','💓','💗','💖','💘','💝'],
  '👋 Hands': ['👋','🤚','🖐️','✋','🖖','👌','🤌','🤏','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','👇','☝️','👍','👎','✊','👊','👏','🙌','👐','🙏','✍️','💅'],
  '🎉 Fun': ['🎉','🎊','🎈','🎁','🎀','🏆','🥇','🥈','🥉','🎆','🎇','✨','🌟','⭐','🌠','🔥','💥','💫','🎯','🎮'],
  '🐶 Animals': ['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🙈','🙉','🙊','🐔','🐧','🦋','🐌','🐞','🐜'],
  '🍕 Food': ['🍕','🍔','🌮','🌯','🥙','🥚','🍳','🥘','🍱','🍣','🍜','🍝','🍧','🧁','🍰','🎂','🍭','🍬','🍫','🍿','🍩','🍪','🌰','🥜'],
};

const STICKER_SETS: Record<string, { code: string; emoji: string; label: string }[]> = {
  '😺 Cats': [
    { code: 'cat_love', emoji: '😻', label: 'Love' },
    { code: 'cat_cry', emoji: '😿', label: 'Crying' },
    { code: 'cat_cool', emoji: '😎', label: 'Cool' },
    { code: 'cat_heart', emoji: '🐱❤️', label: 'Heart' },
    { code: 'cat_sleep', emoji: '😴', label: 'Sleepy' },
    { code: 'cat_angry', emoji: '😾', label: 'Angry' },
  ],
  '🐻 Bears': [
    { code: 'bear_hug', emoji: '🤗🐻', label: 'Hug' },
    { code: 'bear_bye', emoji: '🐻👋', label: 'Bye' },
    { code: 'bear_love', emoji: '🐻❤️', label: 'Love' },
    { code: 'bear_party', emoji: '🐻🎉', label: 'Party' },
    { code: 'bear_cry', emoji: '🐻😢', label: 'Sad' },
    { code: 'bear_cool', emoji: '🐻😎', label: 'Cool' },
  ],
  '🎭 Vibes': [
    { code: 'mood_fire', emoji: '🔥💯', label: 'Fire' },
    { code: 'mood_ok', emoji: '👌✨', label: 'OK' },
    { code: 'mood_wow', emoji: '😱💥', label: 'Wow' },
    { code: 'mood_lol', emoji: '🤣💬', label: 'LOL' },
    { code: 'mood_nope', emoji: '🙅❌', label: 'Nope' },
    { code: 'mood_gg', emoji: '🏆🎮', label: 'GG' },
  ],
  '💌 Love': [
    { code: 'love_kiss', emoji: '😘💋', label: 'Kiss' },
    { code: 'love_heart', emoji: '💖💖', label: 'Hearts' },
    { code: 'love_marry', emoji: '💍❤️', label: 'Love' },
    { code: 'love_blush', emoji: '😊🌸', label: 'Blush' },
    { code: 'love_care', emoji: '🥰✨', label: 'Care' },
    { code: 'love_forever', emoji: '♾️❤️', label: 'Forever' },
  ],
};

const QUICK_REACTIONS = ['❤️','😂','😮','😢','😡','👍','🔥','👏'];

// ─── Sub-components ──────────────────────────────────────────────────────────

function StickerDisplay({ code }: { code: string }) {
  const allStickers = Object.values(STICKER_SETS).flat();
  const sticker = allStickers.find(s => s.code === code);
  return (
    <div className="text-5xl p-2 select-none" style={{ lineHeight: 1.2 }}>
      {sticker?.emoji ?? '🎭'}
    </div>
  );
}

function VoicePlayer({ duration, isSent }: { duration?: number; isSent: boolean }) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const totalSecs = duration || 3;

  const toggle = () => {
    if (playing) {
      setPlaying(false);
      if (timerRef.current) clearInterval(timerRef.current);
    } else {
      setPlaying(true);
      setProgress(0);
      const step = 100 / (totalSecs * 10);
      timerRef.current = setInterval(() => {
        setProgress(p => {
          if (p >= 100) {
            setPlaying(false);
            if (timerRef.current) clearInterval(timerRef.current);
            return 0;
          }
          return p + step;
        });
      }, 100);
    }
  };

  return (
    <div className="flex items-center gap-3 py-1.5 px-1" style={{ minWidth: '160px' }}>
      <button onClick={toggle}
        className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
        style={{ background: isSent ? 'rgba(255,255,255,0.2)' : 'var(--ink-100)' }}>
        {playing
          ? <Pause size={14} color={isSent ? '#fff' : 'var(--ink-800)'} />
          : <Play size={14} color={isSent ? '#fff' : 'var(--ink-800)'} />}
      </button>
      <div className="flex-1 flex flex-col gap-1.5">
        <div className="relative h-1.5 rounded-full overflow-hidden"
          style={{ background: isSent ? 'rgba(255,255,255,0.2)' : 'var(--ink-100)' }}>
          <div className="absolute inset-y-0 left-0 rounded-full transition-all"
            style={{ width: `${progress}%`, background: isSent ? '#fff' : 'var(--accent)' }} />
        </div>
        <span className="text-xs" style={{ color: isSent ? 'rgba(255,255,255,0.7)' : 'var(--ink-400)' }}>
          🎤 {totalSecs}s
        </span>
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function ChatWindow({ recipient, onBack }: ChatWindowProps) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showStickerPanel, setShowStickerPanel] = useState(false);
  const [showReactionBar, setShowReactionBar] = useState<string | null>(null);
  const [activeEmojiCategory, setActiveEmojiCategory] = useState(Object.keys(EMOJI_CATEGORIES)[0]);
  const [activeStickerSet, setActiveStickerSet] = useState(Object.keys(STICKER_SETS)[0]);
  const [recipientTyping, setRecipientTyping] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const convId = user ? getConversationId(user.uid, recipient.uid) : '';

  // Subscribe messages
  useEffect(() => {
    if (!convId) return;
    const q = query(
      collection(db, 'conversations', convId, 'messages'),
      orderBy('timestamp', 'asc')
    );
    return onSnapshot(q, (snap) => {
      const msgs: Message[] = [];
      snap.forEach((d) => {
        const data = d.data();
        msgs.push({
          id: d.id,
          text: data.text || '',
          senderId: data.senderId,
          timestamp: (data.timestamp as Timestamp)?.toDate() ?? new Date(),
          type: data.type || 'text',
          imageUrl: data.imageUrl,
          stickerCode: data.stickerCode,
          voiceDuration: data.voiceDuration,
          reactions: data.reactions,
          status: data.status || 'sent',
        });
      });
      setMessages(msgs);
    });
  }, [convId]);

  // Typing indicator listener
  useEffect(() => {
    if (!convId || !user) return;
    const typingRef = doc(db, 'conversations', convId, 'typing', recipient.uid);
    return onSnapshot(typingRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        const age = Date.now() - (data.at?.toMillis?.() ?? 0);
        setRecipientTyping(age < 4000);
      } else {
        setRecipientTyping(false);
      }
    });
  }, [convId, user, recipient.uid]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, recipientTyping]);

  useEffect(() => {
    inputRef.current?.focus();
    setShowEmojiPicker(false);
    setShowStickerPanel(false);
  }, [recipient]);

  const notifyTyping = useCallback(async () => {
    if (!convId || !user) return;
    try {
      await setDoc(
        doc(db, 'conversations', convId, 'typing', user.uid),
        { at: serverTimestamp() },
        { merge: true }
      );
    } catch { /* silent */ }
  }, [convId, user]);

  const updateConvMeta = async (preview: string) => {
    if (!user) return;
    await setDoc(
      doc(db, 'conversations', convId),
      {
        participants: [user.uid, recipient.uid],
        lastMessage: preview,
        lastMessageTime: serverTimestamp(),
        lastSenderId: user.uid,
      },
      { merge: true }
    );
  };

  const sendMessage = async () => {
    if (!input.trim() || !user || !convId || sending) return;
    const text = input.trim();
    setInput('');
    setSending(true);
    if (inputRef.current) inputRef.current.style.height = 'auto';
    setShowEmojiPicker(false);
    setShowStickerPanel(false);
    try {
      await addDoc(collection(db, 'conversations', convId, 'messages'), {
        text, senderId: user.uid, timestamp: serverTimestamp(), type: 'text', status: 'sent',
      });
      await updateConvMeta(text);
    } catch (err) { console.error(err); }
    finally { setSending(false); }
  };

  const sendSticker = async (code: string, emoji: string) => {
    if (!user || !convId) return;
    setShowStickerPanel(false);
    try {
      await addDoc(collection(db, 'conversations', convId, 'messages'), {
        text: '', senderId: user.uid, timestamp: serverTimestamp(), type: 'sticker', stickerCode: code, status: 'sent',
      });
      await updateConvMeta(`${emoji} Sticker`);
    } catch (err) { console.error(err); }
  };

  const sendImage = async () => {
    if (!imageFile || !user || !convId) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      const dataUrl = e.target?.result as string;
      try {
        await addDoc(collection(db, 'conversations', convId, 'messages'), {
          text: '', senderId: user.uid, timestamp: serverTimestamp(), type: 'image', imageUrl: dataUrl, status: 'sent',
        });
        await updateConvMeta('📷 Photo');
      } catch (err) { console.error(err); }
    };
    reader.readAsDataURL(imageFile);
    setImagePreview(null);
    setImageFile(null);
  };

  const startRecording = () => {
    setRecording(true);
    setRecordingSeconds(0);
    recordTimerRef.current = setInterval(() => {
      setRecordingSeconds(s => {
        if (s >= 59) { stopRecordingOnly(); return 59; }
        return s + 1;
      });
    }, 1000);
  };

  const stopRecordingOnly = () => {
    setRecording(false);
    if (recordTimerRef.current) { clearInterval(recordTimerRef.current); recordTimerRef.current = null; }
  };

  const sendVoice = async (secs: number) => {
    if (!user || !convId) return;
    try {
      await addDoc(collection(db, 'conversations', convId, 'messages'), {
        text: '', senderId: user.uid, timestamp: serverTimestamp(), type: 'voice', voiceDuration: secs || 1, status: 'sent',
      });
      await updateConvMeta('🎤 Voice message');
    } catch (err) { console.error(err); }
  };

  const handleReact = async (msgId: string, emoji: string) => {
    if (!user || !convId) return;
    setShowReactionBar(null);
    const msgRef = doc(db, 'conversations', convId, 'messages', msgId);
    const msg = messages.find(m => m.id === msgId);
    if (!msg) return;
    const existing = msg.reactions?.[emoji];
    const alreadyReacted = existing?.uids.includes(user.uid);
    const newUids = alreadyReacted
      ? (existing?.uids ?? []).filter(u => u !== user.uid)
      : [...(existing?.uids ?? []), user.uid];
    const updatedReactions = { ...(msg.reactions ?? {}) };
    if (newUids.length === 0) delete updatedReactions[emoji];
    else updatedReactions[emoji] = { emoji, uids: newUids };
    try { await updateDoc(msgRef, { reactions: updatedReactions }); } catch (err) { console.error(err); }
  };

  const insertEmoji = (emoji: string) => {
    setInput(prev => prev + emoji);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Group by date
  const grouped: { date: string; msgs: Message[] }[] = [];
  let currentDate = '';
  messages.forEach((msg) => {
    const d = msg.timestamp.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
    if (d !== currentDate) { currentDate = d; grouped.push({ date: d, msgs: [msg] }); }
    else grouped[grouped.length - 1].msgs.push(msg);
  });

  return (
    <div className="flex flex-col h-full" style={{ position: 'relative' }}>

      {/* ── Header ── */}
      <div className="flex items-center gap-3 px-4 py-3 flex-shrink-0" style={{
        background: '#ffffff', borderBottom: '1px solid var(--ink-100)',
        boxShadow: '0 1px 8px rgba(30,28,23,0.05)',
      }}>
        {onBack && (
          <button onClick={onBack} className="mr-1 p-1 rounded-lg transition-colors md:hidden"
            style={{ color: 'var(--ink-600)' }}>
            <ArrowLeft size={20} />
          </button>
        )}
        <div className="relative">
          {recipient.photoURL ? (
            <Image src={recipient.photoURL} alt={recipient.displayName} width={40} height={40}
              className="rounded-full" style={{ objectFit: 'cover' }} />
          ) : (
            <div className="w-10 h-10 rounded-full flex items-center justify-center font-semibold"
              style={{ background: 'var(--ink-200)', color: 'var(--ink-800)' }}>
              {recipient.displayName?.[0]}
            </div>
          )}
          <div className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white"
            style={{ background: '#4ade80' }} />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="font-medium text-sm truncate" style={{ color: 'var(--ink-950)' }}>
            {recipient.displayName}
          </h2>
          <p className="text-xs transition-colors" style={{ color: recipientTyping ? '#4ade80' : 'var(--ink-400)' }}>
            {recipientTyping ? '✍️ typing…' : recipient.email}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button className="w-8 h-8 flex items-center justify-center rounded-lg hover:opacity-70 transition-all"
            style={{ background: 'var(--paper)' }} title="Voice call">
            <Phone size={15} color="var(--ink-600)" />
          </button>
          <button className="w-8 h-8 flex items-center justify-center rounded-lg hover:opacity-70 transition-all"
            style={{ background: 'var(--paper)' }} title="Video call">
            <Video size={15} color="var(--ink-600)" />
          </button>
          <button className="w-8 h-8 flex items-center justify-center rounded-lg hover:opacity-70 transition-all"
            style={{ background: 'var(--paper)' }}>
            <MoreVertical size={15} color="var(--ink-600)" />
          </button>
        </div>
      </div>

      {/* ── Messages ── */}
      <div className="flex-1 overflow-y-auto px-4 py-4" style={{ background: 'var(--cream)' }}
        onClick={() => { setShowEmojiPicker(false); setShowStickerPanel(false); setShowReactionBar(null); }}>

        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="text-5xl mb-4">✉️</div>
            <p className="font-display text-lg mb-1" style={{ color: 'var(--ink-800)' }}>Start the conversation</p>
            <p className="text-sm" style={{ color: 'var(--ink-400)' }}>
              Say hello to {recipient.displayName?.split(' ')[0]} 👋
            </p>
          </div>
        )}

        {grouped.map(({ date, msgs }) => (
          <div key={date}>
            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 h-px" style={{ background: 'var(--ink-100)' }} />
              <span className="text-xs px-3 py-1 rounded-full" style={{
                background: 'var(--paper)', color: 'var(--ink-400)', border: '1px solid var(--ink-100)'
              }}>{date}</span>
              <div className="flex-1 h-px" style={{ background: 'var(--ink-100)' }} />
            </div>

            {msgs.map((msg, i) => {
              const isSent = msg.senderId === user?.uid;
              const prevMsg = i > 0 ? msgs[i - 1] : null;
              const showAvatar = !isSent && (i === 0 || prevMsg?.senderId !== msg.senderId);

              return (
                <div key={msg.id}
                  className={`flex items-end gap-2 mb-1 ${isSent ? 'justify-end' : 'justify-start'}`}
                  style={{ animation: 'slideUp 0.2s ease-out' }}>

                  {!isSent && (
                    <div className="w-7 flex-shrink-0">
                      {showAvatar && recipient.photoURL && (
                        <Image src={recipient.photoURL} alt="" width={28} height={28} className="rounded-full" />
                      )}
                    </div>
                  )}

                  <div className={`flex flex-col ${isSent ? 'items-end' : 'items-start'}`}
                    style={{ maxWidth: msg.type === 'image' ? '240px' : '70%' }}>

                    <div className="relative group">
                      {/* Hover reaction trigger */}
                      <button
                        className="absolute opacity-0 group-hover:opacity-100 transition-opacity z-10 text-sm"
                        style={{
                          top: '50%', transform: 'translateY(-50%)',
                          [isSent ? 'left' : 'right']: '-24px',
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowReactionBar(showReactionBar === msg.id ? null : msg.id);
                          setShowEmojiPicker(false);
                          setShowStickerPanel(false);
                        }}
                      >😊</button>

                      {/* Reaction bar */}
                      {showReactionBar === msg.id && (
                        <div
                          className="absolute z-20 flex gap-1 px-2 py-1.5 rounded-full shadow-lg"
                          style={{
                            background: '#fff', border: '1px solid var(--ink-100)',
                            boxShadow: '0 4px 20px rgba(0,0,0,0.12)',
                            bottom: '100%', marginBottom: '4px',
                            [isSent ? 'right' : 'left']: '0',
                          }}
                          onClick={e => e.stopPropagation()}
                        >
                          {QUICK_REACTIONS.map(emoji => (
                            <button key={emoji}
                              className="text-xl transition-transform hover:scale-125"
                              onClick={() => handleReact(msg.id, emoji)}>
                              {emoji}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Bubble content */}
                      {msg.type === 'text' && (
                        <div className={`px-4 py-2.5 text-sm leading-relaxed ${isSent ? 'bubble-sent' : 'bubble-received'}`}
                          style={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                          {msg.text}
                        </div>
                      )}

                      {msg.type === 'sticker' && (
                        <div className="p-1"><StickerDisplay code={msg.stickerCode!} /></div>
                      )}

                      {msg.type === 'image' && msg.imageUrl && (
                        <div className="rounded-2xl overflow-hidden"
                          style={{ boxShadow: isSent ? 'none' : '0 1px 4px rgba(0,0,0,0.1)' }}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={msg.imageUrl} alt="shared"
                            style={{ maxWidth: '240px', maxHeight: '300px', objectFit: 'cover', display: 'block' }}
                            className="rounded-2xl" />
                        </div>
                      )}

                      {msg.type === 'voice' && (
                        <div className={`${isSent ? 'bubble-sent' : 'bubble-received'}`}
                          style={{ borderRadius: '18px' }}>
                          <VoicePlayer duration={msg.voiceDuration} isSent={isSent} />
                        </div>
                      )}
                    </div>

                    {/* Reactions display */}
                    {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                      <div className="flex gap-1 mt-1 flex-wrap">
                        {Object.entries(msg.reactions).map(([emoji, r]) => (
                          <button key={emoji}
                            onClick={() => handleReact(msg.id, emoji)}
                            className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-xs transition-all hover:scale-110"
                            style={{ background: 'var(--paper)', border: '1px solid var(--ink-100)' }}>
                            <span>{emoji}</span>
                            {r.uids.length > 1 && (
                              <span style={{ color: 'var(--ink-600)' }}>{r.uids.length}</span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Timestamp + read status */}
                    <div className="flex items-center gap-1 mt-1 px-1">
                      <span className="text-xs" style={{ color: 'var(--ink-400)' }}>
                        {formatTime(msg.timestamp)}
                      </span>
                      {isSent && (
                        msg.status === 'read'
                          ? <CheckCheck size={12} color="#4ade80" />
                          : <Check size={12} color="var(--ink-300)" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}

        {/* Typing indicator */}
        {recipientTyping && (
          <div className="flex items-end gap-2 mb-2">
            <div className="w-7 flex-shrink-0">
              {recipient.photoURL && (
                <Image src={recipient.photoURL} alt="" width={28} height={28} className="rounded-full" />
              )}
            </div>
            <div className="bubble-received px-4 py-3 flex gap-1 items-center">
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* ── Emoji Picker ── */}
      {showEmojiPicker && (
        <div className="flex-shrink-0 border-t flex flex-col" style={{
          background: '#fff', borderColor: 'var(--ink-100)', maxHeight: '260px',
        }}>
          <div className="flex gap-1 px-3 pt-2 pb-1 overflow-x-auto flex-shrink-0"
            style={{ borderBottom: '1px solid var(--ink-100)' }}>
            {Object.keys(EMOJI_CATEGORIES).map(cat => (
              <button key={cat} onClick={() => setActiveEmojiCategory(cat)}
                className="flex-shrink-0 px-2 py-1 rounded-full transition-all"
                style={{
                  background: activeEmojiCategory === cat ? 'var(--ink-950)' : 'var(--paper)',
                  color: activeEmojiCategory === cat ? 'var(--cream)' : 'var(--ink-600)',
                  fontSize: '11px', whiteSpace: 'nowrap',
                }}>
                {cat}
              </button>
            ))}
          </div>
          <div className="overflow-y-auto p-3 flex-1">
            <div className="grid gap-1" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(36px, 1fr))' }}>
              {(EMOJI_CATEGORIES[activeEmojiCategory] || []).map(emoji => (
                <button key={emoji} onClick={() => insertEmoji(emoji)}
                  className="text-xl w-9 h-9 flex items-center justify-center rounded-lg hover:scale-125 transition-transform">
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Sticker Panel ── */}
      {showStickerPanel && (
        <div className="flex-shrink-0 border-t flex flex-col" style={{
          background: '#fff', borderColor: 'var(--ink-100)', maxHeight: '260px',
        }}>
          <div className="flex gap-1 px-3 pt-2 pb-1 overflow-x-auto flex-shrink-0"
            style={{ borderBottom: '1px solid var(--ink-100)' }}>
            {Object.keys(STICKER_SETS).map(set => (
              <button key={set} onClick={() => setActiveStickerSet(set)}
                className="flex-shrink-0 px-3 py-1 rounded-full transition-all"
                style={{
                  background: activeStickerSet === set ? 'var(--ink-950)' : 'var(--paper)',
                  color: activeStickerSet === set ? 'var(--cream)' : 'var(--ink-600)',
                  fontSize: '11px', whiteSpace: 'nowrap',
                }}>
                {set}
              </button>
            ))}
          </div>
          <div className="overflow-y-auto p-3 flex-1">
            <div className="grid grid-cols-4 gap-2">
              {(STICKER_SETS[activeStickerSet] || []).map(sticker => (
                <button key={sticker.code} onClick={() => sendSticker(sticker.code, sticker.emoji)}
                  className="flex flex-col items-center gap-1 p-2 rounded-xl transition-all hover:scale-105"
                  style={{ background: 'var(--paper)' }}>
                  <span className="text-3xl">{sticker.emoji}</span>
                  <span style={{ color: 'var(--ink-500)', fontSize: '10px' }}>{sticker.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Image Preview ── */}
      {imagePreview && (
        <div className="absolute inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}>
          <div className="bg-white rounded-2xl overflow-hidden shadow-2xl max-w-sm w-full mx-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imagePreview} alt="preview"
              style={{ maxHeight: '60vh', objectFit: 'contain', width: '100%' }} />
            <div className="p-4 flex gap-3 justify-end" style={{ borderTop: '1px solid var(--ink-100)' }}>
              <button onClick={() => { setImagePreview(null); setImageFile(null); }}
                className="px-4 py-2 rounded-xl text-sm"
                style={{ background: 'var(--paper)', color: 'var(--ink-600)' }}>
                Cancel
              </button>
              <button onClick={sendImage}
                className="px-4 py-2 rounded-xl text-sm flex items-center gap-2"
                style={{ background: 'var(--ink-950)', color: 'var(--cream)' }}>
                <Send size={14} /> Send Photo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Recording indicator ── */}
      {recording && (
        <div className="flex-shrink-0 px-4 py-2 flex items-center gap-3"
          style={{ background: '#fff5f5', borderTop: '1px solid #fed7d7' }}>
          <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: '#ef4444' }} />
          <span className="text-sm font-medium" style={{ color: '#dc2626' }}>
            Recording… {recordingSeconds}s
          </span>
          <div className="flex-1" />
          <button onClick={stopRecordingOnly}
            className="text-xs px-2 py-1 rounded-lg"
            style={{ background: '#fee2e2', color: '#dc2626' }}>
            Cancel
          </button>
          <button onClick={async () => {
            const secs = recordingSeconds;
            stopRecordingOnly();
            await sendVoice(secs);
          }}
            className="text-xs px-3 py-1 rounded-lg font-medium"
            style={{ background: '#dc2626', color: '#fff' }}>
            Send 🎤
          </button>
        </div>
      )}

      {/* ── Input Bar ── */}
      <div className="px-4 py-3 flex-shrink-0"
        style={{ background: '#ffffff', borderTop: '1px solid var(--ink-100)' }}>
        <div className="flex items-end gap-2 rounded-2xl px-3 py-2"
          style={{ background: 'var(--cream)', border: '1px solid var(--ink-200)' }}>

          {/* Left toolbar */}
          <div className="flex items-center gap-0.5 pb-1">
            <button
              onClick={() => { setShowEmojiPicker(!showEmojiPicker); setShowStickerPanel(false); }}
              className="w-8 h-8 flex items-center justify-center rounded-lg transition-all hover:opacity-70"
              title="Emoji"
              style={{ color: showEmojiPicker ? 'var(--accent)' : 'var(--ink-400)' }}>
              <Smile size={18} />
            </button>
            <button
              onClick={() => { setShowStickerPanel(!showStickerPanel); setShowEmojiPicker(false); }}
              className="w-8 h-8 flex items-center justify-center rounded-lg transition-all hover:opacity-70"
              title="Stickers"
              style={{ color: showStickerPanel ? 'var(--accent)' : 'var(--ink-400)' }}>
              <Sticker size={18} />
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-8 h-8 flex items-center justify-center rounded-lg transition-all hover:opacity-70"
              title="Send image"
              style={{ color: 'var(--ink-400)' }}>
              <ImageIcon size={18} />
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setImageFile(file);
                setImagePreview(URL.createObjectURL(file));
                e.target.value = '';
              }} />
          </div>

          {/* Text area */}
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
              notifyTyping();
            }}
            onKeyDown={handleKeyDown}
            placeholder={`Message ${recipient.displayName?.split(' ')[0]}…`}
            rows={1}
            className="flex-1 resize-none outline-none text-sm bg-transparent leading-relaxed py-1"
            style={{
              color: 'var(--ink-950)',
              fontFamily: 'DM Sans, sans-serif',
              maxHeight: '120px',
              overflowY: 'auto',
            }}
          />

          {/* Send or mic */}
          {input.trim() ? (
            <button onClick={sendMessage} disabled={sending}
              className="flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-xl transition-all duration-200 active:scale-90 mb-0.5"
              style={{ background: 'var(--ink-950)', cursor: sending ? 'not-allowed' : 'pointer' }}>
              <Send size={15} color="var(--cream)" strokeWidth={2.5} />
            </button>
          ) : (
            <button
              onMouseDown={startRecording}
              onMouseUp={async () => {
                if (recording) {
                  const secs = recordingSeconds;
                  stopRecordingOnly();
                  if (secs > 0) await sendVoice(secs);
                }
              }}
              onTouchStart={startRecording}
              onTouchEnd={async () => {
                if (recording) {
                  const secs = recordingSeconds;
                  stopRecordingOnly();
                  if (secs > 0) await sendVoice(secs);
                }
              }}
              className="flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-xl transition-all duration-200 active:scale-90 mb-0.5"
              title="Hold to record voice"
              style={{ background: recording ? '#ef4444' : 'var(--ink-100)', cursor: 'pointer' }}>
              <Mic size={15} color={recording ? '#fff' : 'var(--ink-400)'} />
            </button>
          )}
        </div>
        <p className="text-center text-xs mt-1.5" style={{ color: 'var(--ink-300)' }}>
          Enter ↵ send · Shift+Enter new line · Hold 🎤 voice
        </p>
      </div>

      <style jsx global>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
