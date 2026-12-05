"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  MessageSquare,
  MoreHorizontal,
  Package,
  ScanLine,
  ShoppingBag,
} from "lucide-react";
import { BRAND_NAME } from "@/lib/brand";
import { Logo } from "./logo";
import { useShop } from "./shop-provider";

const desktopTabs = [
  { href: "/desk", label: "Talk", hint: "Chat & voice", icon: MessageSquare },
  { href: "/desk/bills", label: "Bill", hint: "Maal Aaya / Bika", icon: ShoppingBag },
  { href: "/desk/board", label: "Board", hint: "Status & alerts", icon: LayoutDashboard },
  { href: "/desk/stock", label: "Stock", hint: "On the shelf", icon: Package },
  { href: "/desk/ask", label: "Ask", hint: "Customer chat", icon: MessageSquare },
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
  "/desk/ask": "Customers only hear availability",
  "/desk/scan": "Look up a line by barcode",
  "/desk/more": "Board, ask, scan",
};

function isActive(pathname: string, href: string) {
  if (href === "/desk") return pathname === "/desk";
  if (href === "/desk/more") {
    return (
      pathname === "/desk/more" ||
      pathname.startsWith("/desk/board") ||
      pathname.startsWith("/desk/ask") ||
      pathname.startsWith("/desk/scan")
    );
  }
  return pathname.startsWith(href);
}

export function DeskShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, loading } = useShop();
  const hint = hints[pathname] ?? "Keep the book with the shop";

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex items-center gap-3 border-b border-[var(--color-border)]/80 bg-white/80 px-4 py-3 backdrop-blur-xl">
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
        <aside className="hidden w-[236px] shrink-0 overflow-y-auto border-r border-[var(--color-border)]/80 bg-white/55 lg:block">
          <nav className="flex flex-col gap-1 p-3">
            {desktopTabs.map((tab) => {
              const active = isActive(pathname, tab.href);
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`flex min-h-12 items-center gap-3 rounded-2xl px-3 py-2 transition-[background-color,color,box-shadow] duration-200 ${
                    active
                      ? "bg-[var(--color-ink)] text-white shadow-[var(--shadow-md)]"
                      : "text-slate-600 hover:bg-white/90"
                  }`}
                >
                  <span
                    className={`grid h-8 w-8 place-items-center rounded-xl ${
                      active ? "bg-white/12" : "bg-[#eef3f9]"
                    }`}
                  >
                    <Icon size={16} aria-hidden />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-[14px] font-semibold">{tab.label}</span>
                    <span className={`text-[11px] ${active ? "text-white/65" : "text-slate-500"}`}>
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
    </div>
  );
}
