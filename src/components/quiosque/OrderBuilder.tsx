import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Minus, Plus, Trash2, ChevronUp, ChevronDown, ShoppingBag } from "lucide-react";
import { toast } from "sonner";

import { processOrder as saveOrder } from "@/lib/quiosque-data";
import {
  addOnGroupForProduct,
  calculateLineTotal,
  calculateOrderTotal,
  formatMoney,
  parseAddons,
  parseMoneyToCents,
  proteinOptions,
  requiresProtein,
} from "@/lib/order-utils";
import type { AddOn, AddOnSnapshot, BootstrapData, DraftItem, OrderWithItems, Product } from "@/lib/quiosque-types";
import { cn } from "@/lib/utils";

function draftFromOrder(order: OrderWithItems, products: Product[]): DraftItem[] {
  return order.order_items.map((item) => {
    const product = products.find((candidate) => candidate.id === item.product_id);
    return {
      id: item.id,
      product_id: item.product_id,
      product_name: item.product_name,
      unit_price_cents: item.unit_price_cents,
      quantity: item.quantity,
      addons: parseAddons(item.addons),
      accompaniments: item.accompaniments,
      customizations: item.customizations,
      notes: item.notes,
      option_type: product?.option_type ?? "none",
    };
  });
}

function newDraft(product: Product): DraftItem {
  return {
    id: crypto.randomUUID(),
    product_id: product.id,
    product_name: product.name,
    unit_price_cents: product.price_cents,
    quantity: 1,
    addons: [],
    accompaniments: [],
    customizations: [],
    notes: "",
    option_type: product.option_type,
  };
}

export function OrderBuilder({
  data,
  editRequest,
  onEditConsumed,
}: {
  data: BootstrapData;
  editRequest: OrderWithItems | null;
  onEditConsumed: () => void;
}) {
  const queryClient = useQueryClient();
  const [tableNumber, setTableNumber] = useState<number | null>(null);
  const [isTakeaway, setIsTakeaway] = useState(false);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [items, setItems] = useState<DraftItem[]>([]);
  const [categoryId, setCategoryId] = useState(data.categories[0]?.id ?? "");
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [otherOpen, setOtherOpen] = useState(false);
  const [otherName, setOtherName] = useState("");
  const [otherPrice, setOtherPrice] = useState("");

  const pendingOrders = useMemo(() => data.orders.filter((order) => order.status === "pending"), [data.orders]);

  function loadOrder(order: OrderWithItems) {
    setActiveOrderId(order.id);
    setTableNumber(order.table_number);
    setIsTakeaway(order.is_takeaway);
    setItems(draftFromOrder(order, data.products));
    setSelectedItemId(null);
    setSummaryOpen(false);
  }

  useEffect(() => {
    if (!editRequest) return;
    loadOrder(editRequest);
    onEditConsumed();
    // The request is a one-time handoff from the pending-orders tab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editRequest]);

  function resetOrder() {
    setActiveOrderId(null);
    setTableNumber(null);
    setIsTakeaway(false);
    setItems([]);
    setSelectedItemId(null);
    setSummaryOpen(false);
    setOtherOpen(false);
  }

  function selectTable(number: number) {
    const occupied = pendingOrders.find((order) => order.table_number === number && !order.is_takeaway);
    if (occupied && occupied.id !== activeOrderId) {
      loadOrder(occupied);
      toast.info(`Comanda da mesa ${number} aberta para adicionar produtos.`);
      return;
    }
    setTableNumber(number);
    setIsTakeaway(false);
  }

  function selectTakeaway() {
    if (activeOrderId) {
      setIsTakeaway(true);
      setTableNumber(null);
      return;
    }
    setIsTakeaway(true);
    setTableNumber(null);
  }

  function addProduct(product: Product) {
    setItems((current) => {
      const existing = [...current].reverse().find(
        (item) =>
          item.product_id === product.id &&
          item.addons.length === 0 &&
          item.accompaniments.length === 0 &&
          item.customizations.length === 0 &&
          !item.notes,
      );
      if (existing) {
        setSelectedItemId(existing.id);
        return current.map((item) => (item.id === existing.id ? { ...item, quantity: item.quantity + 1 } : item));
      }
      const draft = newDraft(product);
      setSelectedItemId(draft.id);
      return [...current, draft];
    });
    setOtherOpen(false);
  }

  function addOther() {
    const price = parseMoneyToCents(otherPrice);
    if (!otherName.trim() || !Number.isFinite(price)) {
      toast.error("Informe o nome e um preço válido para OUTRO.");
      return;
    }
    const draft: DraftItem = {
      id: crypto.randomUUID(),
      product_id: null,
      product_name: otherName.trim(),
      unit_price_cents: price,
      quantity: 1,
      addons: [],
      accompaniments: [],
      customizations: [],
      notes: "",
      option_type: "none",
    };
    setItems((current) => [...current, draft]);
    setSelectedItemId(draft.id);
    setOtherName("");
    setOtherPrice("");
    setOtherOpen(false);
  }

  const selectedItem = items.find((item) => item.id === selectedItemId) ?? null;
  const selectedProduct = selectedItem?.product_id
    ? (data.products.find((product) => product.id === selectedItem.product_id) ?? null)
    : null;

  function updateSelected(update: Partial<DraftItem>) {
    if (!selectedItemId) return;
    setItems((current) => current.map((item) => (item.id === selectedItemId ? { ...item, ...update } : item)));
  }

  function toggleAddon(addon: AddOn) {
    if (!selectedItem) return;
    const exists = selectedItem.addons.some((current) => current.name === addon.name);
    const next: AddOnSnapshot[] = exists
      ? selectedItem.addons.filter((current) => current.name !== addon.name)
      : [...selectedItem.addons, { name: addon.name, price_cents: addon.price_cents }];
    updateSelected({ addons: next });
  }

  function toggleListValue(field: "accompaniments" | "customizations", value: string) {
    if (!selectedItem) return;
    const current = selectedItem[field];
    updateSelected({ [field]: current.includes(value) ? current.filter((item) => item !== value) : [...current, value] });
  }

  function chooseProtein(value: string) {
    if (!selectedItem) return;
    const others = selectedItem.customizations.filter((item) => !item.startsWith("Proteína:"));
    updateSelected({ customizations: [...others, `Proteína: ${value}`] });
  }

  function chooseFlavor(value: string) {
    if (!selectedItem) return;
    const others = selectedItem.customizations.filter((item) => !item.startsWith("Sabor:"));
    updateSelected({ customizations: [...others, `Sabor: ${value}`] });
  }

  function choosePreparation(value: string) {
    if (!selectedItem) return;
    const others = selectedItem.customizations.filter((item) => !item.startsWith("Preparo:"));
    updateSelected({ customizations: [...others, `Preparo: ${value}`] });
  }

  function chooseJuiceOption(value: string) {
    if (!selectedItem) return;
    const pairs = [
      ["Com açúcar", "Sem açúcar"],
      ["Com gelo", "Sem gelo"],
      ["Com limão", "Sem limão"],
    ];
    const pair = pairs.find((options) => options.includes(value));
    const filtered = pair
      ? selectedItem.customizations.filter((item) => !pair.includes(item))
      : selectedItem.customizations.filter((item) => item !== value);
    updateSelected({
      customizations: filtered.includes(value) ? filtered : [...filtered, value],
    });
  }

  const processMutation = useMutation({
    mutationFn: saveOrder,
    onSuccess: () => {
      toast.success(activeOrderId ? "Comanda atualizada." : "Pedido processado e enviado para pendentes.");
      resetOrder();
      void queryClient.invalidateQueries({ queryKey: ["quiosque"] });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível processar o pedido."),
  });

  function handleProcess() {
    if (!items.length) {
      toast.error("Adicione ao menos um produto.");
      return;
    }
    if (!isTakeaway && !tableNumber) {
      toast.error("Selecione uma mesa ou PARA VIAGEM.");
      return;
    }
    const incomplete = items.find(
      (item) =>
        (item.option_type === "pf_base" && !item.customizations.some((value) => value.startsWith("Proteína:"))) ||
        (item.option_type === "special" && !item.customizations.some((value) => value.startsWith("Sabor:"))),
    );
    if (incomplete) {
      setSelectedItemId(incomplete.id);
      toast.error(`Complete as opções de ${incomplete.product_name}.`);
      return;
    }
    processMutation.mutate({ orderId: activeOrderId, tableNumber, isTakeaway, items });
  }

  const total = calculateOrderTotal(items);
  const selectedCategory = data.categories.find((category) => category.id === categoryId) ?? data.categories[0];
  const categoryProducts = data.products.filter((product) => product.category_id === selectedCategory?.id);
  const groupedProducts = useMemo(() => {
    const groups = new Map<string, Product[]>();
    for (const product of categoryProducts) {
      const area = product.area || "Produtos";
      groups.set(area, [...(groups.get(area) ?? []), product]);
    }
    return [...groups.entries()];
  }, [categoryProducts]);
  const selectedAddOnGroup = selectedProduct ? addOnGroupForProduct(selectedProduct) : null;
  const availableAddOns = selectedAddOnGroup
    ? data.addOns.filter((addon) => addon.group_key === selectedAddOnGroup && addon.active)
    : [];
  const proteinChoices = proteinOptions(data.products.filter((product) => product.category_id === selectedProduct?.category_id));
  const specialChoices = selectedProduct?.customizations ?? [];
  const isJuice = selectedProduct?.area === "Sucos naturais";
  const isCarneiro = selectedProduct?.name === "Carneiro frito ou cozido";

  return (
    <div className="grid gap-5 pb-32 lg:grid-cols-[minmax(0,1fr)_370px] lg:pb-0">
      <div className="min-w-0 space-y-5">
        <section className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-foreground">Mesa ou viagem</h2>
              <p className="text-xs text-muted-foreground">Mesa ocupada abre a comanda existente.</p>
            </div>
            {activeOrderId && <span className="rounded-full bg-primary px-3 py-1 text-xs font-black text-primary-foreground">EDITANDO</span>}
          </div>
          <div className="mt-4 grid grid-cols-5 gap-2">
            {Array.from({ length: 10 }, (_, index) => index + 1).map((number) => {
              const occupied = pendingOrders.some((order) => order.table_number === number && !order.is_takeaway);
              const selected = tableNumber === number && !isTakeaway;
              return (
                <button
                  key={number}
                  type="button"
                  onClick={() => selectTable(number)}
                  className={cn(
                    "relative min-h-12 rounded-lg border text-lg font-black transition-colors",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-secondary text-secondary-foreground hover:border-primary",
                  )}
                  aria-pressed={selected}
                >
                  {number}
                  {occupied && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-destructive" aria-label="Mesa ocupada" />}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={selectTakeaway}
            className={cn(
              "mt-3 min-h-12 w-full rounded-lg border font-black",
              isTakeaway ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary text-secondary-foreground",
            )}
            aria-pressed={isTakeaway}
          >
            PARA VIAGEM
          </button>
        </section>

        <section className="rounded-xl border border-border bg-card p-4">
          <h2 className="text-lg font-black text-foreground">Categorias</h2>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
            {data.categories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => {
                  setCategoryId(category.id);
                  setOtherOpen(false);
                }}
                className={cn(
                  "min-h-11 rounded-lg border px-2 py-2 text-left text-sm font-bold leading-tight",
                  category.id === selectedCategory?.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-secondary text-secondary-foreground hover:border-primary",
                )}
              >
                {category.name}
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-black uppercase text-primary">{selectedCategory?.name ?? "Produtos"}</h2>
            <span className="text-xs text-muted-foreground">Toque para adicionar</span>
          </div>
          <div className="mt-4 space-y-5">
            {groupedProducts.map(([area, products]) => (
              <div key={area}>
                {groupedProducts.length > 1 && <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">{area}</h3>}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {products.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => addProduct(product)}
                      className={cn(
                        "min-h-[72px] rounded-lg border p-3 text-left transition-colors active:scale-[0.99]",
                        product.available
                          ? "border-border bg-secondary text-secondary-foreground hover:border-primary"
                          : "border-destructive bg-destructive/10 text-destructive",
                      )}
                    >
                      <span className="block text-sm font-bold leading-tight">{product.name}</span>
                      <span className="mt-2 block font-black text-primary">{formatMoney(product.price_cents)}</span>
                      {!product.available && <span className="mt-1 block text-[10px] font-black uppercase">Indisponível · aviso</span>}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setOtherOpen((open) => !open)}
              className="min-h-12 w-full rounded-lg border border-dashed border-primary text-sm font-black text-primary"
            >
              OUTRO · digitar produto e preço
            </button>
            {otherOpen && (
              <div className="grid gap-2 rounded-lg border border-border bg-secondary p-3 sm:grid-cols-[1fr_140px_auto]">
                <input
                  value={otherName}
                  onChange={(event) => setOtherName(event.target.value)}
                  placeholder="Nome do produto"
                  className="min-h-11 rounded-md border border-input bg-background px-3 text-foreground outline-hidden focus:ring-2 focus:ring-ring"
                  aria-label="Nome do produto manual"
                />
                <input
                  value={otherPrice}
                  onChange={(event) => setOtherPrice(event.target.value)}
                  placeholder="R$ 0,00"
                  inputMode="decimal"
                  className="min-h-11 rounded-md border border-input bg-background px-3 text-foreground outline-hidden focus:ring-2 focus:ring-ring"
                  aria-label="Preço do produto manual"
                />
                <button type="button" onClick={addOther} className="min-h-11 rounded-md bg-primary px-4 font-black text-primary-foreground">
                  Adicionar
                </button>
              </div>
            )}
          </div>
        </section>

        {selectedItem && selectedProduct && (
          <section className="rounded-xl border border-primary bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-primary">Personalizando</p>
                <h3 className="mt-1 text-lg font-black text-foreground">{selectedItem.product_name}</h3>
              </div>
              <button type="button" onClick={() => setSelectedItemId(null)} className="text-sm font-bold text-muted-foreground">Fechar</button>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-lg bg-secondary p-2">
              <span className="pl-2 text-sm font-bold">Quantidade</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Diminuir quantidade"
                  onClick={() => updateSelected({ quantity: Math.max(1, selectedItem.quantity - 1) })}
                  className="flex h-10 w-10 items-center justify-center rounded-md bg-background text-foreground"
                >
                  <Minus />
                </button>
                <span className="min-w-6 text-center text-xl font-black">{selectedItem.quantity}</span>
                <button
                  type="button"
                  aria-label="Aumentar quantidade"
                  onClick={() => updateSelected({ quantity: selectedItem.quantity + 1 })}
                  className="flex h-10 w-10 items-center justify-center rounded-md bg-primary text-primary-foreground"
                >
                  <Plus />
                </button>
              </div>
            </div>

            {requiresProtein(selectedProduct) && (
              <div className="mt-4">
                <p className="text-sm font-black text-foreground">Proteína incluída no preço</p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {proteinChoices.map((protein) => {
                    const value = `Proteína: ${protein}`;
                    return (
                      <button
                        key={protein}
                        type="button"
                        onClick={() => chooseProtein(protein)}
                        className={cn(
                          "min-h-11 rounded-md border px-2 text-xs font-bold",
                          selectedItem.customizations.includes(value)
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-secondary text-secondary-foreground",
                        )}
                      >
                        {protein}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {selectedProduct.option_type === "special" && (
              <div className="mt-4">
                <p className="text-sm font-black">Sabor</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {specialChoices.map((choice) => (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => chooseFlavor(choice)}
                      className={cn(
                        "min-h-11 rounded-md border px-2 text-xs font-bold",
                        selectedItem.customizations.includes(`Sabor: ${choice}`)
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-secondary",
                      )}
                    >
                      {choice}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isCarneiro && (
              <div className="mt-4">
                <p className="text-sm font-black">Preparo</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {["Frito", "Cozido"].map((choice) => (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => choosePreparation(choice)}
                      className={cn(
                        "min-h-11 rounded-md border font-bold",
                        selectedItem.customizations.includes(`Preparo: ${choice}`)
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-secondary",
                      )}
                    >
                      {choice}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {availableAddOns.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-black">Adicionais · podem acumular</p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {availableAddOns.map((addon) => (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon)}
                      className={cn(
                        "min-h-12 rounded-md border px-2 text-left text-xs font-bold",
                        selectedItem.addons.some((current) => current.name === addon.name)
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-secondary text-secondary-foreground",
                      )}
                    >
                      {addon.name}
                      <span className="mt-1 block">+ {formatMoney(addon.price_cents)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedProduct.accompaniments.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-black">Acompanhamentos gratuitos</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedProduct.accompaniments.map((accompaniment) => (
                    <button
                      key={accompaniment}
                      type="button"
                      onClick={() => toggleListValue("accompaniments", accompaniment)}
                      className={cn(
                        "min-h-10 rounded-full border px-3 text-xs font-bold",
                        selectedItem.accompaniments.includes(accompaniment)
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-secondary text-secondary-foreground",
                      )}
                    >
                      {accompaniment}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isJuice && (
              <div className="mt-4">
                <p className="text-sm font-black">Personalizações gratuitas</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedProduct.customizations.map((customization) => (
                    <button
                      key={customization}
                      type="button"
                      onClick={() => chooseJuiceOption(customization)}
                      className={cn(
                        "min-h-10 rounded-full border px-3 text-xs font-bold",
                        selectedItem.customizations.includes(customization)
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-secondary text-secondary-foreground",
                      )}
                    >
                      {customization}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4 grid gap-3 sm:grid-cols-[150px_1fr]">
              <label className="text-xs font-bold text-muted-foreground">
                Preço unitário
                <input
                  key={`${selectedItem.id}-${selectedItem.unit_price_cents}`}
                  defaultValue={(selectedItem.unit_price_cents / 100).toFixed(2).replace(".", ",")}
                  inputMode="decimal"
                  onBlur={(event) => {
                    const price = parseMoneyToCents(event.target.value);
                    if (Number.isFinite(price)) updateSelected({ unit_price_cents: price });
                    else toast.error("Preço inválido.");
                  }}
                  className="mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                />
              </label>
              <label className="text-xs font-bold text-muted-foreground">
                Observações
                <input
                  value={selectedItem.notes}
                  onChange={(event) => updateSelected({ notes: event.target.value })}
                  placeholder="Ex.: sem cebola, ponto da carne..."
                  className="mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                />
              </label>
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setItems((current) => current.filter((item) => item.id !== selectedItem.id));
                  setSelectedItemId(null);
                }}
                className="flex min-h-11 items-center gap-2 rounded-md border border-destructive px-3 text-sm font-bold text-destructive"
              >
                <Trash2 className="h-4 w-4" /> Remover
              </button>
              <p className="text-lg font-black text-primary">{formatMoney(calculateLineTotal(selectedItem))}</p>
            </div>
          </section>
        )}
      </div>

      <aside className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card shadow-2xl lg:sticky lg:top-24 lg:z-0 lg:h-fit lg:rounded-xl lg:border lg:shadow-none">
        <div className={cn("max-h-[48vh] overflow-y-auto p-4 lg:max-h-[65vh]", summaryOpen ? "block" : "hidden lg:block")}>
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-black"><ShoppingBag className="h-5 w-5 text-primary" /> Resumo</h2>
            <span className="text-xs font-bold text-muted-foreground">{activeOrderId ? "Comanda aberta" : "Novo pedido"}</span>
          </div>
          <p className="mt-1 text-sm font-bold text-primary">{isTakeaway ? "PARA VIAGEM" : tableNumber ? `Mesa ${tableNumber}` : "Selecione a mesa"}</p>
          <div className="mt-4 space-y-3">
            {items.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Toque nos produtos para montar o pedido.</p>}
            {items.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => setSelectedItemId(item.id)}
                className={cn(
                  "w-full rounded-lg border p-3 text-left",
                  item.id === selectedItemId ? "border-primary bg-primary/10" : "border-border bg-secondary",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-bold">{item.quantity}× {item.product_name}</span>
                  <span className="shrink-0 text-sm font-black text-primary">{formatMoney(calculateLineTotal(item))}</span>
                </div>
                {item.addons.length > 0 && <p className="mt-1 text-xs text-muted-foreground">+ {item.addons.map((addon) => addon.name).join(", ")}</p>}
                {item.accompaniments.length > 0 && <p className="mt-1 text-xs text-muted-foreground">{item.accompaniments.join(", ")}</p>}
                {item.customizations.length > 0 && <p className="mt-1 text-xs text-muted-foreground">{item.customizations.join(" · ")}</p>}
                {item.notes && <p className="mt-1 text-xs text-primary">Obs.: {item.notes}</p>}
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
            <span className="font-bold">Total</span>
            <span className="text-2xl font-black text-primary">{formatMoney(total)}</span>
          </div>
        </div>
        <div className="flex gap-2 border-t border-border p-3 lg:border-0 lg:pt-0">
          <button
            type="button"
            onClick={() => setSummaryOpen((open) => !open)}
            className="flex min-h-14 flex-1 items-center justify-center gap-2 rounded-lg bg-secondary text-sm font-black text-secondary-foreground lg:hidden"
          >
            {summaryOpen ? <ChevronDown /> : <ChevronUp />}
            {items.length} {items.length === 1 ? "item" : "itens"} · {formatMoney(total)}
          </button>
          <button
            type="button"
            onClick={handleProcess}
            disabled={processMutation.isPending}
            className="min-h-14 flex-1 rounded-lg bg-primary px-5 text-base font-black text-primary-foreground disabled:opacity-60 lg:w-full"
          >
            {processMutation.isPending ? "SALVANDO..." : "PROCESSAR"}
          </button>
        </div>
      </aside>
    </div>
  );
}
