'use client';

import Image from 'next/image';
import { useAuth } from '@/lib/auth-context';
import { LogOut, User } from 'lucide-react';

export default function ProfileSidebar() {
  const { user, signOut } = useAuth();

  if (!user) return null;

  return (
    <div
      className="flex flex-col items-center py-6 px-4 h-full"
      style={{
        background: 'var(--ink-950)',
        width: '72px',
        borderRight: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      {/* App logo */}
      <div className="mb-6">
        <div
          className="w-10 h-10 flex items-center justify-center rounded-xl"
          style={{ background: 'var(--accent)' }}
        >
          <svg width="20" height="20" viewBox="0 0 32 32" fill="none">
            <path d="M6 8C6 6.9 6.9 6 8 6h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H10l-4 4V8z" fill="var(--cream)" />
          </svg>
        </div>
      </div>

      <div className="flex-1" />

      {/* User avatar */}
      <div className="flex flex-col items-center gap-3">
        <div className="relative">
          {user.photoURL ? (
            <Image
              src={user.photoURL}
              alt={user.displayName || ''}
              width={40}
              height={40}
              className="rounded-full"
              style={{ border: '2px solid rgba(255,255,255,0.15)' }}
            />
          ) : (
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ background: 'var(--ink-600)' }}
            >
              <User size={18} color="var(--cream)" />
            </div>
          )}
        </div>

        {/* Sign out */}
        <button
          onClick={signOut}
          title="Sign out"
          className="w-10 h-10 flex items-center justify-center rounded-xl transition-all duration-200 hover:opacity-80 active:scale-90"
          style={{ background: 'rgba(255,255,255,0.06)' }}
        >
          <LogOut size={16} color="var(--ink-400)" />
        </button>
      </div>
    </div>
  );
}
