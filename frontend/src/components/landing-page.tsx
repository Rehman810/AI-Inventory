"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowRight,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Mic,
  Package,
  ScanLine,
  ShoppingBag,
  X,
} from "lucide-react";
import { Logo } from "./logo";

const LINES = [
  "5 pepsi from john matabl",
  "Aquafina ki kitni bottles bachi hain?",
  "sold 2 cooking oil 5l",
  "Maal Aaya — confirm the bill",
  "Do you have Red Bull?",
  "8 atta 10kg from city mills",
];

const FEATURES = [
  {
    id: "talk",
    href: "/desk",
    label: "Talk",
    kicker: "Voice and chat",
    title: "One shop line is the whole form.",
    copy: "Urdu or English, mic or keyboard. “5 pepsi from john matabl” writes the shelf. You do not open a spreadsheet.",
    points: ["Speaks both languages", "Mic or typed line", "Stock updates from the sentence"],
    icon: Mic,
  },
  {
    id: "bills",
    href: "/desk/bills",
    label: "Bills",
    kicker: "Maal Aaya / Maal Bika",
    title: "The bill shows before and after. You confirm.",
    copy: "Delivery in, sale out. Ledger AI reads the lines, you check quantities, then the book moves. The model does not write until you say so.",
    points: ["Photo or file of the bill", "Before → after on every line", "You confirm the write"],
    icon: ShoppingBag,
  },
  {
    id: "board",
    href: "/desk/board",
    label: "Board",
    kicker: "The day’s book",
    title: "Thin lines show up before the shelf goes empty.",
    copy: "Live mix, units in and out, and a nudge after 5pm to lock the counter. Reorder while the line is still there.",
    points: ["Healthy, watch, and low", "Today’s in and out", "Evening lock-up reminder"],
    icon: LayoutDashboard,
  },
  {
    id: "stock",
    href: "/desk/stock",
    label: "Stock",
    kicker: "On the shelf",
    title: "Every live line, with who supplied it.",
    copy: "Names, quantities, and the last time a line moved. The shelf stays a list you can scan with your eyes.",
    points: ["Live SKU count", "Supplier on the line", "Last movement, not a dump"],
    icon: Package,
  },
  {
    id: "ask",
    href: "/desk/ask",
    label: "Ask",
    kicker: "Customer counter",
    title: "Customers only hear “available.”",
    copy: "Hand them the ask desk. They learn if the item is there. Quantities and suppliers stay on your side of the counter.",
    points: ["Availability answers only", "Urdu or English questions", "Your numbers stay private"],
    icon: MessageSquare,
  },
  {
    id: "scan",
    href: "/desk/scan",
    label: "Scan",
    kicker: "Barcode",
    title: "Look a line up by the code on the pack.",
    copy: "Type the barcode or open the camera. Ledger AI finds the shelf line so you can check it without hunting the name.",
    points: ["Typed code or camera", "Hits the live line", "Adjust without leaving the desk"],
    icon: ScanLine,
  },
] as const;

type FeatureId = (typeof FEATURES)[number]["id"];

export function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      nodes.forEach((node) => node.classList.add("is-in"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.18, rootMargin: "0px 0px -6% 0px" },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <div className="land">
      <a href="#features" className="land-skip">
        Skip to features
      </a>

      <header className={`land-nav ${scrolled || menuOpen ? "is-scrolled" : ""}`}>
        <div className="land-nav-bar">
          <Link href="/" aria-label="Ledger AI home" onClick={closeMenu}>
            <Logo />
          </Link>
          <nav className="land-nav-links" aria-label="Page">
            {FEATURES.map((feature) => (
              <a key={feature.id} href={`#${feature.id}`} className="land-nav-link">
                {feature.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/desk" className="land-nav-cta">
              Open the desk
              <ArrowRight size={15} aria-hidden />
            </Link>
            <button
              type="button"
              className="land-menu-btn"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
              <span className="sr-only">{menuOpen ? "Close menu" : "Open menu"}</span>
            </button>
          </div>
        </div>
        <nav id={menuId} className="land-drawer" aria-label="Features" hidden={!menuOpen}>
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <a key={feature.id} href={`#${feature.id}`} className="land-drawer-link" onClick={closeMenu}>
                  <Icon size={18} aria-hidden />
                  <span>
                    <span className="block font-display text-[15px] font-semibold">{feature.label}</span>
                    <span className="block text-[13px] font-normal text-slate-500">{feature.kicker}</span>
                  </span>
                </a>
              );
            })}
            <Link href="/desk" className="land-btn-accent mt-2" onClick={closeMenu}>
              Open the desk
              <ArrowRight size={16} aria-hidden />
            </Link>
          </nav>
      </header>

      <main>
        <section className="land-hero">
          <div className="land-hero-copy">
            <p className="talk-rise d1 eyebrow">Voice · bills · shelf</p>
            <h1 className="talk-rise d2 land-display">
              Bol ke likho.
              <span>Shelf khud update.</span>
            </h1>
            <p className="talk-rise d3 land-lead">
              Ledger AI is the counter book that listens. Talk a delivery in, confirm a bill, and tell a customer the item is there — without opening Excel.
            </p>
            <div className="talk-rise d4 flex flex-wrap gap-3">
              <Link href="/desk" className="land-btn-accent">
                Try a shop line
                <ArrowRight size={16} aria-hidden />
              </Link>
              <a href="#features" className="land-btn-line">
                See the six desks
              </a>
            </div>
            <ul className="talk-rise d5 land-facts">
              <li>Urdu and English</li>
              <li>You confirm every bill</li>
              <li>Customers never see counts</li>
            </ul>
          </div>
          <Stage />
        </section>

        <div className="land-marquee" aria-hidden>
          <div className="land-marquee-track">
            {[...LINES, ...LINES].map((line, index) => (
              <span key={`${line}-${index}`}>{line}</span>
            ))}
          </div>
        </div>

        <section id="features" className="land-section">
          <div className="mx-auto w-full max-w-6xl">
            <div className="reveal max-w-2xl">
              <p className="eyebrow">What the desk actually does</p>
              <h2 className="land-h2">Six desks. One shop book.</h2>
              <p className="mt-3 max-w-xl text-[16px] leading-7 text-slate-600">
                Talk, bills, the board, the shelf, the customer ask, and the scanner. Each one is a real screen in the desk — not a slogan.
              </p>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <a
                    key={feature.id}
                    href={`#${feature.id}`}
                    className="land-chip-card reveal"
                    style={{ ["--d" as string]: `${index * 55}ms` }}
                  >
                    <span className="land-icon">
                      <Icon size={18} aria-hidden />
                    </span>
                    <span>
                      <span className="block font-display text-[16px] font-semibold text-[var(--color-ink)]">
                        {feature.label}
                      </span>
                      <span className="mt-0.5 block text-[13px] leading-5 text-slate-600">{feature.kicker}</span>
                    </span>
                  </a>
                );
              })}
            </div>
          </div>
        </section>

        {FEATURES.map((feature, index) => (
          <section
            key={feature.id}
            id={feature.id}
            className={`land-chapter ${index % 2 === 1 ? "is-flip" : ""}`}
          >
            <div className="land-chapter-grid mx-auto w-full max-w-6xl">
              <div className={`reveal ${index % 2 === 1 ? "lg:order-2" : ""}`}>
                <p className="eyebrow">{feature.kicker}</p>
                <h2 className="land-h2 mt-4">{feature.title}</h2>
                <p className="mt-3 max-w-xl text-[16px] leading-7 text-slate-600">{feature.copy}</p>
                <ul className="mt-5 flex flex-col gap-2">
                  {feature.points.map((point) => (
                    <li key={point} className="land-point">
                      <span aria-hidden className="land-point-mark" />
                      {point}
                    </li>
                  ))}
                </ul>
                <Link href={feature.href} className="land-btn-ink mt-6">
                  Open {feature.label}
                  <ArrowRight size={16} aria-hidden />
                </Link>
              </div>
              <div className={`reveal ${index % 2 === 1 ? "lg:order-1" : ""}`} style={{ ["--d" as string]: "80ms" }}>
                <div className="land-frame" aria-hidden>
                  <Mock kind={feature.id} />
                </div>
              </div>
            </div>
          </section>
        ))}

        <section className="land-section">
          <div className="land-flow mx-auto w-full max-w-6xl">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-white/80">How a line lands</p>
            <h2 className="mt-3 font-display text-[30px] font-semibold tracking-tight text-white sm:text-[38px]">
              Say it. Check it. Watch it.
            </h2>
            <ol className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                ["Bol", "Mic or type. One shop line is the whole form."],
                ["Dekho", "Bills show before and after. You confirm — the book waits."],
                ["Rakho", "The board flags thin lines so you reorder before they finish."],
              ].map(([title, copy], index) => (
                <li key={title} className="land-step reveal" style={{ ["--d" as string]: `${index * 70}ms` }}>
                  <p className="font-display text-[28px] font-semibold leading-none text-[#ffb089]">{index + 1}</p>
                  <p className="mt-3 font-display text-[20px] font-semibold text-white">{title}</p>
                  <p className="mt-2 text-[15px] leading-7 text-white/80">{copy}</p>
                </li>
              ))}
            </ol>
            <Link href="/desk" className="land-btn-accent mt-8">
              Open the desk
              <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <footer className="px-4 py-8 sm:px-6">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 border-t border-[var(--color-border)] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <Logo />
          <p className="text-[14px] text-slate-600">The book that lives at the counter.</p>
          <Link href="/desk" className="land-btn-ink">
            Open the desk
            <ArrowRight size={15} aria-hidden />
          </Link>
        </div>
      </footer>
    </div>
  );
}

function Stage() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const hold = useRef<number | null>(null);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setActive((index) => (index + 1) % FEATURES.length), 3400);
    return () => window.clearInterval(id);
  }, [paused]);

  useEffect(() => {
    return () => {
      if (hold.current) window.clearTimeout(hold.current);
    };
  }, []);

  function pick(index: number) {
    setActive(index);
    setPaused(true);
    if (hold.current) window.clearTimeout(hold.current);
    hold.current = window.setTimeout(() => {
      hold.current = null;
      setPaused(false);
    }, 7000);
  }

  const feature = FEATURES[active];

  return (
    <div
      className="talk-rise d6 land-stage"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        if (hold.current) return;
        setPaused(false);
      }}
    >
      <div className="land-stage-bar">
        <span className="font-display text-[12px] font-semibold tracking-[0.14em] text-[var(--color-ink)] uppercase">
          {feature.label}
        </span>
        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-emerald-800">
          <span className="relative flex h-1.5 w-1.5">
            <span className="live-dot absolute inset-0 rounded-full bg-emerald-400" />
            <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-500" />
          </span>
          Live desk
        </span>
      </div>
      <div className="land-stage-body">
        <Mock kind={feature.id} key={feature.id} />
      </div>
      <div className="land-stage-tabs" aria-label="Desk preview">
        {FEATURES.map((item, index) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={index === active}
            className={`land-tab ${index === active ? "is-on" : ""}`}
            onClick={() => pick(index)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Mock({ kind }: { kind: FeatureId }) {
  if (kind === "talk") return <TalkMock />;
  if (kind === "bills") return <BillMock />;
  if (kind === "board") return <BoardMock />;
  if (kind === "stock") return <StockMock />;
  if (kind === "ask") return <AskMock />;
  return <ScanMock />;
}

function TalkMock() {
  return (
    <div className="land-mock">
      <p className="land-bubble is-user">5 pepsi from john matabl</p>
      <p className="land-bubble is-bot">Added. Pepsi is 29. Supplier: John Matabl.</p>
      <p className="land-bubble is-user">Aquafina ki kitni bachi hain?</p>
      <p className="land-bubble is-bot">18 bottles on the shelf.</p>
      <div className="land-composer">
        <Mic size={16} aria-hidden />
        <span>Bol ke likho…</span>
      </div>
    </div>
  );
}

function BillMock() {
  return (
    <div className="land-mock">
      <div className="flex items-center justify-between gap-2">
        <p className="font-display text-[13px] font-semibold text-[var(--color-ink)]">Maal Aaya</p>
        <span className="rounded-full bg-[#fff4ec] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-accent)]">
          Waiting on you
        </span>
      </div>
      {[
        ["Pepsi 500ml", "24 → 29"],
        ["Cooking oil 5L", "6 → 8"],
        ["Atta 10kg", "4 → 12"],
      ].map(([name, change]) => (
        <div key={name} className="land-line">
          <span>{name}</span>
          <span className="font-semibold text-[var(--color-ink)]">{change}</span>
        </div>
      ))}
      <div className="land-confirm">Confirm bill</div>
    </div>
  );
}

function BoardMock() {
  const rows = [
    ["Pepsi", 82, "dash-fill-healthy"],
    ["Aquafina", 54, "dash-fill-watch"],
    ["Red Bull", 18, "dash-fill-low"],
  ] as const;
  return (
    <div className="land-mock">
      <div className="grid grid-cols-3 gap-2">
        {[
          ["Lines", "18"],
          ["In", "41"],
          ["Out", "12"],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-white px-2 py-2 text-center">
            <p className="text-[11px] font-semibold text-slate-500">{label}</p>
            <p className="font-display text-[18px] font-semibold text-[var(--color-ink)]">{value}</p>
          </div>
        ))}
      </div>
      <ul className="mt-3 flex flex-col gap-2">
        {rows.map(([name, width, tone]) => (
          <li key={name}>
            <div className="mb-1 flex justify-between text-[12px] font-semibold text-[var(--color-ink)]">
              <span>{name}</span>
              <span>{width}%</span>
            </div>
            <span className="dash-track">
              <span className={`dash-fill ${tone}`} style={{ width: `${width}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StockMock() {
  return (
    <div className="land-mock">
      {[
        ["Pepsi", "John Matabl", "29"],
        ["Aquafina", "City Mills", "18"],
        ["Cooking oil 5L", "National", "8"],
        ["Red Bull", "—", "4 low"],
      ].map(([name, supplier, qty]) => (
        <div key={name} className="land-line">
          <span>
            <span className="block font-semibold text-[var(--color-ink)]">{name}</span>
            <span className="text-[12px] text-slate-500">{supplier}</span>
          </span>
          <span className={qty.includes("low") ? "font-semibold text-[var(--color-accent)]" : "font-semibold"}>
            {qty}
          </span>
        </div>
      ))}
    </div>
  );
}

function AskMock() {
  return (
    <div className="land-mock">
      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-500">Customer ask</p>
      <p className="land-bubble is-user">Do you have Red Bull?</p>
      <p className="land-bubble is-bot">Yes, Red Bull is available.</p>
      <p className="land-bubble is-user">Cooking oil?</p>
      <p className="land-bubble is-bot">Yes, cooking oil is available.</p>
      <p className="text-[12px] leading-5 text-slate-500">Counts stay on your side of the counter.</p>
    </div>
  );
}

function ScanMock() {
  return (
    <div className="land-mock">
      <div className="land-scan">
        <ScanLine size={28} aria-hidden />
        <span className="land-scan-beam" />
      </div>
      <div className="land-line">
        <span className="font-mono text-[13px] tracking-wide">8964001230012</span>
        <span className="font-semibold text-emerald-800">Match</span>
      </div>
      <div className="land-line">
        <span>
          <span className="block font-semibold text-[var(--color-ink)]">Aquafina 1.5L</span>
          <span className="text-[12px] text-slate-500">On the shelf</span>
        </span>
        <span className="font-display text-[18px] font-semibold text-[var(--color-ink)]">18</span>
      </div>
    </div>
  );
}
