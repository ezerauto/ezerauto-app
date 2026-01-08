create extension if not exists "pgcrypto";

create type if not exists export_request_type as enum ('SOURCE_VEHICLE', 'SHIP_OWN_VEHICLE');
create type if not exists export_request_status as enum ('NEW', 'CONTACTED', 'QUOTE_SENT', 'IN_PROGRESS', 'CLOSED');

create table if not exists public.export_requests (
  id uuid primary key default gen_random_uuid(),
  request_type export_request_type not null,
  status export_request_status not null default 'NEW',
  name text not null,
  whatsapp text not null,
  email text,
  honduras_city text not null,
  destination_preference text not null,
  contact_method text not null,
  notes text,
  consent boolean not null default true,
  vehicle_type text,
  preferred_makes text[],
  preferred_models text[],
  make_models jsonb,
  year_min int,
  year_max int,
  budget_min int,
  budget_max int,
  must_haves text[],
  transmission text,
  color text,
  nice_to_have text,
  examples_links text[],
  timeline text,
  vin text,
  vehicle_year int,
  vehicle_make text,
  vehicle_model text,
  current_location text,
  location_type text,
  title_status text,
  drivable boolean,
  pickup_needed boolean,
  photos_urls text[] default '{}',
  document_urls text[] default '{}',
  internal_notes text,
  assigned_to uuid,
  upload_token text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists export_requests_request_type_idx on public.export_requests (request_type);
create index if not exists export_requests_status_idx on public.export_requests (status);
create index if not exists export_requests_assigned_to_idx on public.export_requests (assigned_to);

create or replace function public.set_export_requests_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger export_requests_updated_at
before update on public.export_requests
for each row execute procedure public.set_export_requests_updated_at();
