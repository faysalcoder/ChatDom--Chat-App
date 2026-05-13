"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import ProfileSidebar from "@/components/ProfileSidebar";
import UserList from "@/components/UserList";
import ChatWindow from "@/components/ChatWindow";
import EmptyState from "@/components/EmptyState";

interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
}

export default function ChatPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [mobileView, setMobileView] = useState<"list" | "chat">("list");

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div
        className="flex items-center justify-center h-screen"
        style={{ background: "var(--cream)" }}
      >
        <div className="flex gap-2">
          <span className="typing-dot" />
          <span className="typing-dot" />
          <span className="typing-dot" />
        </div>
      </div>
    );
  }

  const handleSelectUser = (u: UserProfile) => {
    setSelectedUser(u);
    setMobileView("chat");
  };

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Left rail - profile/nav (hidden on mobile) */}
      <div className="hidden md:flex flex-shrink-0">
        <ProfileSidebar />
      </div>

      {/* User list panel */}
      <div
        className={`flex-shrink-0 ${mobileView === "chat" ? "hidden md:block" : "block"}`}
        style={{ width: "300px", borderRight: "1px solid var(--ink-100)" }}
      >
        {/* Mobile: show profile strip at top */}
        <div
          className="md:hidden flex items-center justify-between px-4 py-3"
          style={{
            background: "var(--ink-950)",
            borderBottom: "1px solid rgba(255,255,255,0.06)",
          }}
        >
          <div className="flex items-center gap-2">
            <div
              className="w-7 h-7 flex items-center justify-center rounded-lg"
              style={{ background: "var(--accent)" }}
            >
              <svg width="14" height="14" viewBox="0 0 32 32" fill="none">
                <path
                  d="M6 8C6 6.9 6.9 6 8 6h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H10l-4 4V8z"
                  fill="var(--cream)"
                />
              </svg>
            </div>
            <span
              className="text-sm font-medium"
              style={{ color: "var(--cream)" }}
            >
              ChatDom
            </span>
          </div>
        </div>

        <div
          style={{ height: "calc(100vh - 0px)" }}
          className="overflow-hidden"
        >
          <UserList
            selectedUser={selectedUser}
            onSelectUser={handleSelectUser}
          />
        </div>
      </div>

      {/* Chat panel */}
      <div
        className={`flex-1 min-w-0 ${mobileView === "list" ? "hidden md:flex" : "flex"} flex-col`}
      >
        {selectedUser ? (
          <ChatWindow
            recipient={selectedUser}
            onBack={() => setMobileView("list")}
          />
        ) : (
          <EmptyState />
        )}
      </div>
    </div>
  );
}
