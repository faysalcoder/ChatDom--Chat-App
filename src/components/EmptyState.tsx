'use client';

import { useAuth } from '@/lib/auth-context';

export default function EmptyState() {
  const { user } = useAuth();

  return (
    <div
      className="flex flex-col items-center justify-center h-full relative overflow-hidden"
      style={{ background: 'var(--cream)' }}
    >
      {/* Subtle background pattern */}
      <div className="absolute inset-0 opacity-[0.03]">
        {[...Array(8)].map((_, i) => (
          <div
            key={i}
            className="absolute border rounded-full"
            style={{
              width: `${(i + 1) * 100}px`,
              height: `${(i + 1) * 100}px`,
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              borderColor: 'var(--ink-950)',
            }}
          />
        ))}
      </div>

      <div className="relative z-10 flex flex-col items-center text-center px-8">
        <div
          className="w-20 h-20 flex items-center justify-center rounded-3xl mb-6 rotate-3"
          style={{ background: 'var(--paper)', boxShadow: '4px 4px 0 var(--ink-200)' }}
        >
          <svg width="36" height="36" viewBox="0 0 32 32" fill="none">
            <path
              d="M6 8C6 6.9 6.9 6 8 6h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H10l-4 4V8z"
              fill="var(--ink-400)"
            />
          </svg>
        </div>

        <h2 className="font-display text-2xl mb-2" style={{ color: 'var(--ink-800)' }}>
          Your conversations
        </h2>
        <p className="text-sm max-w-xs leading-relaxed" style={{ color: 'var(--ink-400)' }}>
          Select a person from the list to start chatting, or wait for someone to reach out to you.
        </p>

        <div className="mt-8 flex items-center gap-2 px-4 py-2 rounded-full" style={{
          background: 'var(--paper)', border: '1px solid var(--ink-100)'
        }}>
          <div className="w-2 h-2 rounded-full animate-pulse-soft" style={{ background: '#4ade80' }} />
          <span className="text-xs" style={{ color: 'var(--ink-600)' }}>
            Signed in as {user?.displayName}
          </span>
        </div>
      </div>
    </div>
  );
}
