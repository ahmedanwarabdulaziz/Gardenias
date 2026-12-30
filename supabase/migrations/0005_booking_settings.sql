-- Booking mode switch: 'direct' sends /book to Square's hosted booking page,
-- 'api' shows the website's own booking flow. Run once in the SQL Editor.

create table if not exists public.booking_settings (
  id integer primary key default 1 check (id = 1),
  mode text not null default 'direct' check (mode in ('api','direct')),
  direct_url text not null default 'https://book.squareup.com/appointments/3soi14eb3y6t6f/location/L58QRQRFHFQ4W/services',
  updated_at timestamptz not null default now()
);
insert into public.booking_settings (id) values (1) on conflict (id) do nothing;

create trigger set_booking_settings_updated_at before update on public.booking_settings
  for each row execute function public.set_updated_at();

alter table public.booking_settings enable row level security;

create policy "booking_settings_public_read" on public.booking_settings
  for select using (true);
create policy "booking_settings_admin_all" on public.booking_settings
  for all using (public.is_admin()) with check (public.is_admin());
