import { describe, expect, it } from "vitest";
import {
  applyTipToBalances,
  calculateLineTotal,
  calculateOrderTotal,
  parseMoneyToCents,
} from "@/lib/order-utils";
import type { DraftItem } from "@/lib/quiosque-types";

const miniPastel: DraftItem = {
  id: "1",
  product_id: "mini",
  product_name: "Mini pastel de calabresa",
  unit_price_cents: 600,
  quantity: 1,
  addons: [
    { name: "Carne", price_cents: 200 },
    { name: "Queijo", price_cents: 200 },
  ],
  accompaniments: [],
  customizations: [],
  notes: "",
  option_type: "mini_pastel",
};

describe("Cálculos do pedido", () => {
  it("soma mini pastel de calabresa com carne e queijo em R$ 10", () => {
    expect(calculateLineTotal(miniPastel)).toBe(1000);
  });

  it("multiplica os adicionais pela quantidade e soma o pedido", () => {
    expect(calculateOrderTotal([{ ...miniPastel, quantity: 2 }])).toBe(2000);
  });

  it("mantém a proteína incluída no preço da base do PF", () => {
    const cuscuz: DraftItem = {
      ...miniPastel,
      product_name: "Cuscuz",
      unit_price_cents: 2000,
      addons: [],
      customizations: ["Proteína: Carne de sol"],
    };
    expect(calculateLineTotal(cuscuz)).toBe(2000);
  });
});

describe("Gorjetas", () => {
  it("transfere R$ 30 de 100 a receber e 50 recebidos para 70 e 80", () => {
    expect(applyTipToBalances({ receivable_cents: 10000, received_cents: 5000 }, "receive", 3000)).toEqual({
      receivable_cents: 7000,
      received_cents: 8000,
    });
  });

  it("não permite receber mais que o saldo disponível", () => {
    expect(() => applyTipToBalances({ receivable_cents: 1000, received_cents: 0 }, "receive", 1001)).toThrow();
  });

  it("corrige apenas o saldo recebido", () => {
    expect(applyTipToBalances({ receivable_cents: 1000, received_cents: 5000 }, "remove_received", 500)).toEqual({
      receivable_cents: 1000,
      received_cents: 4500,
    });
  });
});

describe("Preço digitado no balcão", () => {
  it("lê R$ 1.234,56 como 123456 centavos", () => {
    expect(parseMoneyToCents("R$ 1.234,56")).toBe(123456);
  });

  it("lê 12,00 como 1200 centavos", () => {
    expect(parseMoneyToCents("12,00")).toBe(1200);
  });

  it("recusa campo vazio", () => {
    expect(Number.isNaN(parseMoneyToCents(""))).toBe(true);
  });
});
