import type { Tables } from "@/integrations/supabase/types";

export type Category = Tables<"categories">;
export type Product = Tables<"products">;
export type AddOn = Tables<"add_ons">;
export type Order = Tables<"orders">;
export type OrderItem = Tables<"order_items">;
export type TipBalance = Tables<"tip_balances">;
export type TipTransaction = Tables<"tip_transactions">;

export type AddOnSnapshot = {
  name: string;
  price_cents: number;
};

export type OrderWithItems = Order & {
  order_items: OrderItem[];
};

export type DraftItem = {
  id: string;
  product_id: string | null;
  product_name: string;
  unit_price_cents: number;
  quantity: number;
  addons: AddOnSnapshot[];
  accompaniments: string[];
  customizations: string[];
  notes: string;
  option_type: string;
};

export type OrderInput = {
  orderId: string | null;
  tableNumber: number | null;
  isTakeaway: boolean;
  items: DraftItem[];
};

export type ProductInput = {
  id?: string;
  category_id: string;
  name: string;
  price_cents: number;
  area: string;
  description: string;
  available: boolean;
  sort_order: number;
  option_type: string;
  customizations: string[];
  accompaniments: string[];
  is_protein: boolean;
};

export type BootstrapData = {
  categories: Category[];
  products: Product[];
  addOns: AddOn[];
  orders: OrderWithItems[];
  stats: {
    paid_count: number;
    revenue_cents: number;
  };
  tipBalance: TipBalance;
  tipTransactions: TipTransaction[];
};

export type TipOperation = "add" | "receive" | "remove_receivable" | "remove_received";
