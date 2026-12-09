-- =========================================================
-- KUNA Equipo — esquema de base de datos para Supabase
-- Pegar completo en: Supabase > SQL Editor > New query > Run
-- =========================================================

-- 1. Perfiles del personal (uno por usuario de Authentication)
create table if not exists public.perfiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  nombre text not null default 'Sin nombre',
  cargo text default 'Colaborador(a)',
  rol text not null default 'colaborador' check (rol in ('colaborador','gerencia')),
  meta_horas_semana numeric not null default 21,
  honorario_fijo integer not null default 880000,
  variable_max integer not null default 420000,
  franja text default 'L–V 8:00 a.m. – 12:00 m.',
  activo boolean not null default true,
  creado timestamptz not null default now()
);

-- Crea el perfil automáticamente cuando la gerencia crea un usuario
create or replace function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id, email, nombre)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email,'@',1)))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario after insert on auth.users
  for each row execute function public.crear_perfil();

create or replace function public.es_gerencia() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and rol = 'gerencia' and activo);
$$;

-- 2. Entregables asignados por la gerencia
create table if not exists public.entregables (
  id bigint generated always as identity primary key,
  persona_id uuid not null references public.perfiles on delete cascade,
  cliente text not null,
  titulo text not null,
  vence date not null,
  creado timestamptz not null default now()
);

-- 3. Jornadas (marcación de inicio y fin)
create table if not exists public.jornadas (
  id bigint generated always as identity primary key,
  persona_id uuid not null references public.perfiles on delete cascade default auth.uid(),
  inicio timestamptz not null default now(),
  fin timestamptz
);

-- 4. Evidencias de trabajo
create table if not exists public.evidencias (
  id bigint generated always as identity primary key,
  persona_id uuid not null references public.perfiles on delete cascade default auth.uid(),
  entregable_id bigint references public.entregables on delete set null,
  cliente text not null,
  descripcion text not null,
  horas numeric not null check (horas > 0 and horas <= 12),
  enlace text,
  archivo_path text,
  nota text,
  estado text not null default 'pendiente' check (estado in ('pendiente','aprobada','devuelta')),
  comentario text,
  revisado timestamptz,
  creado timestamptz not null default now(),
  constraint con_soporte check (enlace is not null or archivo_path is not null)
);

-- 5. Evaluación manual mensual (respuesta y reuniones)
create table if not exists public.evaluaciones (
  persona_id uuid not null references public.perfiles on delete cascade,
  mes text not null,               -- formato AAAA-MM
  respuesta_pts numeric not null default 20 check (respuesta_pts between 0 and 20),
  reuniones_pts numeric not null default 10 check (reuniones_pts between 0 and 10),
  observaciones text,
  primary key (persona_id, mes)
);

-- 6. Seguridad por filas: cada persona ve lo suyo; la gerencia ve y administra todo
alter table public.perfiles enable row level security;
alter table public.entregables enable row level security;
alter table public.jornadas enable row level security;
alter table public.evidencias enable row level security;
alter table public.evaluaciones enable row level security;

drop policy if exists p_sel on public.perfiles;
create policy p_sel on public.perfiles for select using (id = auth.uid() or public.es_gerencia());
drop policy if exists p_upd on public.perfiles;
create policy p_upd on public.perfiles for update using (public.es_gerencia());

drop policy if exists e_sel on public.entregables;
create policy e_sel on public.entregables for select using (persona_id = auth.uid() or public.es_gerencia());
drop policy if exists e_all on public.entregables;
create policy e_all on public.entregables for all using (public.es_gerencia()) with check (public.es_gerencia());

drop policy if exists j_sel on public.jornadas;
create policy j_sel on public.jornadas for select using (persona_id = auth.uid() or public.es_gerencia());
drop policy if exists j_ins on public.jornadas;
create policy j_ins on public.jornadas for insert with check (persona_id = auth.uid());
drop policy if exists j_upd on public.jornadas;
create policy j_upd on public.jornadas for update using ((persona_id = auth.uid() and fin is null) or public.es_gerencia());

drop policy if exists v_sel on public.evidencias;
create policy v_sel on public.evidencias for select using (persona_id = auth.uid() or public.es_gerencia());
drop policy if exists v_ins on public.evidencias;
create policy v_ins on public.evidencias for insert with check (persona_id = auth.uid() and estado = 'pendiente');
drop policy if exists v_upd on public.evidencias;
create policy v_upd on public.evidencias for update using (public.es_gerencia());

drop policy if exists ev_sel on public.evaluaciones;
create policy ev_sel on public.evaluaciones for select using (persona_id = auth.uid() or public.es_gerencia());
drop policy if exists ev_all on public.evaluaciones;
create policy ev_all on public.evaluaciones for all using (public.es_gerencia()) with check (public.es_gerencia());

-- 7. Archivos de evidencias (privados)
insert into storage.buckets (id, name, public) values ('evidencias','evidencias', false)
  on conflict (id) do nothing;
drop policy if exists s_ins on storage.objects;
create policy s_ins on storage.objects for insert
  with check (bucket_id = 'evidencias' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists s_sel on storage.objects;
create policy s_sel on storage.objects for select
  using (bucket_id = 'evidencias' and ((storage.foldername(name))[1] = auth.uid()::text or public.es_gerencia()));

-- 8. Después de crear tu propio usuario en Authentication, conviértelo en gerencia:
-- update public.perfiles set rol = 'gerencia', nombre = 'Alejandro Melo', cargo = 'Fundador y director general'
--   where email = 'TU_CORREO@AQUI.COM';
