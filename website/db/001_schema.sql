create table media (
  id uuid primary key default gen_random_uuid(),
  mime text not null, bytes bytea not null,
  width int not null, height int not null,
  -- customer photos stay private until their review is approved
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);
create table products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_ar text not null, name_en text not null,
  size_ar text not null default '', size_en text not null default '',
  summary_ar text not null default '', summary_en text not null default '',
  description_ar text not null default '', description_en text not null default '',
  features_ar text[] not null default '{}', features_en text[] not null default '{}',
  uses_ar text[] not null default '{}', uses_en text[] not null default '{}',
  howto_ar text[] not null default '{}', howto_en text[] not null default '{}',
  price_minor int check (price_minor >= 0),      -- piastres; null = not announced yet
  compare_minor int check (compare_minor >= 0),
  stock int check (stock >= 0),                  -- null = not tracked
  model text not null default 'none' check (model in ('none','jar','bottle')),
  image text not null default '',                -- bundled image, used until photos are uploaded
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table product_images (
  media_id uuid primary key references media(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  sort int not null default 0
);
create index on product_images (product_id, sort);

create table customers (
  id uuid primary key default gen_random_uuid(),
  phone text not null unique,
  name text not null, governorate text not null, address text not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start with 1001) unique,
  token uuid not null unique default gen_random_uuid(),   -- unguessable confirmation link
  request_id uuid not null unique,                        -- stops double submits
  customer_id uuid not null references customers(id) on delete restrict,
  name text not null, phone text not null, governorate text not null, address text not null,
  notes text not null default '',
  status text not null default 'new' check (status in ('new','confirmed','shipped','delivered','cancelled')),
  items_minor int, shipping_minor int, total_minor int,   -- null while a price is not announced
  locale text not null default 'ar',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on orders (created_at desc);
create index on orders (status, created_at desc);
create index on orders (customer_id);
create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  name_ar text not null, name_en text not null,
  qty int not null check (qty between 1 and 50),
  unit_minor int check (unit_minor >= 0),
  took_stock boolean not null default false
);
create index on order_items (order_id);
create index on order_items (product_id);

create table reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  order_id uuid not null references orders(id) on delete cascade,
  name text not null, rating int not null check (rating between 1 and 5),
  body text not null, media_id uuid references media(id) on delete set null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  unique (order_id, product_id)
);
create index on reviews (status, created_at desc);

create table faqs (
  id uuid primary key default gen_random_uuid(),
  q_ar text not null, q_en text not null, a_ar text not null, a_en text not null,
  active boolean not null default true, sort int not null default 0
);
create table social_posts (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('facebook','instagram','tiktok')),
  url text not null, caption_ar text not null default '', caption_en text not null default '',
  media_id uuid references media(id) on delete set null,
  created_at timestamptz not null default now()
);
create table settings (key text primary key, value text not null);
create table rate_limits (key text not null, bucket timestamptz not null, hits int not null default 1, primary key (key, bucket));

-- On Supabase the public schema is exposed over HTTP. RLS with no policies closes it;
-- the site connects as the table owner and is unaffected.
alter table media enable row level security;
alter table products enable row level security;
alter table product_images enable row level security;
alter table customers enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table reviews enable row level security;
alter table faqs enable row level security;
alter table social_posts enable row level security;
alter table settings enable row level security;
alter table rate_limits enable row level security;
