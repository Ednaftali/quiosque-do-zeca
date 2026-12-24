CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  name text NOT NULL,
  price_cents integer NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
  area text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  available boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  option_type text NOT NULL DEFAULT 'none',
  customizations text[] NOT NULL DEFAULT '{}',
  accompaniments text[] NOT NULL DEFAULT '{}',
  is_protein boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.add_ons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_key text NOT NULL,
  name text NOT NULL,
  price_cents integer NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (group_key, name)
);

CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  table_number integer,
  is_takeaway boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'discarded')),
  total_cents integer NOT NULL DEFAULT 0 CHECK (total_cents >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz
);

CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  unit_price_cents integer NOT NULL CHECK (unit_price_cents >= 0),
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  addons jsonb NOT NULL DEFAULT '[]'::jsonb,
  accompaniments text[] NOT NULL DEFAULT '{}',
  customizations text[] NOT NULL DEFAULT '{}',
  notes text NOT NULL DEFAULT '',
  line_total_cents integer NOT NULL DEFAULT 0 CHECK (line_total_cents >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.tip_balances (
  id text PRIMARY KEY DEFAULT 'main' CHECK (id = 'main'),
  receivable_cents integer NOT NULL DEFAULT 0 CHECK (receivable_cents >= 0),
  received_cents integer NOT NULL DEFAULT 0 CHECK (received_cents >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.tip_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  operation text NOT NULL CHECK (operation IN ('add', 'receive', 'remove_receivable', 'remove_received')),
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  receivable_after_cents integer NOT NULL,
  received_after_cents integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX products_category_sort_idx ON public.products (category_id, sort_order);
CREATE INDEX products_available_idx ON public.products (available);
CREATE INDEX add_ons_group_sort_idx ON public.add_ons (group_key, sort_order);
CREATE INDEX orders_status_created_idx ON public.orders (status, created_at DESC);
CREATE INDEX order_items_order_id_idx ON public.order_items (order_id);
CREATE INDEX order_items_product_id_idx ON public.order_items (product_id);
CREATE INDEX tip_transactions_created_idx ON public.tip_transactions (created_at DESC);
CREATE UNIQUE INDEX orders_one_pending_per_table_idx ON public.orders (table_number) WHERE status = 'pending' AND is_takeaway = false AND table_number IS NOT NULL;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories, public.products, public.add_ons, public.orders, public.order_items, public.tip_balances, public.tip_transactions TO anon, authenticated;
GRANT ALL ON public.categories, public.products, public.add_ons, public.orders, public.order_items, public.tip_balances, public.tip_transactions TO service_role;

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.add_ons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tip_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tip_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Quiosque categories access" ON public.categories FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Quiosque products access" ON public.products FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Quiosque addons access" ON public.add_ons FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Quiosque orders access" ON public.orders FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Quiosque order items access" ON public.order_items FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Quiosque tip balances access" ON public.tip_balances FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Quiosque tip transactions access" ON public.tip_transactions FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.process_order(p_order_id uuid, p_table_number integer, p_is_takeaway boolean, p_items jsonb)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id uuid := p_order_id;
  v_item jsonb;
  v_addons jsonb;
  v_total integer := 0;
  v_line_total integer;
  v_quantity integer;
  v_unit_price integer;
  v_addons_total integer;
BEGIN
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Adicione ao menos um produto ao pedido.';
  END IF;
  IF NOT COALESCE(p_is_takeaway, false) AND (p_table_number IS NULL OR p_table_number < 1 OR p_table_number > 10) THEN
    RAISE EXCEPTION 'Selecione uma mesa de 1 a 10 ou PARA VIAGEM.';
  END IF;

  IF v_order_id IS NULL AND NOT COALESCE(p_is_takeaway, false) THEN
    SELECT id INTO v_order_id FROM public.orders
      WHERE table_number = p_table_number AND is_takeaway = false AND status = 'pending'
      LIMIT 1;
  END IF;

  IF v_order_id IS NOT NULL THEN
    PERFORM 1 FROM public.orders WHERE id = v_order_id AND status = 'pending' FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Este pedido já foi fechado e não pode ser editado.';
    END IF;
    UPDATE public.orders SET table_number = CASE WHEN p_is_takeaway THEN NULL ELSE p_table_number END,
      is_takeaway = COALESCE(p_is_takeaway, false), updated_at = now() WHERE id = v_order_id;
    DELETE FROM public.order_items WHERE order_id = v_order_id;
  ELSE
    INSERT INTO public.orders (table_number, is_takeaway) VALUES (CASE WHEN p_is_takeaway THEN NULL ELSE p_table_number END, COALESCE(p_is_takeaway, false))
      RETURNING id INTO v_order_id;
  END IF;

  FOR v_item IN SELECT jsonb_array_elements(p_items)
  LOOP
    v_addons := COALESCE(v_item->'addons', '[]'::jsonb);
    v_addons_total := COALESCE((SELECT SUM((addon->>'price_cents')::integer) FROM jsonb_array_elements(v_addons) AS addon), 0);
    v_unit_price := GREATEST(0, COALESCE((v_item->>'unit_price_cents')::integer, 0));
    v_quantity := GREATEST(1, COALESCE((v_item->>'quantity')::integer, 1));
    v_line_total := v_quantity * (v_unit_price + v_addons_total);
    v_total := v_total + v_line_total;
    INSERT INTO public.order_items (order_id, product_id, product_name, unit_price_cents, quantity, addons, accompaniments, customizations, notes, line_total_cents)
    VALUES (
      v_order_id,
      NULLIF(v_item->>'product_id', '')::uuid,
      COALESCE(v_item->>'product_name', 'Produto'),
      v_unit_price,
      v_quantity,
      v_addons,
      COALESCE((SELECT array_agg(value) FROM jsonb_array_elements_text(COALESCE(v_item->'accompaniments', '[]'::jsonb)) AS value), ARRAY[]::text[]),
      COALESCE((SELECT array_agg(value) FROM jsonb_array_elements_text(COALESCE(v_item->'customizations', '[]'::jsonb)) AS value), ARRAY[]::text[]),
      COALESCE(v_item->>'notes', ''),
      v_line_total
    );
  END LOOP;

  UPDATE public.orders SET total_cents = v_total, updated_at = now() WHERE id = v_order_id;
  RETURN v_order_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.close_order(p_order_id uuid, p_status text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%rowtype;
BEGIN
  IF p_status NOT IN ('paid', 'discarded') THEN
    RAISE EXCEPTION 'Status de fechamento inválido.';
  END IF;
  UPDATE public.orders SET status = p_status, closed_at = now(), updated_at = now()
    WHERE id = p_order_id AND status = 'pending'
    RETURNING * INTO v_order;
  IF NOT FOUND THEN
    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Pedido não encontrado.';
    END IF;
  END IF;
  RETURN jsonb_build_object('id', v_order.id, 'status', v_order.status, 'total_cents', v_order.total_cents);
END;
$$;

CREATE OR REPLACE FUNCTION public.apply_tip_operation(p_operation text, p_amount_cents integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_balance public.tip_balances%rowtype;
  v_receivable integer;
  v_received integer;
BEGIN
  IF p_amount_cents IS NULL OR p_amount_cents <= 0 THEN
    RAISE EXCEPTION 'Informe um valor maior que zero.';
  END IF;
  IF p_operation NOT IN ('add', 'receive', 'remove_receivable', 'remove_received') THEN
    RAISE EXCEPTION 'Operação de gorjeta inválida.';
  END IF;
  SELECT * INTO v_balance FROM public.tip_balances WHERE id = 'main' FOR UPDATE;
  IF NOT FOUND THEN
    INSERT INTO public.tip_balances (id) VALUES ('main') RETURNING * INTO v_balance;
  END IF;
  v_receivable := v_balance.receivable_cents;
  v_received := v_balance.received_cents;
  IF p_operation = 'add' THEN
    v_receivable := v_receivable + p_amount_cents;
  ELSIF p_operation = 'receive' THEN
    IF p_amount_cents > v_receivable THEN RAISE EXCEPTION 'O recebimento não pode ser maior que o saldo a receber.'; END IF;
    v_receivable := v_receivable - p_amount_cents;
    v_received := v_received + p_amount_cents;
  ELSIF p_operation = 'remove_receivable' THEN
    IF p_amount_cents > v_receivable THEN RAISE EXCEPTION 'A remoção não pode deixar o saldo a receber negativo.'; END IF;
    v_receivable := v_receivable - p_amount_cents;
  ELSE
    IF p_amount_cents > v_received THEN RAISE EXCEPTION 'A remoção não pode deixar o saldo recebido negativo.'; END IF;
    v_received := v_received - p_amount_cents;
  END IF;
  UPDATE public.tip_balances SET receivable_cents = v_receivable, received_cents = v_received, updated_at = now() WHERE id = 'main';
  INSERT INTO public.tip_transactions (operation, amount_cents, receivable_after_cents, received_after_cents)
    VALUES (p_operation, p_amount_cents, v_receivable, v_received);
  RETURN jsonb_build_object('receivable_cents', v_receivable, 'received_cents', v_received);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_order_statistics()
RETURNS TABLE(paid_count bigint, revenue_cents bigint)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT COUNT(*), COALESCE(SUM(total_cents), 0)::bigint FROM public.orders WHERE status = 'paid';
$$;

REVOKE ALL ON FUNCTION public.process_order(uuid, integer, boolean, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.close_order(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.apply_tip_operation(text, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_order_statistics() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.process_order(uuid, integer, boolean, jsonb) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.close_order(uuid, text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.apply_tip_operation(text, integer) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_order_statistics() TO anon, authenticated, service_role;

INSERT INTO public.categories (name, sort_order) VALUES
  ('Pastéis', 1), ('Pastéis doces', 2), ('Mini pastéis', 3), ('Mini pizzas', 4),
  ('Kit festa', 5), ('Adicionais', 6), ('Adicionais especiais', 7), ('Prato feito', 8),
  ('Pratos especiais', 9), ('Porções', 10), ('Caldos', 11), ('Fritas', 12), ('Bebidas', 13), ('Salgados', 14);

INSERT INTO public.products (category_id, name, price_cents, sort_order, option_type)
SELECT c.id, v.name, v.price, v.sort_order, 'pastel' FROM public.categories c
CROSS JOIN (VALUES
  ('Frango',1200,1),('Frango com queijo',1500,2),('Carne',1200,3),('Carne com queijo',1500,4),
  ('Calabresa',1200,5),('Calabresa com queijo',1500,6),('Queijo',1200,7),('Banana',1200,8),
  ('Misto',1500,9),('Pizza',1700,10),('Pizza de carne seca',2000,11),('Pizza com calabresa',1700,12),
  ('Pizza com frango',1700,13),('Banana real',1500,14),('Carne seca',1700,15),('Bode',1800,16),
  ('Bacalhau',1700,17),('Camarão',2000,18),('Sertanejo',2000,19),('Nordestino',2000,20),
  ('À moda da casa',2000,21),('Bacon',1700,22),('Mistão',3000,23)
) AS v(name, price, sort_order) WHERE c.name = 'Pastéis';

INSERT INTO public.products (category_id, name, price_cents, sort_order)
SELECT c.id, v.name, v.price, v.sort_order FROM public.categories c
CROSS JOIN (VALUES ('Romeu e Julieta',1500,1),('Banana com doce de leite',1500,2),('Nutella',1500,3),('Nutella com morango',2000,4)) AS v(name, price, sort_order)
WHERE c.name = 'Pastéis doces';

INSERT INTO public.products (category_id, name, price_cents, sort_order, option_type)
SELECT c.id, v.name, 600, v.sort_order, 'mini_pastel' FROM public.categories c
CROSS JOIN (VALUES ('Carne',1),('Frango',2),('Queijo',3),('Calabresa',4)) AS v(name, sort_order)
WHERE c.name = 'Mini pastéis';

INSERT INTO public.products (category_id, name, price_cents, sort_order, accompaniments)
SELECT c.id, v.name, 1500, v.sort_order, ARRAY['Mussarela','Catupiry','Molho de tomate'] FROM public.categories c
CROSS JOIN (VALUES ('Frango',1),('Calabresa',2),('Carne seca',3),('Mussarela',4),('Bauru',5)) AS v(name, sort_order)
WHERE c.name = 'Mini pizzas';

INSERT INTO public.products (category_id, name, price_cents, sort_order)
SELECT id, '8 pastéis', 2000, 1 FROM public.categories WHERE name = 'Kit festa';

INSERT INTO public.products (category_id, name, price_cents, sort_order)
SELECT c.id, v.name, v.price, v.sort_order FROM public.categories c
CROSS JOIN (VALUES ('Arroz',1500,1),('Feijão tropeiro ou caldo',1500,2),('Vinagrete',1000,3),('Farofa',1000,4)) AS v(name, price, sort_order)
WHERE c.name = 'Adicionais';

INSERT INTO public.products (category_id, name, price_cents, sort_order)
SELECT c.id, v.name, v.price, v.sort_order FROM public.categories c
CROSS JOIN (VALUES ('Carne seca',500,1),('Carne',500,2),('Banana',500,3),('Camarão',1000,4),('Bacalhau',1000,5)) AS v(name, price, sort_order)
WHERE c.name = 'Adicionais especiais';

INSERT INTO public.products (category_id, name, price_cents, sort_order, option_type, accompaniments, is_protein)
SELECT c.id, v.name, v.price, v.sort_order, v.option_type, ARRAY['Feijão de caldo','Feijão tropeiro','Arroz','Farofa','Salada'], v.is_protein FROM public.categories c
CROSS JOIN (VALUES
  ('Carneiro frito ou cozido',2500,1,'protein',true),('Carne de sol',2500,2,'protein',true),
  ('Filé de frango',2500,3,'protein',true),('Galinha caipira',2500,4,'protein',true),
  ('Costela bovina',2500,5,'protein',true),('Mocotó',2500,6,'protein',true),
  ('Feijoada',3000,7,'pf_base',false),('Mandioca',2000,8,'pf_base',false),('Cuscuz',2000,9,'pf_base',false)
) AS v(name, price, sort_order, option_type, is_protein) WHERE c.name = 'Prato feito';

INSERT INTO public.products (category_id, name, price_cents, sort_order, option_type, customizations, accompaniments)
SELECT c.id, v.name, v.price, v.sort_order, 'special', v.customizations, ARRAY['Arroz','Salada','Batata palha'] FROM public.categories c
CROSS JOIN (VALUES
  ('Panqueca de frango, carne ou bauru',2500,1,ARRAY['Frango','Carne','Bauru']),
  ('Lasanha de carne, frango ou presunto',4000,2,ARRAY['Carne','Frango','Presunto']),
  ('Parmegiana de frango ou carne',3000,3,ARRAY['Frango','Carne']),
  ('Omelete de frango, carne ou bauru',2000,4,ARRAY['Frango','Carne','Bauru'])
) AS v(name, price, sort_order, customizations) WHERE c.name = 'Pratos especiais';

INSERT INTO public.products (category_id, name, price_cents, sort_order, accompaniments)
SELECT c.id, v.name, v.price, v.sort_order, ARRAY['Farofa','Vinagrete','Batata frita'] FROM public.categories c
CROSS JOIN (VALUES
  ('Frango a passarinha — Meia',4000,1),('Frango a passarinha — Inteira',6000,2),
  ('Isca de frango — Meia',4000,3),('Isca de frango — Inteira',6000,4),
  ('Carneiro — Meia',4500,5),('Carneiro — Inteira',8000,6),
  ('Carne de sol — Meia',4500,7),('Carne de sol — Inteira',7000,8)
) AS v(name, price, sort_order) WHERE c.name = 'Porções';

INSERT INTO public.products (category_id, name, price_cents, sort_order)
SELECT c.id, v.name, 1500, v.sort_order FROM public.categories c
CROSS JOIN (VALUES ('Mocotó',1),('Aipim',2),('Galinha',3),('Caldo verde',4)) AS v(name, sort_order)
WHERE c.name = 'Caldos';

INSERT INTO public.products (category_id, name, price_cents, sort_order)
SELECT c.id, v.name, v.price, v.sort_order FROM public.categories c
CROSS JOIN (VALUES ('Mandioca inteira',3000,1),('Mandioca meia',1500,2),('Batata frita inteira',3000,3),('Batata frita meia',1500,4)) AS v(name, price, sort_order)
WHERE c.name = 'Fritas';

INSERT INTO public.products (category_id, name, price_cents, area, sort_order)
SELECT c.id, v.name, v.price, v.area, v.sort_order FROM public.categories c
CROSS JOIN (VALUES
  ('Fanta',600,'Latinha',1),('Sprite',600,'Latinha',2),('Coca-Cola',600,'Latinha',3),('Brahma',600,'Latinha',4),('Guaraná',600,'Latinha',5),
  ('Coca-Cola 600 ml',1000,'Garrafa de 600 ml',10),('Coca-Cola 1 litro',1200,'Garrafa de 1 litro',11),
  ('Guaraná 1 litro',1000,'Garrafa de 1 litro',12),('Pepsi 1 litro',1000,'Garrafa de 1 litro',13),
  ('Café',200,'Cafés',20),('Café com leite',300,'Cafés',21),
  ('Brahma',600,'Cervejas',30),('Skol',600,'Cervejas',31),('Original',600,'Cervejas',32),
  ('Heineken',1000,'Cervejas',33),('Corona',1000,'Cervejas',34),('Amstel',600,'Cervejas',35),
  ('Água',300,'Outras bebidas',40),('Água com gás',600,'Outras bebidas',41)
) AS v(name, price, area, sort_order) WHERE c.name = 'Bebidas';

INSERT INTO public.products (category_id, name, price_cents, area, sort_order, customizations)
SELECT c.id, 'Suco de ' || v.flavor || ' — ' || v.size, v.price, 'Sucos naturais', v.sort_order, ARRAY['Com açúcar','Sem açúcar','Com gelo','Sem gelo','Com limão','Sem limão'] FROM public.categories c
CROSS JOIN (VALUES
  ('Laranja','Copo',800,50),('Laranja','Jarra',1000,51),('Morango','Copo',800,52),('Morango','Jarra',1000,53),
  ('Maracujá','Copo',800,54),('Maracujá','Jarra',1000,55),('Goiaba','Copo',800,56),('Goiaba','Jarra',1000,57),
  ('Limão','Copo',800,58),('Limão','Jarra',1000,59)
) AS v(flavor, size, price, sort_order) WHERE c.name = 'Bebidas';

INSERT INTO public.products (category_id, name, price_cents, sort_order)
SELECT c.id, v.name, 600, v.sort_order FROM public.categories c
CROSS JOIN (VALUES ('Coxinha',1),('Risole',2),('Enroladinho',3)) AS v(name, sort_order)
WHERE c.name = 'Salgados';

INSERT INTO public.add_ons (group_key, name, price_cents, sort_order) VALUES
  ('pasteis','Queijo',400,1),('pasteis','Catupiry',400,2),('pasteis','Cheddar',400,3),
  ('pasteis','Calabresa',400,4),('pasteis','Salada',300,5),('pasteis','Milho',300,6),
  ('mini_pasteis','Queijo',200,1),('mini_pasteis','Catupiry',200,2),('mini_pasteis','Cheddar',200,3),
  ('mini_pasteis','Milho',200,4),('mini_pasteis','Carne',200,5);

INSERT INTO public.tip_balances (id) VALUES ('main');
