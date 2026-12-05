import { ChatPanel } from "@/components/chat-panel";
import { StockPanel } from "@/components/stock-panel";

export default function DeskPage() {
  return (
    <div className="flex min-h-0 flex-1">
      <ChatPanel />
      <div className="hidden w-[300px] shrink-0 border-l border-[var(--color-border)] xl:flex xl:flex-col">
        <StockPanel />
      </div>
    </div>
  );
}
