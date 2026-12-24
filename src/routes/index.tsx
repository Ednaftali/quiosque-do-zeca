import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ClipboardList, LayoutGrid, Receipt, Wallet } from "lucide-react";

import { MenuManager } from "@/components/quiosque/MenuManager";
import { OrderBuilder } from "@/components/quiosque/OrderBuilder";
import { PendingOrders } from "@/components/quiosque/PendingOrders";
import { TipsPanel } from "@/components/quiosque/TipsPanel";
import { quiosqueQueryOptions } from "@/lib/quiosque-queries";
import type { OrderWithItems } from "@/lib/quiosque-types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Quiosque do Zeca · Balcão" },
      {
        name: "description",
        content:
          "Monte o pedido por mesa, feche a comanda, ajuste o cardápio e acompanhe as gorjetas do Quiosque do Zeca.",
      },
      { property: "og:title", content: "Quiosque do Zeca · Balcão" },
      {
        property: "og:description",
        content:
          "Monte o pedido por mesa, feche a comanda, ajuste o cardápio e acompanhe as gorjetas do Quiosque do Zeca.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(quiosqueQueryOptions());
  },
  component: Balcão,
});

const TABS = [
  { id: "atendimento", label: "Atendimento", icon: LayoutGrid },
  { id: "pendentes", label: "Pendentes", icon: ClipboardList },
  { id: "cardapio", label: "Cardápio", icon: Receipt },
  { id: "gorjetas", label: "Gorjetas", icon: Wallet },
] as const;

type TabId = (typeof TABS)[number]["id"];

function Balcão() {
  const { data } = useSuspenseQuery(quiosqueQueryOptions());
  const [tab, setTab] = useState<TabId>("atendimento");
  const [editRequest, setEditRequest] = useState<OrderWithItems | null>(null);

  const pendingCount = data.orders.filter((order) => order.status === "pending").length;

  function handleEdit(order: OrderWithItems) {
    setEditRequest(order);
    setTab("atendimento");
  }

  return (
    <div className="kiosk-surface min-h-screen pb-24">
      <header className="border-b border-border bg-card/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-primary">Balcão digital</p>
            <h1 className="font-display truncate text-xl font-extrabold leading-none text-foreground sm:text-2xl">
              Quiosque do Zeca
            </h1>
          </div>
          <span className="shrink-0 rounded-full border border-border bg-secondary px-3 py-1 text-[11px] font-black text-secondary-foreground tabular">
            {pendingCount} {pendingCount === 1 ? "comanda aberta" : "comandas abertas"}
          </span>
        </div>

        <nav className="mx-auto max-w-6xl px-4 pb-3">
          <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
            <div className="flex w-max gap-1 rounded-xl border border-border bg-secondary p-1">
              {TABS.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 min-w-[96px] flex-col items-center justify-center gap-1 rounded-lg px-3 text-[11px] font-black uppercase tracking-wide transition-colors",
                      active
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-secondary-foreground hover:bg-accent",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5">
        {tab === "atendimento" && (
          <OrderBuilder data={data} editRequest={editRequest} onEditConsumed={() => setEditRequest(null)} />
        )}
        {tab === "pendentes" && <PendingOrders data={data} onEdit={handleEdit} />}
        {tab === "cardapio" && <MenuManager data={data} />}
        {tab === "gorjetas" && <TipsPanel data={data} />}
      </main>
    </div>
  );
}
