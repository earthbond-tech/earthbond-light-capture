
-- ========== ROLES ==========
create type public.app_role as enum ('admin', 'electrician');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "Users can read their own roles"
on public.user_roles for select to authenticated
using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

create policy "Admins manage roles"
on public.user_roles for all to authenticated
using (public.has_role(auth.uid(), 'admin'))
with check (public.has_role(auth.uid(), 'admin'));

-- ========== ELECTRICIANS ==========
create table public.electricians (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade unique,
  full_name text not null,
  phone text,
  email text not null,
  company text,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);
create index on public.electricians(email);
alter table public.electricians enable row level security;

create policy "Electrician reads own profile" on public.electricians
for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

create policy "Electrician upserts own profile" on public.electricians
for insert to authenticated with check (user_id = auth.uid());

create policy "Electrician updates own profile" on public.electricians
for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Admin manages electricians" on public.electricians
for all to authenticated
using (public.has_role(auth.uid(), 'admin'))
with check (public.has_role(auth.uid(), 'admin'));

-- ========== AUDIT STATUS ==========
create type public.audit_status as enum (
  'draft','submitted','in_review','needs_clarification',
  'approved','uploaded_to_zoho','rejected'
);

-- ========== AUDITS ==========
create table public.audits (
  id uuid primary key default gen_random_uuid(),
  audit_reference text unique,
  electrician_id uuid references public.electricians(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,

  -- Client + site contact
  client_name text,
  business_type text,
  site_contact_name text,
  site_contact_phone text,
  site_contact_role text,
  site_address text,
  area_city text,
  state text,
  landmark text,
  client_notes text,

  -- GPS
  gps_latitude double precision,
  gps_longitude double precision,
  gps_captured boolean not null default false,
  gps_captured_at timestamptz,
  gps_missing_reason text,

  -- Status workflow
  audit_status public.audit_status not null default 'draft',
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id),
  zoho_deal_id text,
  zoho_upload_status text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.audits(user_id);
create index on public.audits(audit_status);
create index on public.audits(electrician_id);

alter table public.audits enable row level security;

create policy "Owner reads own audits" on public.audits
for select to authenticated
using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

create policy "Owner inserts own audits" on public.audits
for insert to authenticated with check (user_id = auth.uid());

create policy "Owner updates own draft audits" on public.audits
for update to authenticated
using (user_id = auth.uid() and audit_status in ('draft','needs_clarification'))
with check (user_id = auth.uid());

create policy "Admin manages audits" on public.audits
for all to authenticated
using (public.has_role(auth.uid(), 'admin'))
with check (public.has_role(auth.uid(), 'admin'));

-- updated_at trigger
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create trigger audits_touch before update on public.audits
for each row execute function public.touch_updated_at();

-- audit reference auto-generation on submit
create or replace function public.generate_audit_reference()
returns trigger language plpgsql as $$
begin
  if new.audit_reference is null and new.audit_status = 'submitted' then
    new.audit_reference := 'EB-' || to_char(now(),'YYMMDD') || '-' || upper(substr(replace(new.id::text,'-',''),1,6));
    if new.submitted_at is null then new.submitted_at := now(); end if;
  end if;
  return new;
end; $$;

create trigger audits_ref before update on public.audits
for each row execute function public.generate_audit_reference();

-- ========== GENERATOR INFO ==========
create table public.generator_info (
  id uuid primary key default gen_random_uuid(),
  audit_id uuid references public.audits(id) on delete cascade unique not null,
  has_generator text,                       -- 'yes'|'no'|'not_sure'
  generator_type text,
  generator_size numeric,
  generator_size_unit text,                 -- 'kVA'|'kW'|'not_sure'
  estimated_generator_kw numeric,
  monthly_generator_spend_ngn numeric,
  generator_spend_unknown boolean default false,
  generator_runtime_hours_per_day numeric,
  fuel_usage_quantity numeric,
  fuel_usage_period text,
  current_fuel_price numeric,
  fuel_price_unknown boolean default false,
  generator_condition text,
  generator_location text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.generator_info enable row level security;
create trigger gen_touch before update on public.generator_info for each row execute function public.touch_updated_at();

-- ========== GRID INFO ==========
create table public.grid_info (
  id uuid primary key default gen_random_uuid(),
  audit_id uuid references public.audits(id) on delete cascade unique not null,
  has_grid text,
  grid_hours_per_day numeric,
  grid_hours_unknown boolean default false,
  grid_reliability text,
  meter_type text,
  monthly_grid_spend_ngn numeric,
  grid_spend_unknown boolean default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.grid_info enable row level security;
create trigger grid_touch before update on public.grid_info for each row execute function public.touch_updated_at();

-- ========== ROOF / SITE INFO ==========
create table public.roof_site_info (
  id uuid primary key default gen_random_uuid(),
  audit_id uuid references public.audits(id) on delete cascade unique not null,
  proposed_installation_area text,
  roof_material text,
  roof_condition text,
  roof_access_possible text,
  roof_access_notes text,
  roof_slope_degrees numeric,
  roof_direction text,
  shading_concerns text[],
  usable_roof_area_sqm numeric,
  proposed_inverter_battery_location text,
  distance_panels_to_inverter_m numeric,
  distance_inverter_to_db_m numeric,
  roof_follow_up_required boolean default false,
  unsafe_roof_flag boolean default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.roof_site_info enable row level security;
create trigger roof_touch before update on public.roof_site_info for each row execute function public.touch_updated_at();

-- ========== LOAD ITEMS (APPLIANCES) ==========
create table public.load_items (
  id uuid primary key default gen_random_uuid(),
  audit_id uuid references public.audits(id) on delete cascade not null,
  appliance_name text not null,
  appliance_type text,
  quantity integer not null default 1,
  unit_load numeric,
  load_unit text,                           -- 'W'|'kW'|'HP'|'Amps'
  phase text,                               -- 'single'|'three'|'not_sure'
  voltage numeric,
  hours_used_per_day numeric,
  days_used_per_week numeric,
  daytime_nighttime_usage text,
  proposed_for_solar text,
  outage_priority text,
  notes text,
  calculated_unit_kw numeric,
  calculated_total_connected_kw numeric,
  calculated_daily_kwh numeric,
  needs_review boolean default false,
  review_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.load_items(audit_id);
alter table public.load_items enable row level security;
create trigger load_touch before update on public.load_items for each row execute function public.touch_updated_at();

-- ========== AUDIT MEDIA ==========
create table public.audit_media (
  id uuid primary key default gen_random_uuid(),
  audit_id uuid references public.audits(id) on delete cascade not null,
  load_item_id uuid references public.load_items(id) on delete set null,
  media_type text not null,                 -- 'photo'|'video'
  media_category text not null,
  file_path text not null,                  -- storage path
  caption text,
  uploaded_by uuid references auth.users(id),
  uploaded_at timestamptz not null default now(),
  timestamp_taken timestamptz,
  gps_latitude double precision,
  gps_longitude double precision,
  watermark_applied boolean default false,
  watermark_metadata jsonb,
  included_in_zoho_upload boolean default false,
  metadata_json jsonb
);
create index on public.audit_media(audit_id);
alter table public.audit_media enable row level security;

-- ========== AUDIT WARNINGS ==========
create table public.audit_warnings (
  id uuid primary key default gen_random_uuid(),
  audit_id uuid references public.audits(id) on delete cascade not null,
  warning_type text not null,
  warning_message text not null,
  severity text not null default 'info',    -- 'info'|'warn'|'high'
  resolved boolean default false,
  created_at timestamptz not null default now()
);
create index on public.audit_warnings(audit_id);
alter table public.audit_warnings enable row level security;

-- ========== SOLAR OPS REVIEWS ==========
create table public.solar_ops_reviews (
  id uuid primary key default gen_random_uuid(),
  audit_id uuid references public.audits(id) on delete cascade not null,
  reviewer_id uuid references auth.users(id),
  reviewer_name text,
  review_status text not null,
  review_notes text,
  clarification_requested boolean default false,
  clarification_message text,
  reviewed_at timestamptz not null default now()
);
create index on public.solar_ops_reviews(audit_id);
alter table public.solar_ops_reviews enable row level security;

-- ========== POLICIES FOR CHILD TABLES (owner via parent audit) ==========
-- helper: owner check
create or replace function public.owns_audit(_audit_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.audits a where a.id = _audit_id and a.user_id = auth.uid())
$$;

create or replace function public.audit_is_editable(_audit_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.audits a
    where a.id = _audit_id and a.user_id = auth.uid()
      and a.audit_status in ('draft','needs_clarification')
  )
$$;

-- generic policy generator via plpgsql blocks
do $$
declare t text;
begin
  foreach t in array array['generator_info','grid_info','roof_site_info','load_items','audit_media','audit_warnings','solar_ops_reviews']
  loop
    execute format('create policy "owner_select_%1$s" on public.%1$s for select to authenticated using (public.owns_audit(audit_id) or public.has_role(auth.uid(),''admin''))', t);
    execute format('create policy "owner_insert_%1$s" on public.%1$s for insert to authenticated with check (public.audit_is_editable(audit_id))', t);
    execute format('create policy "owner_update_%1$s" on public.%1$s for update to authenticated using (public.audit_is_editable(audit_id)) with check (public.audit_is_editable(audit_id))', t);
    execute format('create policy "owner_delete_%1$s" on public.%1$s for delete to authenticated using (public.audit_is_editable(audit_id))', t);
    execute format('create policy "admin_all_%1$s" on public.%1$s for all to authenticated using (public.has_role(auth.uid(),''admin'')) with check (public.has_role(auth.uid(),''admin''))', t);
  end loop;
end $$;

-- ========== AUTO-CREATE ELECTRICIAN PROFILE ON SIGNUP ==========
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.electricians (user_id, full_name, email, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    new.email,
    new.raw_user_meta_data->>'phone'
  )
  on conflict (user_id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'electrician')
  on conflict do nothing;

  return new;
end; $$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ========== STORAGE BUCKET ==========
insert into storage.buckets (id, name, public)
values ('audit-media','audit-media', false)
on conflict (id) do nothing;

create policy "Audit owner uploads media"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'audit-media'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Audit owner reads own media"
on storage.objects for select to authenticated
using (
  bucket_id = 'audit-media' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.has_role(auth.uid(),'admin')
  )
);

create policy "Audit owner updates own media"
on storage.objects for update to authenticated
using (bucket_id = 'audit-media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Audit owner deletes own media"
on storage.objects for delete to authenticated
using (bucket_id = 'audit-media' and (storage.foldername(name))[1] = auth.uid()::text);
