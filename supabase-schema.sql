-- =====================================================================
-- EcoTrack Lima · Esquema de base de datos (Supabase / PostgreSQL)
-- Ejecutar una sola vez en: Supabase → SQL Editor → New query → Run
-- =====================================================================

create table if not exists public.records (
  id            text primary key,                       -- ej. R-LX3K9A-B7Q
  date          date        not null,
  zone          text        not null,                   -- distrito
  sector        text,
  place         text,
  location_type text,
  type          text        not null,                   -- tipo de residuo
  weight        numeric     not null check (weight > 0),-- kg
  destination   text        not null,
  severity      text,
  status        text,
  bags          integer     check (bags is null or bags >= 0),
  frequency     text,
  observation   text,
  lat           double precision check (lat between -90  and 90),
  lng           double precision check (lng between -180 and 180),
  created_at    timestamptz not null default now()
);

create index if not exists records_date_idx on public.records (date desc);
create index if not exists records_zone_idx on public.records (zone);

-- ---------------------------------------------------------------------
-- Row Level Security
-- La app no tiene login, así que el rol "anon" (la clave pública del
-- frontend) necesita poder leer, insertar y borrar.
-- OJO: esto significa que cualquiera que abra la web puede ver y borrar
-- registros. Es aceptable para un prototipo académico. Para producción,
-- activa Supabase Auth y cambia "to anon, authenticated" por
-- "to authenticated" (y filtra por auth.uid() si cada usuario tiene los suyos).
-- ---------------------------------------------------------------------
alter table public.records enable row level security;

drop policy if exists "records_select" on public.records;
drop policy if exists "records_insert" on public.records;
drop policy if exists "records_delete" on public.records;

create policy "records_select" on public.records
  for select to anon, authenticated using (true);

create policy "records_insert" on public.records
  for insert to anon, authenticated with check (true);

create policy "records_delete" on public.records
  for delete to anon, authenticated using (true);
