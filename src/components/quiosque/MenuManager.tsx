import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Power, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/quiosque/ConfirmDialog";
import {
  createCategory,
  deleteAddOn,
  deleteProduct,
  saveAddOn,
  saveProduct,
  setProductAvailability,
} from "@/lib/quiosque-data";
import { formatMoney, parseMoneyToCents } from "@/lib/order-utils";
import { quiosqueQueryKey } from "@/lib/quiosque-queries";
import type { AddOn, BootstrapData, Product, ProductInput } from "@/lib/quiosque-types";
import { cn } from "@/lib/utils";

const OPTION_TYPES = [
  { value: "none", label: "Sem opção" },
  { value: "pastel", label: "Pastel (adicionais)" },
  { value: "mini_pastel", label: "Mini pastel (adicionais)" },
  { value: "pf_base", label: "Prato feito (escolhe proteína)" },
  { value: "special", label: "Prato especial (escolhe sabor)" },
];

type FormState = {
  id?: string;
  category_id: string;
  name: string;
  price: string;
  area: string;
  description: string;
  available: boolean;
  sort_order: string;
  option_type: string;
  customizations: string;
  accompaniments: string;
  is_protein: boolean;
};

function emptyForm(categoryId: string): FormState {
  return {
    category_id: categoryId,
    name: "",
    price: "",
    area: "",
    description: "",
    available: true,
    sort_order: "0",
    option_type: "none",
    customizations: "",
    accompaniments: "",
    is_protein: false,
  };
}

function formFromProduct(product: Product): FormState {
  return {
    id: product.id,
    category_id: product.category_id,
    name: product.name,
    price: (product.price_cents / 100).toFixed(2).replace(".", ","),
    area: product.area,
    description: product.description,
    available: product.available,
    sort_order: String(product.sort_order),
    option_type: product.option_type,
    customizations: product.customizations.join(", "),
    accompaniments: product.accompaniments.join(", "),
    is_protein: product.is_protein,
  };
}

function splitList(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function MenuManager({ data }: { data: BootstrapData }) {
  const queryClient = useQueryClient();
  const [categoryId, setCategoryId] = useState(data.categories[0]?.id ?? "");
  const [form, setForm] = useState<FormState | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);
  const [newCategory, setNewCategory] = useState("");
  const [addOnGroup, setAddOnGroup] = useState("pasteis");
  const [addOnName, setAddOnName] = useState("");
  const [addOnPrice, setAddOnPrice] = useState("");

  const refresh = () => void queryClient.invalidateQueries({ queryKey: quiosqueQueryKey });

  const saveMutation = useMutation({
    mutationFn: (input: ProductInput) => saveProduct(input),
    onSuccess: () => {
      toast.success("Produto salvo.");
      setForm(null);
      refresh();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível salvar o produto."),
  });

  const availabilityMutation = useMutation({
    mutationFn: ({ productId, available }: { productId: string; available: boolean }) =>
      setProductAvailability(productId, available),
    onSuccess: refresh,
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível alterar a disponibilidade."),
  });

  const deleteMutation = useMutation({
    mutationFn: (productId: string) => deleteProduct(productId),
    onSuccess: () => {
      toast.success("Produto removido.");
      setConfirmDelete(null);
      refresh();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível remover o produto."),
  });

  const categoryMutation = useMutation({
    mutationFn: (name: string) => createCategory(name, data.categories.length + 1),
    onSuccess: () => {
      toast.success("Categoria criada.");
      setNewCategory("");
      refresh();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível criar a categoria."),
  });

  const addOnMutation = useMutation({
    mutationFn: (addOn: Partial<AddOn> & Pick<AddOn, "group_key" | "name" | "price_cents">) => saveAddOn(addOn),
    onSuccess: () => {
      toast.success("Adicional salvo.");
      setAddOnName("");
      setAddOnPrice("");
      refresh();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível salvar o adicional."),
  });

  const deleteAddOnMutation = useMutation({
    mutationFn: (id: string) => deleteAddOn(id),
    onSuccess: () => {
      toast.success("Adicional removido.");
      refresh();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível remover o adicional."),
  });

  const selectedCategory = data.categories.find((category) => category.id === categoryId) ?? data.categories[0];
  const categoryProducts = data.products
    .filter((product) => product.category_id === selectedCategory?.id)
    .sort((a, b) => a.sort_order - b.sort_order);
  const addOnGroups = [...new Set(data.addOns.map((addOn) => addOn.group_key))];
  const groupAddOns = data.addOns
    .filter((addOn) => addOn.group_key === addOnGroup)
    .sort((a, b) => a.sort_order - b.sort_order);

  function submitForm() {
    if (!form) return;
    const price = parseMoneyToCents(form.price);
    if (!form.name.trim() || !Number.isFinite(price)) {
      toast.error("Informe o nome e um preço válido.");
      return;
    }
    const payload: ProductInput = {
      category_id: form.category_id,
      name: form.name.trim(),
      price_cents: price,
      area: form.area.trim(),
      description: form.description.trim(),
      available: form.available,
      sort_order: Number(form.sort_order) || 0,
      option_type: form.option_type,
      customizations: splitList(form.customizations),
      accompaniments: splitList(form.accompaniments),
      is_protein: form.is_protein,
    };
    if (form.id) payload.id = form.id;
    saveMutation.mutate(payload);
  }

  function submitAddOn() {
    const price = parseMoneyToCents(addOnPrice);
    if (!addOnName.trim() || !Number.isFinite(price)) {
      toast.error("Informe o nome e um preço válido para o adicional.");
      return;
    }
    addOnMutation.mutate({
      group_key: addOnGroup,
      name: addOnName.trim(),
      price_cents: price,
      active: true,
      sort_order: groupAddOns.length + 1,
    });
  }

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-lg font-black text-foreground">Categorias</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {data.categories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => setCategoryId(category.id)}
              className={cn(
                "min-h-10 rounded-full border px-3 text-sm font-bold",
                category.id === selectedCategory?.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-secondary text-secondary-foreground hover:border-primary",
              )}
            >
              {category.name}
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <input
            value={newCategory}
            onChange={(event) => setNewCategory(event.target.value)}
            placeholder="Nova categoria"
            className="min-h-11 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-hidden focus:ring-2 focus:ring-ring"
            aria-label="Nome da nova categoria"
          />
          <button
            type="button"
            onClick={() => newCategory.trim() && categoryMutation.mutate(newCategory.trim())}
            className="min-h-11 rounded-md bg-primary px-4 text-sm font-black text-primary-foreground disabled:opacity-60"
            disabled={categoryMutation.isPending}
          >
            Criar
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-black uppercase text-primary">{selectedCategory?.name ?? "Produtos"}</h2>
          <button
            type="button"
            onClick={() => setForm(emptyForm(selectedCategory?.id ?? ""))}
            className="flex min-h-10 items-center gap-2 rounded-md bg-primary px-3 text-sm font-black text-primary-foreground"
          >
            <Plus className="h-4 w-4" /> Novo produto
          </button>
        </div>

        <ul className="mt-4 space-y-2">
          {categoryProducts.length === 0 && (
            <li className="py-8 text-center text-sm text-muted-foreground">Nenhum produto nesta categoria ainda.</li>
          )}
          {categoryProducts.map((product) => (
            <li
              key={product.id}
              className={cn(
                "flex items-center gap-3 rounded-lg border p-3",
                product.available ? "border-border bg-secondary" : "border-destructive bg-destructive/10",
              )}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-foreground">{product.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatMoney(product.price_cents)}
                  {product.area ? ` · ${product.area}` : ""}
                  {product.is_protein ? " · proteína" : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => availabilityMutation.mutate({ productId: product.id, available: !product.available })}
                aria-label={product.available ? `Deixar ${product.name} indisponível` : `Deixar ${product.name} disponível`}
                className={cn(
                  "flex min-h-10 items-center gap-1 rounded-md border px-2 text-xs font-black",
                  product.available
                    ? "border-success text-success"
                    : "border-destructive text-destructive",
                )}
              >
                <Power className="h-4 w-4" />
                {product.available ? "ON" : "OFF"}
              </button>
              <button
                type="button"
                onClick={() => setForm(formFromProduct(product))}
                aria-label={`Editar ${product.name}`}
                className="min-h-10 rounded-md border border-border bg-card px-3 text-xs font-bold text-foreground hover:border-primary"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(product)}
                aria-label={`Remover ${product.name}`}
                className="flex min-h-10 items-center rounded-md border border-destructive px-2 text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      {form && (
        <section className="animate-rise rounded-xl border border-primary bg-card p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-black text-foreground">{form.id ? "Editar produto" : "Novo produto"}</h2>
            <button type="button" onClick={() => setForm(null)} aria-label="Fechar formulário" className="text-muted-foreground">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-bold text-muted-foreground">
              Nome
              <input
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                className="mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
              />
            </label>
            <label className="text-xs font-bold text-muted-foreground">
              Preço
              <input
                value={form.price}
                inputMode="decimal"
                onChange={(event) => setForm({ ...form, price: event.target.value })}
                placeholder="R$ 0,00"
                className="mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
              />
            </label>
            <label className="text-xs font-bold text-muted-foreground">
              Área / grupo
              <input
                value={form.area}
                onChange={(event) => setForm({ ...form, area: event.target.value })}
                placeholder="Ex.: Latinha, Sucos naturais"
                className="mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
              />
            </label>
            <label className="text-xs font-bold text-muted-foreground">
              Ordem de exibição
              <input
                value={form.sort_order}
                inputMode="numeric"
                onChange={(event) => setForm({ ...form, sort_order: event.target.value })}
                className="mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
              />
            </label>
            <label className="text-xs font-bold text-muted-foreground">
              Categoria
              <select
                value={form.category_id}
                onChange={(event) => setForm({ ...form, category_id: event.target.value })}
                className="mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
              >
                {data.categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-bold text-muted-foreground">
              Tipo de opção
              <select
                value={form.option_type}
                onChange={(event) => setForm({ ...form, option_type: event.target.value })}
                className="mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
              >
                {OPTION_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-bold text-muted-foreground sm:col-span-2">
              Descrição
              <input
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                className="mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
              />
            </label>
            <label className="text-xs font-bold text-muted-foreground">
              Personalizações (separadas por vírgula)
              <input
                value={form.customizations}
                onChange={(event) => setForm({ ...form, customizations: event.target.value })}
                placeholder="Frango, Carne, Bauru"
                className="mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
              />
            </label>
            <label className="text-xs font-bold text-muted-foreground">
              Acompanhamentos (separados por vírgula)
              <input
                value={form.accompaniments}
                onChange={(event) => setForm({ ...form, accompaniments: event.target.value })}
                placeholder="Arroz, Salada, Batata palha"
                className="mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
              />
            </label>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm font-bold text-foreground">
              <input
                type="checkbox"
                checked={form.available}
                onChange={(event) => setForm({ ...form, available: event.target.checked })}
                className="h-5 w-5 accent-primary"
              />
              Disponível
            </label>
            <label className="flex items-center gap-2 text-sm font-bold text-foreground">
              <input
                type="checkbox"
                checked={form.is_protein}
                onChange={(event) => setForm({ ...form, is_protein: event.target.checked })}
                className="h-5 w-5 accent-primary"
              />
              É proteína
            </label>
            <button
              type="button"
              onClick={submitForm}
              disabled={saveMutation.isPending}
              className="ml-auto min-h-11 rounded-md bg-primary px-5 text-sm font-black text-primary-foreground disabled:opacity-60"
            >
              {saveMutation.isPending ? "SALVANDO..." : "SALVAR"}
            </button>
          </div>
        </section>
      )}

      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-lg font-black text-foreground">Adicionais</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {addOnGroups.map((group) => (
            <button
              key={group}
              type="button"
              onClick={() => setAddOnGroup(group)}
              className={cn(
                "min-h-10 rounded-full border px-3 text-sm font-bold",
                group === addOnGroup
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-secondary text-secondary-foreground hover:border-primary",
              )}
            >
              {group}
            </button>
          ))}
        </div>

        <ul className="mt-4 space-y-2">
          {groupAddOns.map((addOn) => (
            <li key={addOn.id} className="flex items-center gap-3 rounded-lg border border-border bg-secondary p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-foreground">{addOn.name}</p>
                <p className="text-xs text-muted-foreground">{formatMoney(addOn.price_cents)}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  addOnMutation.mutate({
                    id: addOn.id,
                    group_key: addOn.group_key,
                    name: addOn.name,
                    price_cents: addOn.price_cents,
                    active: !addOn.active,
                    sort_order: addOn.sort_order,
                  })
                }
                className={cn(
                  "min-h-10 rounded-md border px-3 text-xs font-black",
                  addOn.active ? "border-success text-success" : "border-destructive text-destructive",
                )}
              >
                {addOn.active ? "ATIVO" : "INATIVO"}
              </button>
              <button
                type="button"
                onClick={() => deleteAddOnMutation.mutate(addOn.id)}
                aria-label={`Remover adicional ${addOn.name}`}
                className="flex min-h-10 items-center rounded-md border border-destructive px-2 text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_140px_auto]">
          <input
            value={addOnName}
            onChange={(event) => setAddOnName(event.target.value)}
            placeholder="Nome do adicional"
            className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
            aria-label="Nome do novo adicional"
          />
          <input
            value={addOnPrice}
            inputMode="decimal"
            onChange={(event) => setAddOnPrice(event.target.value)}
            placeholder="R$ 0,00"
            className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
            aria-label="Preço do novo adicional"
          />
          <button
            type="button"
            onClick={submitAddOn}
            disabled={addOnMutation.isPending}
            className="min-h-11 rounded-md bg-primary px-4 text-sm font-black text-primary-foreground disabled:opacity-60"
          >
            Adicionar
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmDelete !== null}
        title="Remover produto"
        description={`"${confirmDelete?.name ?? ""}" sairá do cardápio. Pedidos já fechados não são alterados.`}
        confirmLabel="Remover"
        destructive
        onOpenChange={(open) => {
          if (!open) setConfirmDelete(null);
        }}
        onConfirm={() => {
          if (!confirmDelete) return;
          deleteMutation.mutate(confirmDelete.id);
        }}
      />
    </div>
  );
}
