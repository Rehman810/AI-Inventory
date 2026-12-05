import { DeskShell } from "@/components/desk-shell";
import { ShopProvider } from "@/components/shop-provider";

export default function DeskLayout({ children }: { children: React.ReactNode }) {
  return (
    <ShopProvider>
      <DeskShell>{children}</DeskShell>
    </ShopProvider>
  );
}
