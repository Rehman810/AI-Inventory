"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, MessageSquare, Package } from "lucide-react";
import { Logo } from "./logo";
import { useShop } from "./shop-provider";

const tabs = [
  { href: "/desk", label: "Talk", icon: MessageSquare },
  { href: "/desk/stock", label: "Stock", icon: Package },
  { href: "/desk/history", label: "Book", icon: BookOpen },
];

export function DeskShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, loading } = useShop();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center gap-3 border-b border-[var(--color-border)] bg-[var(--color-card)]/85 px-4 py-3 backdrop-blur-md">
        <Logo compact />
        <div className="min-w-0">
          <p className="truncate font-display text-[15px] font-semibold text-[var(--color-ink)]">
            {loading ? "Opening book…" : user?.shopName || "Ledger"}
          </p>
          <p className="truncate text-[12px] text-slate-500">
            Speak or type a shop line
          </p>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-[220px] shrink-0 border-r border-[var(--color-border)] bg-[var(--color-card)]/60 lg:block">
          <nav className="flex flex-col gap-1 p-3">
            {tabs.map((tab) => {
              const active =
                tab.href === "/desk" ? pathname === "/desk" : pathname.startsWith(tab.href);
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`flex h-11 items-center gap-2 rounded-sm px-3 text-[14px] font-medium transition-colors duration-200 ${
                    active
                      ? "bg-[var(--color-ink)] text-white"
                      : "text-slate-600 hover:bg-white"
                  }`}
                >
                  <Icon size={16} />
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <main className="flex min-h-0 min-w-0 flex-1 flex-col pb-16 lg:pb-0">
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t border-[var(--color-border)] bg-[var(--color-card)] pb-[env(safe-area-inset-bottom)] lg:hidden">
        {tabs.map((tab) => {
          const active =
            tab.href === "/desk" ? pathname === "/desk" : pathname.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                active ? "text-[var(--color-ink)]" : "text-slate-500"
              }`}
            >
              <Icon size={18} />
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
