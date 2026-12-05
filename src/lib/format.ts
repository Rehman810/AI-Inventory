const clock = {
  hour: "2-digit" as const,
  minute: "2-digit" as const,
  hourCycle: "h23" as const,
  timeZone: "Asia/Karachi",
};

export function formatTime(iso: string) {
  return new Intl.DateTimeFormat("en-GB", clock).format(new Date(iso));
}

export function formatStamp(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    ...clock,
  }).format(new Date(iso));
}
