import { formatMoney, parseAddons } from "@/lib/order-utils";
import type { OrderItem } from "@/lib/quiosque-types";

export function OrderItemsList({ items }: { items: OrderItem[] }) {
  return (
    <div className="space-y-3">
      {items.map((item) => {
        const addons = parseAddons(item.addons);
        return (
          <div key={item.id} className="border-b border-border/60 pb-3 text-sm last:border-0 last:pb-0">
            <div className="flex items-start justify-between gap-3">
              <p className="font-semibold text-foreground">
                {item.quantity}× {item.product_name}
              </p>
              <span className="shrink-0 font-bold text-primary">{formatMoney(item.line_total_cents)}</span>
            </div>
            {addons.length > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">
                Adicionais: {addons.map((addon) => `${addon.name} (${formatMoney(addon.price_cents)})`).join(", ")}
              </p>
            )}
            {item.accompaniments.length > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">Acompanhamentos: {item.accompaniments.join(", ")}</p>
            )}
            {item.customizations.length > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">{item.customizations.join(" · ")}</p>
            )}
            {item.notes && <p className="mt-1 text-xs text-primary">Obs.: {item.notes}</p>}
          </div>
        );
      })}
    </div>
  );
}
