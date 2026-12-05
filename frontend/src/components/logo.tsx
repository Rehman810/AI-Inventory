import { BRAND_NAME } from "@/lib/brand";

export function Logo({
  compact = false,
  large = false,
  onDark = false,
}: {
  compact?: boolean;
  large?: boolean;
  onDark?: boolean;
}) {
  const box = large ? "h-14 w-14 rounded-[1.15rem]" : "h-10 w-10 rounded-2xl";
  return (
    <div className={`flex items-center ${large ? "flex-col gap-3" : "gap-2.5"}`}>
      <span
        aria-hidden
        className={`grid place-items-center ${
          onDark ? "bg-white/15 text-white ring-1 ring-white/25" : "bg-[var(--color-ink)] text-[var(--color-card)]"
        } ${large ? "logo-glow shadow-[var(--shadow-lg)]" : "shadow-[var(--shadow-sm)]"} ${box}`}
      >
        <svg width={large ? 28 : 18} height={large ? 28 : 18} viewBox="0 0 18 18" fill="none">
          <rect x="2" y="3" width="14" height="3" rx="0.5" fill="currentColor" />
          <rect x="2" y="8" width="14" height="3" rx="0.5" fill="currentColor" opacity="0.7" />
          <rect x="2" y="13" width="9" height="3" rx="0.5" fill="#EA580C" />
        </svg>
      </span>
      {!compact && (
        <span
          className={`font-display font-semibold tracking-[0.12em] uppercase ${
            onDark ? "text-white" : "text-[var(--color-ink)]"
          } ${large ? "text-[18px]" : "text-[15px]"}`}
        >
          {BRAND_NAME}
        </span>
      )}
    </div>
  );
}
