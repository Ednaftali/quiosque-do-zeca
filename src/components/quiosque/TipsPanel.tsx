import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { applyTipOperation } from "@/lib/quiosque-data";
import { formatDateTime, formatMoney, parseMoneyToCents } from "@/lib/order-utils";
import { quiosqueQueryKey } from "@/lib/quiosque-queries";
import type { BootstrapData, TipOperation } from "@/lib/quiosque-types";
import { cn } from "@/lib/utils";

const OPERATIONS: { value: TipOperation; label: string; hint: string; tone: "primary" | "success" | "destructive" }[] = [
  { value: "add", label: "Lançar a receber", hint: "Soma ao saldo a receber", tone: "primary" },
  { value: "receive", label: "Receber", hint: "Tira do a receber e soma no recebido", tone: "success" },
  { value: "remove_receivable", label: "Corrigir a receber", hint: "Diminui o saldo a receber", tone: "destructive" },
  { value: "remove_received", label: "Corrigir recebido", hint: "Diminui o saldo recebido", tone: "destructive" },
];

const toneClasses: Record<"primary" | "success" | "destructive", string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary/90",
  success: "bg-success text-success-foreground hover:bg-success/90",
  destructive: "border border-destructive text-destructive hover:bg-destructive/10",
};

export function TipsPanel({ data }: { data: BootstrapData }) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");

  const tipMutation = useMutation({
    mutationFn: ({ operation, cents }: { operation: TipOperation; cents: number }) =>
      applyTipOperation(operation, cents),
    onSuccess: () => {
      toast.success("Gorjeta atualizada.");
      setAmount("");
      void queryClient.invalidateQueries({ queryKey: quiosqueQueryKey });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível atualizar a gorjeta."),
  });

  function run(operation: TipOperation) {
    const cents = parseMoneyToCents(amount);
    if (!Number.isFinite(cents)) {
      toast.error("Informe um valor válido.");
      return;
    }
    tipMutation.mutate({ operation, cents });
  }

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">A receber</p>
          <p className="font-display text-3xl font-extrabold tabular text-warning">
            {formatMoney(data.tipBalance.receivable_cents)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Recebido</p>
          <p className="font-display text-3xl font-extrabold tabular text-success">
            {formatMoney(data.tipBalance.received_cents)}
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-lg font-black text-foreground">Lançar gorjeta</h2>
        <input
          value={amount}
          inputMode="decimal"
          onChange={(event) => setAmount(event.target.value)}
          placeholder="R$ 0,00"
          aria-label="Valor da gorjeta"
          className="mt-3 min-h-12 w-full rounded-md border border-input bg-background px-3 text-lg font-bold text-foreground outline-hidden focus:ring-2 focus:ring-ring"
        />
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {OPERATIONS.map((operation) => (
            <button
              key={operation.value}
              type="button"
              onClick={() => run(operation.value)}
              disabled={tipMutation.isPending}
              className={cn(
                "min-h-14 rounded-lg px-3 text-left text-sm font-black transition-colors disabled:opacity-60",
                toneClasses[operation.tone],
              )}
            >
              {operation.label}
              <span className="mt-0.5 block text-[11px] font-medium opacity-80">{operation.hint}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-lg font-black text-foreground">Histórico</h2>
        {data.tipTransactions.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma gorjeta lançada ainda.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {data.tipTransactions.map((transaction) => (
              <li key={transaction.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-bold text-foreground">{labelFor(transaction.operation)}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(transaction.created_at)}</p>
                </div>
                <div className="text-right">
                  <p className="font-black tabular text-primary">{formatMoney(transaction.amount_cents)}</p>
                  <p className="text-xs text-muted-foreground tabular">
                    a receber {formatMoney(transaction.receivable_after_cents)} · recebido{" "}
                    {formatMoney(transaction.received_after_cents)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function labelFor(operation: string): string {
  if (operation === "add") return "Lançado a receber";
  if (operation === "receive") return "Recebido";
  if (operation === "remove_receivable") return "Correção no a receber";
  return "Correção no recebido";
}
