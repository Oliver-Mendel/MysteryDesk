"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Mail,
  FolderOpen,
  FileText,
  LogOut,
  Settings,
  Shield,
  Users,
  Radio,
} from "lucide-react";
import type { UserRole } from "@/lib/types";

interface AppShellProps {
  role: UserRole;
  displayName: string;
  sessionTitle: string;
  children: React.ReactNode;
}

export function AppShell({ role, displayName, sessionTitle, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const isAdmin = role === "admin";
  const navItems = isAdmin
    ? [
        { href: "/admin/emails", label: "Correspondence", icon: Mail },
        { href: "/admin/characters", label: "Characters", icon: Users },
        { href: "/admin/artifacts", label: "Files", icon: FolderOpen },
        { href: "/admin/settings", label: "Settings", icon: Settings },
      ]
    : [
        { href: "/inbox", label: "Messages", icon: Mail },
        { href: "/artifacts", label: "Files", icon: FolderOpen },
        { href: "/notes", label: "Case Log", icon: FileText },
      ];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg)] md:flex-row">
      {/* Desktop Sidebar (MDT Rail) */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] md:flex">
        {/* Brand Header */}
        <div className="dc-header-bar border-b border-[var(--border)] px-4 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--badge)]/50 bg-[var(--badge)]/10 text-[var(--badge)]">
              <Shield className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-tight text-[var(--text)]">
                Detective<span className="text-blue-400">Connect</span>
              </div>
              <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-[var(--muted)]">
                {isAdmin ? "Dispatch RMS" : "Field MDT"}
              </div>
            </div>
          </div>
        </div>

        {/* Active Case File Strip */}
        <div className="border-b border-[var(--border)] bg-[var(--bg)]/60 px-4 py-3">
          <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-[var(--muted)]">
            Active Case File
          </div>
          <h1 className="mt-0.5 truncate text-sm font-semibold text-[var(--text)]">
            {sessionTitle}
          </h1>
          <div className="mt-1.5 flex items-center justify-between font-mono text-[10px]">
            <span className="truncate uppercase tracking-wider text-blue-300/90">
              {displayName}
            </span>
            <span className="flex shrink-0 items-center gap-1 text-emerald-400">
              <Radio className="h-3 w-3" />
              LIVE
            </span>
          </div>
        </div>

        {/* Navigation Modules */}
        <div className="px-4 pt-4 pb-1 font-mono text-[9px] uppercase tracking-[0.18em] text-[var(--muted)]/80">
          Modules
        </div>
        <nav className="flex-1 space-y-1 px-2.5 py-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "border-[var(--accent)]/50 bg-[var(--accent-dim)] text-white"
                    : "border-transparent text-[var(--muted)] hover:border-[var(--border)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-blue-400" : ""}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Status & Sign Out */}
        <div className="border-t border-[var(--border)] bg-[var(--bg)]/40 p-3">
          <div className="mb-2 flex items-center justify-between px-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--muted)]/75">
            <span>Encrypted</span>
            <span className="flex items-center gap-1 text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Connected
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 py-2 text-xs font-medium uppercase tracking-wider text-[var(--muted)] transition hover:border-[var(--muted)]/50 hover:text-[var(--text)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="dc-header-bar sticky top-0 z-20 flex items-center justify-between border-b border-[var(--border)] px-3.5 py-2.5 backdrop-blur md:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--badge)]/50 bg-[var(--badge)]/10 text-[var(--badge)]">
            <Shield className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold leading-tight tracking-tight text-[var(--text)]">
              Detective<span className="text-blue-400">Connect</span>
            </div>
            <div className="truncate font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--muted)]">
              {sessionTitle} · {displayName}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          aria-label="Sign out"
          className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/70 p-2 text-[var(--muted)] hover:text-[var(--text)]"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </header>

      {/* Main Content */}
      <main className="min-w-0 flex-1 pb-20 md:pb-0">{children}</main>

      {/* Mobile Bottom Nav */}
      <nav className="dc-header-bar fixed inset-x-0 bottom-0 z-20 flex border-t border-[var(--border)] backdrop-blur md:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center justify-center gap-1 border-t-2 py-2 text-[11px] font-medium transition ${
                active
                  ? "border-[var(--accent)] text-blue-300"
                  : "border-transparent text-[var(--muted)]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
