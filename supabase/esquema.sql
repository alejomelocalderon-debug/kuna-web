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

-- 2a. Proyectos y seguimientos
create table if not exists public.proyectos (
  id bigint generated always as identity primary key,
  nombre text not null,
  cliente text not null,
  descripcion text,
  linea text not null default 'Producción audiovisual',
  responsable_id uuid references public.perfiles on delete set null,
  estado text not null default 'por_iniciar' check (estado in ('por_iniciar','en_curso','en_revision','entregado','pausado')),
  prioridad text not null default 'media' check (prioridad in ('alta','media','baja')),
  inicio date,
  entrega date,
  progreso integer not null default 0 check (progreso between 0 and 100),
  creado timestamptz not null default now()
);

create table if not exists public.seguimientos (
  id bigint generated always as identity primary key,
  proyecto_id bigint not null references public.proyectos on delete cascade,
  autor_id uuid not null references public.perfiles on delete cascade default auth.uid(),
  tipo text not null default 'nota' check (tipo in ('nota','avance','alerta','cambio')),
  texto text not null,
  creado timestamptz not null default now()
);

-- 2. Entregables asignados por la gerencia
create table if not exists public.entregables (
  id bigint generated always as identity primary key,
  persona_id uuid not null references public.perfiles on delete cascade,
  proyecto_id bigint references public.proyectos on delete cascade,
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

create or replace function public.ve_proyecto(pid bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select public.es_gerencia()
    or exists (select 1 from public.proyectos where id = pid and responsable_id = auth.uid())
    or exists (select 1 from public.entregables where proyecto_id = pid and persona_id = auth.uid());
$$;

-- 6. Seguridad por filas: cada persona ve lo suyo; la gerencia ve y administra todo
alter table public.perfiles enable row level security;
alter table public.entregables enable row level security;
alter table public.jornadas enable row level security;
alter table public.evidencias enable row level security;
alter table public.evaluaciones enable row level security;
alter table public.proyectos enable row level security;
alter table public.seguimientos enable row level security;

drop policy if exists pr_sel on public.proyectos;
create policy pr_sel on public.proyectos for select using (public.ve_proyecto(id));
drop policy if exists pr_all on public.proyectos;
create policy pr_all on public.proyectos for all using (public.es_gerencia()) with check (public.es_gerencia());
drop policy if exists pr_avance on public.proyectos;
create policy pr_avance on public.proyectos for update using (responsable_id = auth.uid());

-- El responsable solo puede cambiar estado y avance; lo demás es de la gerencia
create or replace function public.limitar_cambios_proyecto() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.es_gerencia() then
    new.nombre := old.nombre; new.cliente := old.cliente; new.descripcion := old.descripcion;
    new.linea := old.linea; new.responsable_id := old.responsable_id; new.prioridad := old.prioridad;
    new.inicio := old.inicio; new.entrega := old.entrega;
    if new.estado = 'entregado' then new.estado := 'en_revision'; end if;
  end if;
  return new;
end $$;
drop trigger if exists limitar_proyecto on public.proyectos;
create trigger limitar_proyecto before update on public.proyectos
  for each row execute function public.limitar_cambios_proyecto();

drop policy if exists sg_sel on public.seguimientos;
create policy sg_sel on public.seguimientos for select using (public.ve_proyecto(proyecto_id));
drop policy if exists sg_ins on public.seguimientos;
create policy sg_ins on public.seguimientos for insert with check (autor_id = auth.uid() and public.ve_proyecto(proyecto_id));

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
