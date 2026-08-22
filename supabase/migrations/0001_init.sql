-- Gardenias: initial Postgres schema, migrating off Firestore.
-- Run this once in the Supabase Dashboard SQL Editor (Project -> SQL Editor -> New query -> paste -> Run).

create extension if not exists "pgcrypto";

-- ============================================================
-- profiles (extends auth.users; one table for admins + customers)
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'customer' check (role in ('customer','admin')),
  first_name text,
  last_name text,
  phone text,
  square_customer_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- categories
-- ============================================================
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  short_description text,
  full_description text,
  is_active boolean not null default true,
  icon_url text,
  card_banner_url text,
  cover_image_url text,
  accent_color text default '#008d80',
  display_order integer not null default 0,
  seo_title text,
  seo_description text,
  slug text not null unique,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index categories_active_order_idx on public.categories (is_active, display_order);

-- ============================================================
-- staff
-- ============================================================
create table public.staff (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique,
  email text not null,
  phone text,
  title text,
  picture_url text,
  hero_image_url text,
  short_description text,
  corporate_name text,
  address text,
  is_active boolean not null default true,
  display_order integer not null default 0,
  short_bio text,
  full_biography text,
  credentials text,
  areas_of_specialization text[],
  years_of_experience text,
  spoken_languages text[],
  education jsonb,
  associations text,
  booking_link text,
  square_team_member_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index staff_active_order_idx on public.staff (is_active, display_order);

-- ============================================================
-- services
-- ============================================================
create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  short_description text,
  full_description text,
  category_id uuid references public.categories(id) on delete set null,
  is_active boolean not null default true,
  session_durations jsonb not null default '[]',
  tax_type text check (tax_type in ('non-taxable','taxable')),
  buffer_time integer,
  package_options jsonb,
  special_offer text,
  who_its_for text[],
  common_conditions text[],
  expected_benefits text[],
  contraindications text[],
  when_to_see_doctor text,
  first_visit_overview text,
  what_to_wear text[],
  aftercare_advice text[],
  hero_image_url text,
  gallery_image_urls text[],
  icon_url text,
  video_link text,
  booking_link text,
  pre_booking_note text,
  post_booking_instructions text,
  square_item_id text,
  square_item_name text,
  square_variations jsonb,
  seo_title text,
  seo_description text,
  keywords text[],
  slug text not null unique,
  insurance_coverage boolean not null default false,
  insurance_notes text,
  direct_billing boolean not null default false,
  cancellation_policy text,
  internal_notes text,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null
);
create index services_active_order_idx on public.services (is_active, display_order);
create index services_category_active_order_idx on public.services (category_id, is_active, display_order);

-- ============================================================
-- service_staff (many-to-many join, replaces services.practitioners[])
-- ============================================================
create table public.service_staff (
  service_id uuid not null references public.services(id) on delete cascade,
  staff_id uuid not null references public.staff(id) on delete cascade,
  primary key (service_id, staff_id)
);

-- ============================================================
-- social_media
-- ============================================================
create table public.social_media (
  id uuid primary key default gen_random_uuid(),
  name text,
  platform text check (platform in ('Facebook','Instagram','Twitter','LinkedIn','YouTube','TikTok')),
  url text not null,
  is_enabled boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null
);
create index social_media_enabled_order_idx on public.social_media (is_enabled, display_order);

-- ============================================================
-- seo_settings (singleton row, replaces seoSettings/global doc)
-- ============================================================
create table public.seo_settings (
  id integer primary key default 1 check (id = 1),
  site_name text,
  site_description text,
  site_keywords text[],
  default_og_image_url text,
  facebook_url text,
  twitter_url text,
  instagram_url text,
  linkedin_url text,
  google_verification text,
  bing_verification text,
  yandex_verification text,
  business_hours jsonb,
  google_analytics_id text,
  google_tag_manager_id text,
  facebook_pixel_id text,
  updated_at timestamptz not null default now()
);
insert into public.seo_settings (id) values (1) on conflict (id) do nothing;

-- ============================================================
-- Helper functions
-- ============================================================

-- Is the current authenticated user an admin?
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Auto-create a profile row whenever a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, first_name, last_name)
  values (
    new.id,
    new.raw_user_meta_data->>'first_name',
    new.raw_user_meta_data->>'last_name'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Prevent a non-admin from self-promoting via a client-side profile update.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role <> old.role and not public.is_admin() then
    new.role := old.role;
  end if;
  return new;
end;
$$;

create trigger protect_profile_role_trigger
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- Keep updated_at current on every update, everywhere it exists.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();
create trigger set_staff_updated_at before update on public.staff
  for each row execute function public.set_updated_at();
create trigger set_services_updated_at before update on public.services
  for each row execute function public.set_updated_at();
create trigger set_social_media_updated_at before update on public.social_media
  for each row execute function public.set_updated_at();
create trigger set_seo_settings_updated_at before update on public.seo_settings
  for each row execute function public.set_updated_at();
create trigger set_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.categories enable row level security;
alter table public.staff enable row level security;
alter table public.services enable row level security;
alter table public.service_staff enable row level security;
alter table public.social_media enable row level security;
alter table public.seo_settings enable row level security;
alter table public.profiles enable row level security;

-- categories: public sees active rows; admins see + write everything.
create policy "categories_public_read" on public.categories
  for select using (is_active = true);
create policy "categories_admin_all" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

-- staff
create policy "staff_public_read" on public.staff
  for select using (is_active = true);
create policy "staff_admin_all" on public.staff
  for all using (public.is_admin()) with check (public.is_admin());

-- services
create policy "services_public_read" on public.services
  for select using (is_active = true);
create policy "services_admin_all" on public.services
  for all using (public.is_admin()) with check (public.is_admin());

-- service_staff: no sensitive data, open read; admin-only write.
create policy "service_staff_public_read" on public.service_staff
  for select using (true);
create policy "service_staff_admin_all" on public.service_staff
  for all using (public.is_admin()) with check (public.is_admin());

-- social_media
create policy "social_media_public_read" on public.social_media
  for select using (is_enabled = true);
create policy "social_media_admin_all" on public.social_media
  for all using (public.is_admin()) with check (public.is_admin());

-- seo_settings: public read (meta tags render on every page), admin-only write.
create policy "seo_settings_public_read" on public.seo_settings
  for select using (true);
create policy "seo_settings_admin_all" on public.seo_settings
  for all using (public.is_admin()) with check (public.is_admin());

-- profiles: a user (or an admin) can read/update their own row.
-- No client-side insert policy: rows are created only by the
-- security-definer handle_new_user trigger, which bypasses RLS.
create policy "profiles_owner_or_admin_read" on public.profiles
  for select using (auth.uid() = id or public.is_admin());
create policy "profiles_owner_or_admin_update" on public.profiles
  for update using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());
