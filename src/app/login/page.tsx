"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Shield, ArrowRight, Loader2, Lock } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!pin.trim()) return;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid access passcode.");
        setLoading(false);
        return;
      }

      if (data.role === "admin") {
        router.push("/admin/emails");
      } else {
        router.push("/inbox");
      }
      router.refresh();
    } catch {
      setError("Network error. Please retry connection.");
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-dvh flex-col bg-[var(--bg)]">
      {/* Top MDT System Bar */}
      <div className="dc-header-bar flex items-center justify-between border-b border-[var(--border)] px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--muted)] sm:px-6">
        <div className="flex items-center gap-2 text-[var(--text)]">
          <Shield className="h-3.5 w-3.5 text-[var(--badge)]" />
          <span className="font-semibold tracking-[0.14em]">
            Detective<span className="text-blue-400">Connect</span>
          </span>
          <span className="hidden text-[var(--muted)] sm:inline">| RMS / MDT</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden sm:inline">TLS 1.3</span>
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Online
          </span>
        </div>
      </div>

      {/* Subtle grid background */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #3b82f6 1px, transparent 1px), linear-gradient(to bottom, #3b82f6 1px, transparent 1px)",
            backgroundSize: "36px 36px",
          }}
        />

        <div className="relative w-full max-w-sm overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
          {/* Thin top accent bar */}
          <div className="h-1 w-full bg-gradient-to-r from-[var(--accent)] via-blue-400 to-[var(--badge)]" />

          <div className="p-6 sm:p-8">
            <div className="mb-6 flex flex-col items-center text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-[var(--badge)]/50 bg-[var(--badge)]/10 text-[var(--badge)]">
                <Shield className="h-7 w-7" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-[var(--text)]">
                Detective<span className="text-blue-400">Connect</span>
              </h1>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
                Investigative Records &amp; Evidence
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="pin"
                  className="mb-1.5 flex items-center justify-between font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]"
                >
                  <span className="flex items-center gap-1.5">
                    <Lock className="h-3 w-3 text-blue-400" />
                    Access Passcode
                  </span>
                  <span className="text-[9px] text-[var(--muted)]/70">UNIT ID</span>
                </label>
                <input
                  id="pin"
                  type="password"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="••••"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-center font-mono text-2xl tracking-[0.38em] text-[var(--text)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25"
                />
              </div>

              {error && (
                <p className="rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3 py-2 text-center font-mono text-[11px] uppercase tracking-wider text-[var(--danger)]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || !pin.trim()}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    Sign In to Terminal
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 border-t border-[var(--border)] pt-3 text-center font-mono text-[9px] uppercase tracking-[0.15em] text-[var(--muted)]/75">
              Authorized Law Enforcement &amp; PI Use Only
              <div className="mt-1 text-[var(--muted)]/55">All Access &amp; Queries Are Logged</div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
