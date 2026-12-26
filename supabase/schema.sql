-- ============================================================================
-- PetOne Store (Mini Shopify + Mercado Pago Chile) — Supabase Schema
-- Ejecutar en Supabase SQL Editor. Es seguro re-ejecutarlo (idempotente).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Administradores de la tienda
-- ----------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'owner' check (role in ('owner', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create or replace function public.is_store_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid()
  );
$$;

drop policy if exists "Admins can view own admin record" on public.admin_users;
create policy "Admins can view own admin record"
  on public.admin_users for select
  to authenticated
  using (user_id = auth.uid() or public.is_store_admin());

-- ----------------------------------------------------------------------------
-- 2. Configuración general de la tienda (singleton id = 1)
-- ----------------------------------------------------------------------------
create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  name text not null default 'PetOne Store',
  tagline text not null default 'Seleccionamos en China y Chile artículos llamativos, colores nuevos y accesorios inteligentes para tu mascota.',
  currency text not null default 'CLP',
  country text not null default 'CL',
  whatsapp text not null default '+56912345678',
  support_email text not null default 'hola@petone.cl',
  shipping_flat_rate integer not null default 3990 check (shipping_flat_rate >= 0),
  free_shipping_threshold integer not null default 35000 check (free_shipping_threshold >= 0),
  pickup_enabled boolean not null default true,
  pickup_address text not null default 'Av. Providencia 1234, Local 5, Santiago',
  updated_at timestamptz not null default now()
);

alter table public.store_settings enable row level security;

drop policy if exists "Public can read store settings" on public.store_settings;
create policy "Public can read store settings"
  on public.store_settings for select
  using (true);

drop policy if exists "Admins can update store settings" on public.store_settings;
create policy "Admins can update store settings"
  on public.store_settings for all
  to authenticated
  using (public.is_store_admin())
  with check (public.is_store_admin());

insert into public.store_settings (id)
values (1)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 3. Categorías
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  pet_type text not null default 'both' check (pet_type in ('dog', 'cat', 'both', 'other')),
  description text default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;

drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories"
  on public.categories for select
  using (true);

drop policy if exists "Admins can manage categories" on public.categories;
create policy "Admins can manage categories"
  on public.categories for all
  to authenticated
  using (public.is_store_admin())
  with check (public.is_store_admin());

-- ----------------------------------------------------------------------------
-- 4. Productos y Variantes (control de stock y atributos)
-- ----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text not null default '',
  pet_type text not null default 'both' check (pet_type in ('dog', 'cat', 'both', 'other')),
  brand text not null default '',
  images jsonb not null default '[]'::jsonb,
  base_price integer not null default 0 check (base_price >= 0),
  compare_at_price integer check (compare_at_price is null or compare_at_price >= 0),
  is_active boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_active on public.products(is_active);
create index if not exists idx_products_pet_type on public.products(pet_type);

alter table public.products enable row level security;

drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products"
  on public.products for select
  using (is_active = true or public.is_store_admin());

drop policy if exists "Admins can manage products" on public.products;
create policy "Admins can manage products"
  on public.products for all
  to authenticated
  using (public.is_store_admin())
  with check (public.is_store_admin());

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null default '',
  title text not null,
  attributes jsonb not null default '{}'::jsonb,
  price integer not null check (price >= 0),
  compare_at_price integer check (compare_at_price is null or compare_at_price >= 0),
  stock integer not null default 0 check (stock >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_variants_product on public.product_variants(product_id);

alter table public.product_variants enable row level security;

drop policy if exists "Public can read active variants" on public.product_variants;
create policy "Public can read active variants"
  on public.product_variants for select
  using (
    is_active = true
    or public.is_store_admin()
  );

drop policy if exists "Admins can manage variants" on public.product_variants;
create policy "Admins can manage variants"
  on public.product_variants for all
  to authenticated
  using (public.is_store_admin())
  with check (public.is_store_admin());

-- ----------------------------------------------------------------------------
-- 5. Pedidos e ítems de pedido
-- ----------------------------------------------------------------------------
create sequence if not exists public.order_number_seq start 1001;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('PO-' || nextval('public.order_number_seq')::text),
  status text not null default 'pending_payment' check (
    status in (
      'pending_payment',
      'paid',
      'preparing',
      'shipped',
      'delivered',
      'cancelled',
      'refunded'
    )
  ),
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  shipping_method text not null default 'delivery' check (shipping_method in ('delivery', 'pickup')),
  shipping_address jsonb not null default '{}'::jsonb,
  subtotal integer not null check (subtotal >= 0),
  shipping_cost integer not null default 0 check (shipping_cost >= 0),
  total integer not null check (total >= 0),
  currency text not null default 'CLP',
  mp_preference_id text,
  mp_payment_id text,
  mp_status text,
  mp_status_detail text,
  stock_deducted boolean not null default false,
  notes text default '',
  tracking_token text not null default encode(gen_random_bytes(16), 'hex'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_created_at on public.orders(created_at desc);
create index if not exists idx_orders_mp_payment_id on public.orders(mp_payment_id);

alter table public.orders enable row level security;

drop policy if exists "Admins can manage orders" on public.orders;
create policy "Admins can manage orders"
  on public.orders for all
  to authenticated
  using (public.is_store_admin())
  with check (public.is_store_admin());

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  variant_title text not null default '',
  sku text not null default '',
  unit_price integer not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  image_url text default ''
);

create index if not exists idx_order_items_order on public.order_items(order_id);

alter table public.order_items enable row level security;

drop policy if exists "Admins can manage order items" on public.order_items;
create policy "Admins can manage order items"
  on public.order_items for all
  to authenticated
  using (public.is_store_admin())
  with check (public.is_store_admin());

-- ----------------------------------------------------------------------------
-- 6. Conexión Mercado Pago OAuth (SOLO service_role — cero acceso cliente)
-- ----------------------------------------------------------------------------
create table if not exists public.mp_connections (
  id integer primary key default 1 check (id = 1),
  mp_user_id text not null,
  mp_nickname text default '',
  mp_email text default '',
  mp_site_id text default 'MLC',
  access_token text not null,
  refresh_token text not null,
  public_key text default '',
  token_type text default 'Bearer',
  scope text default '',
  expires_at timestamptz not null,
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.mp_connections enable row level security;
-- Sin políticas para anon ni authenticated: solo accesible vía SUPABASE_SERVICE_ROLE_KEY.

create table if not exists public.oauth_states (
  state text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  code_verifier text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.oauth_states enable row level security;
-- Sin políticas para anon ni authenticated: solo accesible vía SUPABASE_SERVICE_ROLE_KEY.

-- ----------------------------------------------------------------------------
-- 7. RPC atómico e idempotente para confirmar pago y descontar stock
-- ----------------------------------------------------------------------------
create or replace function public.confirm_order_payment(
  p_order_id uuid,
  p_mp_payment_id text,
  p_mp_status text,
  p_mp_status_detail text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
begin
  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'order_not_found');
  end if;

  -- Si el pago fue aprobado y aún no se descontó el stock
  if p_mp_status = 'approved' then
    if not v_order.stock_deducted then
      for v_item in
        select variant_id, quantity
        from public.order_items
        where order_id = p_order_id and variant_id is not null
      loop
        update public.product_variants
        set
          stock = greatest(0, stock - v_item.quantity),
          updated_at = now()
        where id = v_item.variant_id;
      end loop;
    end if;

    update public.orders
    set
      status = case when status = 'pending_payment' then 'paid' else status end,
      mp_payment_id = coalesce(p_mp_payment_id, mp_payment_id),
      mp_status = p_mp_status,
      mp_status_detail = coalesce(p_mp_status_detail, mp_status_detail),
      stock_deducted = true,
      updated_at = now()
    where id = p_order_id;

    return jsonb_build_object('ok', true, 'status', 'paid', 'stock_deducted', true);
  end if;

  -- Otros estados reportados por Mercado Pago
  update public.orders
  set
    status = case
      when p_mp_status in ('rejected', 'cancelled') and status = 'pending_payment' then 'cancelled'
      when p_mp_status in ('refunded', 'charged_back') then 'refunded'
      else status
    end,
    mp_payment_id = coalesce(p_mp_payment_id, mp_payment_id),
    mp_status = p_mp_status,
    mp_status_detail = coalesce(p_mp_status_detail, mp_status_detail),
    updated_at = now()
  where id = p_order_id;

  return jsonb_build_object('ok', true, 'mp_status', p_mp_status);
end;
$$;

-- ----------------------------------------------------------------------------
-- 8. Storage bucket para fotos de productos
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "Public can view product images" on storage.objects;
create policy "Public can view product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

drop policy if exists "Admins can upload product images" on storage.objects;
create policy "Admins can upload product images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images' and public.is_store_admin());

drop policy if exists "Admins can update product images" on storage.objects;
create policy "Admins can update product images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images' and public.is_store_admin());

drop policy if exists "Admins can delete product images" on storage.objects;
create policy "Admins can delete product images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images' and public.is_store_admin());

-- ----------------------------------------------------------------------------
-- 9. Categorías iniciales recomendadas
-- ----------------------------------------------------------------------------
insert into public.categories (name, slug, pet_type, description, sort_order)
values
  ('Alimento y Snacks', 'alimento-snacks', 'both', 'Alimento seco, húmedo y premios saludables', 1),
  ('Juguetes', 'juguetes', 'both', 'Mordedores, rascadores y juguetes interactivos', 2),
  ('Paseo y Collares', 'paseo-collares', 'dog', 'Arneses ergonómicos, correas y collares', 3),
  ('Camas y Descanso', 'camas-descanso', 'both', 'Camas ortopédicas, cuevas y mantas', 4),
  ('Higiene y Arena', 'higiene-arena', 'both', 'Shampoos, cepillos y arenas aglutinantes', 5)
on conflict (slug) do nothing;

-- ============================================================================
-- IMPORTANTE: Después de crear tu cuenta en Supabase Auth (Authentication > Users),
-- ejecuta lo siguiente reemplazando el UUID y tu correo para habilitarte como admin:
--
--   insert into public.admin_users (user_id, email, role)
--   values ('TU-USER-UUID-DE-AUTH', 'tu-correo@ejemplo.cl', 'owner')
--   on conflict (user_id) do nothing;
-- ============================================================================
