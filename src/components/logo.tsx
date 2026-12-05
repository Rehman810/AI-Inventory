export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        aria-hidden
        className="grid h-9 w-9 place-items-center rounded-sm bg-[var(--color-ink)] text-[var(--color-card)] shadow-[inset_0_-2px_0_rgba(255,255,255,0.12)]"
      >
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <rect x="2" y="3" width="14" height="3" rx="0.5" fill="currentColor" />
          <rect x="2" y="8" width="14" height="3" rx="0.5" fill="currentColor" opacity="0.7" />
          <rect x="2" y="13" width="9" height="3" rx="0.5" fill="#EA580C" />
        </svg>
      </span>
      {!compact && (
        <span className="font-display text-[15px] font-semibold tracking-[0.18em] text-[var(--color-ink)] uppercase">
          Ledger
        </span>
      )}
    </div>
  );
}
