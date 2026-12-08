-- ============================================================
-- Sistema de reservas: base de datos en Supabase
-- Pegar completo en Supabase > SQL Editor > New query > Run.
-- El sitio NO carga este archivo; es solo para crear la base.
-- ============================================================

create extension if not exists btree_gist;   -- para impedir reservas cruzadas

-- ---------- Personal autorizado ----------
-- Cada empleado se crea en Authentication > Users y luego se agrega aquí:
--   insert into personal (user_id) values ('<uuid del usuario>');
create table if not exists personal (
  user_id uuid primary key references auth.users (id) on delete cascade,
  creado  timestamptz not null default now()
);
alter table personal enable row level security;
create policy "personal ve su fila" on personal for select using (user_id = auth.uid());

create or replace function es_personal() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from personal where user_id = auth.uid());
$$;

-- ---------- Tablas: cada fila es { id, datos jsonb } ----------
-- (así el sitio puede crecer sin migraciones; storage.js lee y escribe "datos")
create table if not exists reservas (
  id      text primary key,
  datos   jsonb not null,
  creado  timestamptz not null default now(),
  -- columnas copiadas de "datos" por el disparador de abajo, para validar cruces
  unidad  text,
  llegada date,
  salida  date,
  estado  text
);
create table if not exists clientes (id text primary key, datos jsonb not null, creado timestamptz not null default now());
create table if not exists bloqueos (id text primary key, datos jsonb not null, creado timestamptz not null default now());
create table if not exists ajustes  (id text primary key, datos jsonb not null, creado timestamptz not null default now());

create or replace function reservas_columnas() returns trigger language plpgsql as $$
begin
  new.unidad  := new.datos->>'unidad';
  new.llegada := (new.datos->>'llegada')::date;
  new.salida  := (new.datos->>'salida')::date;
  new.estado  := new.datos->>'estado';
  if new.salida <= new.llegada then
    raise exception 'La salida debe ser posterior a la llegada';
  end if;
  return new;
end $$;
drop trigger if exists reservas_columnas on reservas;
create trigger reservas_columnas before insert or update on reservas
  for each row execute function reservas_columnas();

-- La garantía de fondo: dos reservas activas no pueden ocupar la misma
-- habitación en noches que se cruzan (error 23P01, que storage.js traduce).
alter table reservas drop constraint if exists reservas_sin_cruces;
alter table reservas add constraint reservas_sin_cruces
  exclude using gist (unidad with =, daterange(llegada, salida, '[)') with &&)
  where (estado not in ('cancelada', 'no_show'));

-- ---------- Lo que ve un visitante del sitio ----------
-- Solo la ocupación: sin nombre, teléfono, correo ni montos.
create or replace view reservas_publicas as
  select id, creado,
         jsonb_build_object('unidad', unidad, 'llegada', llegada, 'salida', salida,
                            'estado', estado, 'tipoId', datos->>'tipoId') as datos
  from reservas
  where estado not in ('cancelada', 'no_show') and salida >= current_date;
grant select on reservas_publicas to anon, authenticated;

-- ---------- Reglas de acceso (RLS) ----------
alter table reservas enable row level security;
alter table clientes enable row level security;
alter table bloqueos enable row level security;
alter table ajustes  enable row level security;

-- Personal: todo.
create policy "personal reservas" on reservas for all using (es_personal()) with check (es_personal());
create policy "personal clientes" on clientes for all using (es_personal()) with check (es_personal());
create policy "personal bloqueos" on bloqueos for all using (es_personal()) with check (es_personal());
create policy "personal ajustes"  on ajustes  for all using (es_personal()) with check (es_personal());

-- Visitantes: leen tarifas y bloqueos (para calcular disponibilidad y precio)...
create policy "publico lee ajustes"  on ajustes  for select using (true);
create policy "publico lee bloqueos" on bloqueos for select using (true);

-- ...y pueden CREAR (no leer ni cambiar) clientes y reservas nuevas, solo en
-- estados pendientes: nadie se confirma a sí mismo una reserva desde el navegador.
create policy "publico crea clientes" on clientes for insert to anon with check (true);
create policy "publico crea reservas" on reservas for insert to anon
  with check (
    datos->>'estado' in ('pendiente_pago', 'pendiente_verificar')
    and coalesce(jsonb_array_length(datos->'pagos'), 0) = 0
    and (datos->>'llegada')::date >= current_date
  );

-- ---------- Comprobantes de transferencia ----------
-- Bucket privado: el huésped sube, solo el personal puede abrirlos.
insert into storage.buckets (id, name, public) values ('comprobantes', 'comprobantes', false)
  on conflict (id) do nothing;
create policy "publico sube comprobantes" on storage.objects for insert to anon
  with check (bucket_id = 'comprobantes');
create policy "personal ve comprobantes" on storage.objects for select
  using (bucket_id = 'comprobantes' and es_personal());

-- ---------- Reservas pendientes que nunca se pagan ----------
-- Libera la habitación si una reserva "pendiente de pago" del sitio web
-- sigue sin pago 2 horas después (activar pg_cron en Database > Extensions).
-- select cron.schedule('liberar-pendientes', '*/15 * * * *', $$
--   update reservas
--      set datos = jsonb_set(datos, '{estado}', '"cancelada"')
--    where estado = 'pendiente_pago'
--      and datos->>'origen' = 'web' and datos->>'metodo' = 'tarjeta'
--      and creado < now() - interval '2 hours';
-- $$);
