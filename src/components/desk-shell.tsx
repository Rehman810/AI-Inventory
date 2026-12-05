"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, LayoutDashboard, MessageSquare, Package } from "lucide-react";
import { Logo } from "./logo";
import { useShop } from "./shop-provider";

const tabs = [
  { href: "/desk", label: "Talk", hint: "Chat & voice", icon: MessageSquare },
  { href: "/desk/board", label: "Board", hint: "Status & analysis", icon: LayoutDashboard },
  { href: "/desk/stock", label: "Stock", hint: "On the shelf", icon: Package },
  { href: "/desk/history", label: "Book", hint: "Day ledger", icon: BookOpen },
];

function isActive(pathname: string, href: string) {
  if (href === "/desk") return pathname === "/desk";
  return pathname.startsWith(href);
}

export function DeskShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, loading } = useShop();
  const onBoard = pathname.startsWith("/desk/board");

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex items-center gap-3 border-b border-[var(--color-border)] bg-white/90 px-4 py-3 backdrop-blur-md">
        <Logo compact />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[16px] font-semibold text-[var(--color-ink)]">
            {loading ? "Opening book…" : user?.shopName || "Ledger"}
          </p>
          <p className="truncate text-[12px] text-slate-500">
            {onBoard ? "Status, mix, and today’s book" : "Speak or type a shop line"}
          </p>
        </div>
        <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 sm:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Counter
        </span>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-[232px] shrink-0 border-r border-[var(--color-border)] bg-white/70 lg:block">
          <nav className="flex flex-col gap-1 p-3">
            {tabs.map((tab) => {
              const active = isActive(pathname, tab.href);
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`flex min-h-12 items-center gap-3 rounded-2xl px-3 py-2 transition-colors duration-200 ${
                    active
                      ? "bg-[var(--color-ink)] text-white shadow-[var(--shadow-sm)]"
                      : "text-slate-600 hover:bg-white"
                  }`}
                >
                  <Icon size={18} aria-hidden />
                  <span className="flex min-w-0 flex-col">
                    <span className="text-[14px] font-semibold">{tab.label}</span>
                    <span className={`text-[11px] ${active ? "text-white/70" : "text-slate-500"}`}>
                      {tab.hint}
                    </span>
                  </span>
                </Link>
              );
            })}
          </nav>
        </aside>
        <main className="flex min-h-0 min-w-0 flex-1 flex-col pb-16 lg:pb-0">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-[var(--color-border)] bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {tabs.map((tab) => {
          const active = isActive(pathname, tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex h-14 flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
                active ? "text-[var(--color-ink)]" : "text-slate-500"
              }`}
            >
              <Icon size={20} aria-hidden />
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
