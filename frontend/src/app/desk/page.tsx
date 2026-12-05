import { cookies } from "next/headers";
import { ChatPanel } from "@/components/chat-panel";

export default async function DeskPage() {
  const jar = await cookies();
  const raw = jar.get("ledger_handoff")?.value;
  let initialLine: string | null = null;
  let handoffId: string | null = null;
  if (raw) {
    try {
      const parsed = JSON.parse(decodeURIComponent(raw)) as { id?: number; line?: string };
      initialLine = parsed.line?.trim() || null;
      handoffId = parsed.id ? String(parsed.id) : null;
    } catch {
      initialLine = null;
    }
  }

  return (
    <div className="flex min-h-0 flex-1">
      <ChatPanel initialLine={initialLine} handoffId={handoffId} />
    </div>
  );
}
