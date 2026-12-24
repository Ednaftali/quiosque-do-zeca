import type { DraftItem, Product, TipOperation } from "./quiosque-types";

export function formatMoney(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

export function parseMoneyToCents(value: string): number {
  const cleaned = value.replace(/R\$/gi, "").trim();
  if (!cleaned) return Number.NaN;
  const normalized = cleaned.includes(",")
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned;
  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount < 0) return Number.NaN;
  return Math.round(amount * 100);
}

export function calculateLineTotal(item: Pick<DraftItem, "quantity" | "unit_price_cents" | "addons">): number {
  const additions = item.addons.reduce((sum, addon) => sum + addon.price_cents, 0);
  return item.quantity * (item.unit_price_cents + additions);
}

export function calculateOrderTotal(items: DraftItem[]): number {
  return items.reduce((sum, item) => sum + calculateLineTotal(item), 0);
}

export function addOnGroupForProduct(product: Pick<Product, "option_type">): string | null {
  if (product.option_type === "pastel") return "pasteis";
  if (product.option_type === "mini_pastel") return "mini_pasteis";
  return null;
}

export function requiresProtein(product: Pick<Product, "option_type">): boolean {
  return product.option_type === "pf_base";
}

export function proteinOptions(products: Product[]): string[] {
  const options = products
    .filter((product) => product.is_protein)
    .flatMap((product) =>
      product.name === "Carneiro frito ou cozido" ? ["Carneiro frito", "Carneiro cozido"] : [product.name],
    );
  return [...new Set(options)];
}

export function applyTipToBalances(
  balance: { receivable_cents: number; received_cents: number },
  operation: TipOperation,
  amountCents: number,
): { receivable_cents: number; received_cents: number } {
  if (!Number.isInteger(amountCents) || amountCents <= 0) {
    throw new Error("Informe um valor maior que zero.");
  }
  if (operation === "add") {
    return { receivable_cents: balance.receivable_cents + amountCents, received_cents: balance.received_cents };
  }
  if (operation === "receive") {
    if (amountCents > balance.receivable_cents) {
      throw new Error("O recebimento não pode ser maior que o saldo a receber.");
    }
    return {
      receivable_cents: balance.receivable_cents - amountCents,
      received_cents: balance.received_cents + amountCents,
    };
  }
  if (operation === "remove_receivable") {
    if (amountCents > balance.receivable_cents) {
      throw new Error("A remoção não pode deixar o saldo a receber negativo.");
    }
    return { receivable_cents: balance.receivable_cents - amountCents, received_cents: balance.received_cents };
  }
  if (amountCents > balance.received_cents) {
    throw new Error("A remoção não pode deixar o saldo recebido negativo.");
  }
  return { receivable_cents: balance.receivable_cents, received_cents: balance.received_cents - amountCents };
}

export function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

export function parseAddons(value: unknown): { name: string; price_cents: number }[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((addon) => {
    if (!addon || typeof addon !== "object" || Array.isArray(addon)) return [];
    const record = addon as Record<string, unknown>;
    if (typeof record["name"] !== "string" || typeof record["price_cents"] !== "number") return [];
    return [{ name: record["name"], price_cents: record["price_cents"] }];
  });
}
