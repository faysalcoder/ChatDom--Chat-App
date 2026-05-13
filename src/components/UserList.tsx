"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  collection,
  onSnapshot,
  query,
  orderBy,
  doc,
  getDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";
import { getConversationId, formatTime } from "@/lib/chat-utils";
import { Search, MessageCircle } from "lucide-react";

interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  lastSeen?: any;
}

interface Conversation {
  uid: string;
  displayName: string;
  photoURL: string;
  lastMessage?: string;
  lastMessageTime?: Date;
  unread?: number;
}

interface UserListProps {
  selectedUser: UserProfile | null;
  onSelectUser: (user: UserProfile) => void;
}

export default function UserList({
  selectedUser,
  onSelectUser,
}: UserListProps) {
  const { user } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [conversations, setConversations] = useState<
    Record<string, Conversation>
  >({});
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, "users"));
    const unsub = onSnapshot(q, (snap) => {
      const list: UserProfile[] = [];
      snap.forEach((d) => {
        const data = d.data() as UserProfile;
        if (data.uid !== user.uid) list.push(data);
      });
      setUsers(list);
    });
    return () => unsub();
  }, [user]);

  // Listen to last messages for each conversation
  useEffect(() => {
    if (!user || users.length === 0) return;
    const unsubs: (() => void)[] = [];

    users.forEach((u) => {
      const convId = getConversationId(user.uid, u.uid);
      const convRef = doc(db, "conversations", convId);
      const unsub = onSnapshot(convRef, (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setConversations((prev) => ({
            ...prev,
            [u.uid]: {
              uid: u.uid,
              displayName: u.displayName,
              photoURL: u.photoURL,
              lastMessage: data.lastMessage,
              lastMessageTime: data.lastMessageTime?.toDate(),
            },
          }));
        }
      });
      unsubs.push(unsub);
    });

    return () => unsubs.forEach((u) => u());
  }, [user, users]);

  const filteredUsers = users.filter(
    (u) =>
      u.displayName?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase()),
  );

  // Sort: users with conversations first (by last message time), then others
  const sorted = [...filteredUsers].sort((a, b) => {
    const ca = conversations[a.uid];
    const cb = conversations[b.uid];
    if (ca?.lastMessageTime && cb?.lastMessageTime) {
      return cb.lastMessageTime.getTime() - ca.lastMessageTime.getTime();
    }
    if (ca?.lastMessageTime) return -1;
    if (cb?.lastMessageTime) return 1;
    return (a.displayName || "").localeCompare(b.displayName || "");
  });

  return (
    <div
      className="flex flex-col h-full"
      style={{ background: "var(--paper)" }}
    >
      {/* Header */}
      <div
        className="px-5 pt-6 pb-4"
        style={{ borderBottom: "1px solid var(--ink-100)" }}
      >
        <div className="flex items-center gap-2 mb-4">
          <div
            className="w-7 h-7 flex items-center justify-center rounded-lg"
            style={{ background: "var(--ink-950)" }}
          >
            <MessageCircle size={14} color="var(--cream)" />
          </div>
          <span
            className="font-display font-semibold"
            style={{ fontSize: "1.1rem", color: "var(--ink-950)" }}
          >
            Messages
          </span>
        </div>

        {/* Search */}
        <div className="relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: "var(--ink-400)" }}
          />
          <input
            type="text"
            placeholder="Search people…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl text-sm outline-none transition-all"
            style={{
              background: "var(--cream)",
              border: "1px solid var(--ink-100)",
              color: "var(--ink-800)",
              fontFamily: "DM Sans, sans-serif",
            }}
          />
        </div>
      </div>

      {/* User list */}
      <div className="flex-1 overflow-y-auto py-2">
        {sorted.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full px-6 text-center">
            <div className="text-3xl mb-3">👥</div>
            <p className="text-sm" style={{ color: "var(--ink-400)" }}>
              {search ? "No users found" : "No other users yet"}
            </p>
          </div>
        )}

        {sorted.map((u) => {
          const conv = conversations[u.uid];
          const isSelected = selectedUser?.uid === u.uid;

          return (
            <button
              key={u.uid}
              onClick={() => onSelectUser(u)}
              className="w-full flex items-center gap-3 px-4 py-3 transition-all duration-150 text-left"
              style={{
                background: isSelected ? "var(--ink-950)" : "transparent",
                borderLeft: isSelected
                  ? "3px solid var(--accent)"
                  : "3px solid transparent",
              }}
            >
              <div className="relative flex-shrink-0">
                {u.photoURL ? (
                  <Image
                    src={u.photoURL}
                    alt={u.displayName}
                    width={42}
                    height={42}
                    className="rounded-full"
                    style={{ objectFit: "cover" }}
                  />
                ) : (
                  <div
                    className="w-[42px] h-[42px] rounded-full flex items-center justify-center text-sm font-semibold"
                    style={{
                      background: "var(--ink-200)",
                      color: "var(--ink-800)",
                    }}
                  >
                    {u.displayName?.[0]?.toUpperCase()}
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-sm font-medium truncate"
                    style={{
                      color: isSelected ? "var(--cream)" : "var(--ink-900)",
                    }}
                  >
                    {u.displayName}
                  </span>
                  {conv?.lastMessageTime && (
                    <span
                      className="text-xs flex-shrink-0"
                      style={{
                        color: isSelected ? "var(--ink-300)" : "var(--ink-400)",
                      }}
                    >
                      {formatTime(conv.lastMessageTime)}
                    </span>
                  )}
                </div>
                {conv?.lastMessage && (
                  <p
                    className="text-xs truncate mt-0.5"
                    style={{ color: isSelected ? "white" : "var(--ink-400)" }}
                  >
                    {conv.lastMessage}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
