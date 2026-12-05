"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  LayoutDashboard,
  MessageSquare,
  MoreHorizontal,
  Package,
  PanelLeft,
  PanelLeftClose,
  ScanLine,
  ShoppingBag,
} from "lucide-react";
import { useState } from "react";
import { BRAND_NAME } from "@/lib/brand";
import { Logo } from "./logo";
import { useShop } from "./shop-provider";

const DESK_NAV_KEY = "ledger_desk_nav_collapsed";

const desktopTabs = [
  { href: "/desk", label: "Talk", hint: "Chat & voice", icon: MessageSquare },
  { href: "/desk/bills", label: "Bill", hint: "Maal Aaya / Bika", icon: ShoppingBag },
  { href: "/desk/board", label: "Board", hint: "Status & alerts", icon: LayoutDashboard },
  { href: "/desk/stock", label: "Stock", hint: "On the shelf", icon: Package },
  { href: "/desk/scan", label: "Scan", hint: "Barcode lookup", icon: ScanLine },
];

const mobileTabs = [
  { href: "/desk", label: "Talk", icon: MessageSquare },
  { href: "/desk/bills", label: "Bill", icon: ShoppingBag },
  { href: "/desk/stock", label: "Stock", icon: Package },
  { href: "/desk/more", label: "More", icon: MoreHorizontal },
];

const hints: Record<string, string> = {
  "/desk": "Speak or type a shop line",
  "/desk/board": "Status, mix, alerts, and today’s book",
  "/desk/stock": "What’s on the shelf",
  "/desk/bills": "Scan a bill, check the lines, then confirm",
  "/desk/scan": "Look up a line by barcode",
  "/desk/more": "Board and scan",
};

function isActive(pathname: string, href: string) {
  if (href === "/desk") return pathname === "/desk";
  if (href === "/desk/more") {
    return (
      pathname === "/desk/more" ||
      pathname.startsWith("/desk/board") ||
      pathname.startsWith("/desk/scan")
    );
  }
  return pathname.startsWith(href);
}

export function DeskShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, loading } = useShop();
  const hint = hints[pathname] ?? "Keep the book with the shop";
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem(DESK_NAV_KEY) === "1";
    } catch {
      return false;
    }
  });

  function toggleNav() {
    setCollapsed((value) => {
      const next = !value;
      try {
        window.localStorage.setItem(DESK_NAV_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex items-center gap-2.5 border-b border-[var(--color-border)]/80 bg-white/80 px-4 py-3 backdrop-blur-xl sm:gap-3">
        <button
          type="button"
          onClick={toggleNav}
          className="desk-rail-toggle"
          aria-label={collapsed ? "Expand menu" : "Collapse menu"}
          aria-expanded={!collapsed}
        >
          {collapsed ? <PanelLeft size={18} aria-hidden /> : <PanelLeftClose size={18} aria-hidden />}
        </button>
        <Logo compact />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[16px] font-semibold tracking-tight text-[var(--color-ink)]">
            {loading ? "Opening book…" : user?.shopName || BRAND_NAME}
          </p>
          <p className="truncate text-[12px] text-slate-500">{hint}</p>
        </div>
        <span className="hidden items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50/90 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 sm:inline-flex">
          <span className="relative flex h-1.5 w-1.5">
            <span className="live-dot absolute inset-0 rounded-full bg-emerald-400" />
            <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-500" />
          </span>
          Counter
        </span>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className={`desk-aside ${collapsed ? "is-collapsed" : ""}`}>
          <nav className="desk-aside-nav" aria-label="Desk">
            {desktopTabs.map((tab) => {
              const active = isActive(pathname, tab.href);
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  title={collapsed ? tab.label : undefined}
                  className={`desk-nav-link ${active ? "is-active" : ""}`}
                >
                  <span className="desk-nav-icon">
                    <Icon size={16} aria-hidden />
                  </span>
                  <span className="desk-nav-copy">
                    <span className="desk-nav-title">{tab.label}</span>
                    <span className="desk-nav-hint">{tab.hint}</span>
                  </span>
                </Link>
              );
            })}
          </nav>
          <div className="desk-aside-foot">
            <Link href="/" className="desk-home-link" title={collapsed ? "Go to home" : undefined}>
              <span className="desk-nav-icon">
                <Home size={16} aria-hidden />
              </span>
              <span className="desk-home-label">Go to home</span>
            </Link>
          </div>
        </aside>
        <main className="flex min-h-0 min-w-0 flex-1 flex-col pb-16 lg:pb-0">{children}</main>
      </div>

      <nav
        suppressHydrationWarning
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-[var(--color-border)] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        {mobileTabs.map((tab) => {
          const active = isActive(pathname, tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex h-14 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors duration-200 ${
                active ? "text-[var(--color-ink)]" : "text-slate-500"
              }`}
            >
              <Icon size={20} aria-hidden />
              {tab.label}
            </Link>
          );
        })}
      </nav>

      <Link
        href="/"
        className="fixed bottom-[calc(3.65rem+env(safe-area-inset-bottom))] left-3 z-20 inline-flex h-11 items-center gap-2 rounded-full border border-[var(--color-border)] bg-white/95 px-3 text-[12px] font-semibold text-slate-600 shadow-[var(--shadow-md)] backdrop-blur-sm transition-colors hover:border-[var(--color-ink)] hover:text-[var(--color-ink)] lg:hidden"
      >
        <Home size={16} aria-hidden />
        Home
      </Link>
    </div>
  );
}