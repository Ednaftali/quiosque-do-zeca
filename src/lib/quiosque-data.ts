import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type {
  AddOn,
  BootstrapData,
  OrderInput,
  OrderWithItems,
  ProductInput,
  TipOperation,
} from "./quiosque-types";

function failure(error: { message: string } | null, fallback: string): Error | null {
  return error ? new Error(error.message || fallback) : null;
}

export async function fetchBootstrap(): Promise<BootstrapData> {
  const [categories, products, addOns, orders, stats, tipBalance, tipTransactions] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order"),
    supabase.from("products").select("*").order("sort_order"),
    supabase.from("add_ons").select("*").order("sort_order"),
    supabase.from("orders").select("*, order_items(*)").order("created_at", { ascending: false }).limit(300),
    supabase.rpc("get_order_statistics"),
    supabase.from("tip_balances").select("*").eq("id", "main").single(),
    supabase.from("tip_transactions").select("*").order("created_at", { ascending: false }).limit(150),
  ]);

  const firstError =
    failure(categories.error, "Erro ao carregar categorias") ??
    failure(products.error, "Erro ao carregar produtos") ??
    failure(addOns.error, "Erro ao carregar adicionais") ??
    failure(orders.error, "Erro ao carregar pedidos") ??
    failure(stats.error, "Erro ao carregar estatísticas") ??
    failure(tipBalance.error, "Erro ao carregar gorjetas") ??
    failure(tipTransactions.error, "Erro ao carregar histórico de gorjetas");
  if (firstError) throw firstError;

  const statistics = stats.data?.[0] ?? { paid_count: 0, revenue_cents: 0 };
  if (!tipBalance.data) throw new Error("Saldo de gorjetas não encontrado.");
  return {
    categories: categories.data ?? [],
    products: products.data ?? [],
    addOns: addOns.data ?? [],
    orders: (orders.data ?? []) as OrderWithItems[],
    stats: statistics,
    tipBalance: tipBalance.data,
    tipTransactions: tipTransactions.data ?? [],
  };
}

export async function processOrder(input: OrderInput): Promise<string> {
  const items = input.items.map((item) => ({
    product_id: item.product_id,
    product_name: item.product_name,
    unit_price_cents: item.unit_price_cents,
    quantity: item.quantity,
    addons: item.addons,
    accompaniments: item.accompaniments,
    customizations: item.customizations,
    notes: item.notes,
  }));
  const { data, error } = await supabase.rpc("process_order", {
    p_order_id: input.orderId as string,
    p_table_number: input.tableNumber ?? 0,
    p_is_takeaway: input.isTakeaway,
    p_items: items as unknown as Json,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function closeOrder(orderId: string, status: "paid" | "discarded"): Promise<void> {
  const { error } = await supabase.rpc("close_order", { p_order_id: orderId, p_status: status });
  if (error) throw new Error(error.message);
}

export async function applyTipOperation(operation: TipOperation, amountCents: number): Promise<void> {
  const { error } = await supabase.rpc("apply_tip_operation", {
    p_operation: operation,
    p_amount_cents: amountCents,
  });
  if (error) throw new Error(error.message);
}

export async function saveProduct(input: ProductInput): Promise<void> {
  const payload = {
    category_id: input.category_id,
    name: input.name,
    price_cents: input.price_cents,
    area: input.area,
    description: input.description,
    available: input.available,
    sort_order: input.sort_order,
    option_type: input.option_type,
    customizations: input.customizations,
    accompaniments: input.accompaniments,
    is_protein: input.is_protein,
  };
  const result = input.id
    ? await supabase.from("products").update(payload).eq("id", input.id)
    : await supabase.from("products").insert(payload);
  if (result.error) throw new Error(result.error.message);
}

export async function deleteProduct(productId: string): Promise<void> {
  const { error } = await supabase.from("products").delete().eq("id", productId);
  if (error) throw new Error(error.message);
}

export async function createCategory(name: string, sortOrder: number): Promise<void> {
  const { error } = await supabase.from("categories").insert({ name, sort_order: sortOrder });
  if (error) throw new Error(error.message);
}

export async function saveAddOn(addOn: Partial<AddOn> & Pick<AddOn, "group_key" | "name" | "price_cents">): Promise<void> {
  const payload = {
    group_key: addOn.group_key,
    name: addOn.name,
    price_cents: addOn.price_cents,
    active: addOn.active ?? true,
    sort_order: addOn.sort_order ?? 0,
  };
  const result = addOn.id
    ? await supabase.from("add_ons").update(payload).eq("id", addOn.id)
    : await supabase.from("add_ons").insert(payload);
  if (result.error) throw new Error(result.error.message);
}

export async function deleteAddOn(id: string): Promise<void> {
  const { error } = await supabase.from("add_ons").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function setProductAvailability(productId: string, available: boolean): Promise<void> {
  const { error } = await supabase.from("products").update({ available }).eq("id", productId);
  if (error) throw new Error(error.message);
}
