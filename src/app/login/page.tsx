"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

export default function LoginPage() {
  const { user, loading, signInWithGoogle } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) router.replace("/chat");
  }, [user, loading, router]);

  return (
    <div
      className="min-h-screen flex items-center justify-center relative overflow-hidden noise-overlay"
      style={{ background: "var(--cream)" }}
    >
      {/* Decorative background elements */}
      <div
        className="absolute top-[-120px] right-[-80px] w-[500px] h-[500px] rounded-full opacity-20"
        style={{
          background: "radial-gradient(circle, var(--gold), transparent 70%)",
        }}
      />
      <div
        className="absolute bottom-[-100px] left-[-60px] w-[400px] h-[400px] rounded-full opacity-15"
        style={{
          background: "radial-gradient(circle, var(--accent), transparent 70%)",
        }}
      />

      {/* Decorative lines */}
      <div className="absolute top-8 left-8 flex gap-1 opacity-20">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="w-1 rounded-full"
            style={{ height: `${20 + i * 8}px`, background: "var(--ink-400)" }}
          />
        ))}
      </div>
      <div className="absolute bottom-8 right-8 flex gap-1 opacity-20">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="w-1 rounded-full"
            style={{ height: `${36 - i * 8}px`, background: "var(--ink-400)" }}
          />
        ))}
      </div>

      {/* Main card */}
      <div
        className="page-enter relative z-10 flex flex-col items-center"
        style={{ maxWidth: "400px", width: "100%", padding: "0 24px" }}
      >
        {/* Logo mark */}
        <div className="mb-8 relative">
          <div
            className="w-16 h-16 flex items-center justify-center rounded-2xl rotate-3"
            style={{
              background: "var(--ink-950)",
              boxShadow: "4px 4px 0px var(--accent)",
            }}
          >
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <path
                d="M6 8C6 6.9 6.9 6 8 6h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H10l-4 4V8z"
                fill="var(--cream)"
              />
              <circle cx="11" cy="14" r="1.5" fill="var(--ink-950)" />
              <circle cx="16" cy="14" r="1.5" fill="var(--ink-950)" />
              <circle cx="21" cy="14" r="1.5" fill="var(--ink-950)" />
            </svg>
          </div>
        </div>

        <h1
          className="font-display text-center mb-2"
          style={{
            fontSize: "2.5rem",
            fontWeight: 600,
            color: "var(--ink-950)",
            lineHeight: 1.1,
          }}
        >
          ChatDom
        </h1>
        <p
          className="text-center mb-10"
          style={{
            color: "var(--ink-600)",
            fontSize: "1rem",
            fontWeight: 300,
            letterSpacing: "0.02em",
          }}
        >
          Private conversations, beautifully crafted
        </p>

        {/* Card */}
        <div
          className="w-full rounded-2xl p-8"
          style={{
            background: "#ffffff",
            boxShadow:
              "0 4px 32px rgba(30,28,23,0.08), 0 1px 4px rgba(30,28,23,0.04)",
            border: "1px solid var(--ink-100)",
          }}
        >
          <p
            className="text-center mb-6 text-sm"
            style={{ color: "var(--ink-600)", fontWeight: 400 }}
          >
            Sign in to start chatting
          </p>

          <button
            onClick={signInWithGoogle}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 py-3 px-6 rounded-xl transition-all duration-200 hover:shadow-md active:scale-95"
            style={{
              background: "var(--ink-950)",
              color: "var(--cream)",
              fontFamily: "DM Sans, sans-serif",
              fontSize: "0.9375rem",
              fontWeight: 500,
              border: "none",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.7 : 1,
            }}
          >
            {/* Google icon */}
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path
                d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"
                fill="#4285F4"
              />
              <path
                d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
                fill="#34A853"
              />
              <path
                d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
                fill="#FBBC05"
              />
              <path
                d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
                fill="#EA4335"
              />
            </svg>
            {loading ? "Signing in…" : "Continue with Google"}
          </button>

          <div
            className="mt-6 pt-6 flex items-center gap-3"
            style={{ borderTop: "1px solid var(--ink-100)" }}
          >
            <div
              className="flex-1 h-px"
              style={{ background: "var(--ink-100)" }}
            />
            <span className="text-xs" style={{ color: "var(--ink-400)" }}>
              secure & private
            </span>
            <div
              className="flex-1 h-px"
              style={{ background: "var(--ink-100)" }}
            />
          </div>

          <div className="mt-4 flex justify-center gap-6">
            {["🔒 Encrypted", "⚡ Real-time", "🎨 Beautiful"].map((item) => (
              <span
                key={item}
                className="text-xs"
                style={{ color: "var(--ink-400)" }}
              >
                {item}
              </span>
            ))}
          </div>
        </div>

        <p
          className="mt-8 text-xs text-center"
          style={{ color: "var(--ink-400)" }}
        >
          By signing in, you agree to our Terms of Service
        </p>
      </div>
    </div>
  );
}
