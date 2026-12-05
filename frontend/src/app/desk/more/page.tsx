import Link from "next/link";
import { LayoutDashboard, MessageSquare, ScanLine } from "lucide-react";

const links = [
  { href: "/desk/board", label: "Board", hint: "Alerts, mix, today’s book", icon: LayoutDashboard },
  { href: "/desk/ask", label: "Customer ask", hint: "Availability only", icon: MessageSquare },
  { href: "/desk/scan", label: "Scan", hint: "Barcode lookup", icon: ScanLine },
];

export default function MorePage() {
  return (
    <section className="min-h-0 flex-1 overflow-y-auto bg-[linear-gradient(180deg,#fffdf8_0%,#f4f1ea_100%)]">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-3 px-4 py-5">
        <h1 className="font-display text-[22px] font-semibold text-[var(--color-ink)]">More</h1>
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className="flex min-h-16 items-center gap-3 rounded-2xl border border-[var(--color-border)] bg-white px-4 shadow-[var(--shadow-sm)]"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#eef3f9] text-[var(--color-ink)]">
                <Icon size={18} aria-hidden />
              </span>
              <span>
                <span className="block font-display text-[15px] font-semibold text-[var(--color-ink)]">
                  {link.label}
                </span>
                <span className="text-[13px] text-slate-500">{link.hint}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
