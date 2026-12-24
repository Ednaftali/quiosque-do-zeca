import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/quiosque/ConfirmDialog";
import { OrderItemsList } from "@/components/quiosque/OrderItemsList";
import { closeOrder } from "@/lib/quiosque-data";
import { formatDateTime, formatMoney } from "@/lib/order-utils";
import { quiosqueQueryKey } from "@/lib/quiosque-queries";
import type { BootstrapData, OrderWithItems } from "@/lib/quiosque-types";
import { cn } from "@/lib/utils";

type Closing = { order: OrderWithItems; status: "paid" | "discarded" } | null;

function orderLabel(order: OrderWithItems): string {
  return order.is_takeaway ? "PARA VIAGEM" : order.table_number ? `Mesa ${order.table_number}` : "Sem mesa";
}

export function PendingOrders({
  data,
  onEdit,
}: {
  data: BootstrapData;
  onEdit: (order: OrderWithItems) => void;
}) {
  const queryClient = useQueryClient();
  const [closing, setClosing] = useState<Closing>(null);

  const closeMutation = useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: "paid" | "discarded" }) =>
      closeOrder(orderId, status),
    onSuccess: (_result, variables) => {
      toast.success(variables.status === "paid" ? "Pedido marcado como pago." : "Pedido descartado.");
      setClosing(null);
      void queryClient.invalidateQueries({ queryKey: quiosqueQueryKey });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Não foi possível fechar o pedido."),
  });

  const pending = data.orders.filter((order) => order.status === "pending");

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Pedidos pagos</p>
          <p className="font-display text-3xl font-extrabold tabular text-foreground">{data.stats.paid_count}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Faturamento</p>
          <p className="font-display text-3xl font-extrabold tabular text-primary">
            {formatMoney(data.stats.revenue_cents)}
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-black text-foreground">Pedidos pendentes</h2>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-black text-secondary-foreground tabular">
            {pending.length}
          </span>
        </div>

        {pending.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Nenhuma comanda aberta. Os pedidos que você processar aparecem aqui.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {pending.map((order) => (
              <li key={order.id} className="animate-rise rounded-xl border border-border bg-secondary p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-lg font-extrabold text-foreground">{orderLabel(order)}</p>
                    <p className="text-xs text-muted-foreground">Aberto em {formatDateTime(order.created_at)}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-primary px-3 py-1 text-sm font-black text-primary-foreground tabular">
                    {formatMoney(order.total_cents)}
                  </span>
                </div>

                <div className="mt-3 border-t border-border/60 pt-3">
                  <OrderItemsList items={order.order_items} />
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(order)}
                    className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card text-sm font-bold text-foreground transition-colors hover:border-primary"
                  >
                    <Pencil className="h-4 w-4" /> Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => setClosing({ order, status: "paid" })}
                    className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-success text-sm font-black text-success-foreground transition-colors hover:bg-success/90"
                  >
                    <Check className="h-4 w-4" /> Pagar
                  </button>
                  <button
                    type="button"
                    onClick={() => setClosing({ order, status: "discarded" })}
                    className={cn(
                      "flex min-h-11 items-center justify-center gap-2 rounded-lg border border-destructive",
                      "text-sm font-bold text-destructive transition-colors hover:bg-destructive/10",
                    )}
                  >
                    <Trash2 className="h-4 w-4" /> Descartar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={closing !== null}
        title={closing?.status === "paid" ? "Confirmar pagamento" : "Descartar pedido"}
        description={
          closing?.status === "paid"
            ? `O pedido de ${closing ? orderLabel(closing.order) : ""} no valor de ${closing ? formatMoney(closing.order.total_cents) : ""} será fechado como pago.`
            : `O pedido de ${closing ? orderLabel(closing.order) : ""} será descartado e não entrará no faturamento.`
        }
        confirmLabel={closing?.status === "paid" ? "Confirmar pagamento" : "Descartar"}
        destructive={closing?.status !== "paid"}
        onOpenChange={(open) => {
          if (!open) setClosing(null);
        }}
        onConfirm={() => {
          if (!closing) return;
          closeMutation.mutate({ orderId: closing.order.id, status: closing.status });
        }}
      />
    </div>
  );
}
