-- Acompaña · base de datos (Supabase / PostgreSQL 15+)
-- Cada iglesia ve solo lo suyo. Roles: admin (pastor), coordinador, servidor.
create schema if not exists priv;
revoke all on schema priv from public;
grant usage on schema priv to anon, authenticated;

create table public.iglesias(
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  nombre text not null check (length(nombre) between 2 and 80),
  config jsonb not null default '{}' check (length(config::text) < 60000),
  activa boolean not null default true,
  creada timestamptz not null default now());

create table public.miembros(
  id uuid primary key default gen_random_uuid(),
  iglesia_id uuid not null references public.iglesias on delete cascade,
  user_id uuid references auth.users on delete set null,
  nombre text not null check (length(btrim(nombre)) between 2 and 60),
  rol text not null default 'servidor' check (rol in ('admin','coordinador','servidor')),
  activo boolean not null default true,
  creado timestamptz not null default now(),
  unique (iglesia_id, user_id));
create index on public.miembros(user_id);

create table public.grupos(
  id uuid primary key default gen_random_uuid(),
  iglesia_id uuid not null references public.iglesias on delete cascade,
  nombre text not null check (length(nombre) between 1 and 80),
  barrio text not null default '' check (length(barrio) <= 80),
  dia text not null default '' check (length(dia) <= 20),
  hora text not null default '' check (length(hora) <= 20),
  lider text not null default '' check (length(lider) <= 80));
create index on public.grupos(iglesia_id);

create table public.personas(
  id uuid primary key default gen_random_uuid(),
  iglesia_id uuid not null references public.iglesias on delete cascade,
  n text not null check (length(btrim(n)) between 2 and 80),
  tel text not null default '' check (length(tel) <= 30),
  acu text not null default '' check (length(acu) <= 80),
  barrio text not null default '' check (length(barrio) <= 80),
  edad text not null default '' check (length(edad) <= 30),
  via text not null default '' check (length(via) <= 60),
  f date not null default current_date,
  et text not null default 'primera' check (length(et) <= 40),
  resp uuid references public.miembros on delete set null,
  grupo uuid references public.grupos on delete set null,
  ps jsonb not null default '{}' check (length(ps::text) < 4000),
  tr jsonb not null default '{}' check (length(tr::text) < 4000),
  asis jsonb not null default '[]' check (length(asis::text) < 20000),
  log jsonb not null default '[]' check (length(log::text) < 100000),
  esp text not null default '' check (length(esp) <= 10),
  no text not null default '' check (length(no) <= 60),
  origen text not null default 'equipo' check (origen in ('equipo','qr')),
  autorizo_el timestamptz not null default now(),
  autorizo_texto text not null check (length(autorizo_texto) between 20 and 1200),
  version int not null default 1,
  tel10 text generated always as (right(regexp_replace(tel,'\D','','g'),10)) stored,
  check (edad <> 'Menor de 18' or length(btrim(acu)) >= 2));
create index on public.personas(iglesia_id);
create index on public.personas(resp);
create index on public.personas(grupo);
-- Un número, una persona. Los menores comparten el del acudiente.
create unique index personas_tel on public.personas(iglesia_id, tel10) where tel10 <> '' and acu = '';

create table public.privados(
  persona_id uuid primary key references public.personas on delete cascade,
  ora text not null default '' check (length(ora) <= 1000),
  nota text not null default '' check (length(nota) <= 5000));

create table priv.invitaciones(
  huella bytea primary key,
  miembro_id uuid not null references public.miembros on delete cascade,
  tipo text not null check (tipo in ('invitar','clave')),
  vence timestamptz not null default now() + interval '7 days',
  usada timestamptz);
create index on priv.invitaciones(miembro_id);
create table priv.registros(iglesia_id uuid not null references public.iglesias on delete cascade, ip bytea, en timestamptz not null default now());
create index on priv.registros(iglesia_id, en);

-- Ayudas de permisos (corren como dueño para no entrar en ciclo con RLS)
create function priv.rol(p_iglesia uuid) returns text language sql stable security definer set search_path = '' as $$
  select m.rol from public.miembros m join public.iglesias i on i.id = m.iglesia_id and i.activa
  where m.iglesia_id = p_iglesia and m.user_id = auth.uid() and m.activo $$;
create function priv.yo(p_iglesia uuid) returns uuid language sql stable security definer set search_path = '' as $$
  select m.id from public.miembros m where m.iglesia_id = p_iglesia and m.user_id = auth.uid() and m.activo $$;
create function priv.ve_persona(p_iglesia uuid, p_resp uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(priv.rol(p_iglesia) in ('admin','coordinador') or (priv.rol(p_iglesia) is not null and p_resp = priv.yo(p_iglesia)), false) $$;
create function priv.ve_privado(p_persona uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select priv.rol(p.iglesia_id) = 'admin'
      or (priv.rol(p.iglesia_id) is not null and p.resp = priv.yo(p.iglesia_id))
      or (priv.rol(p.iglesia_id) = 'coordinador' and i.config->>'oraCoord' = 'true')
    from public.personas p join public.iglesias i on i.id = p.iglesia_id where p.id = p_persona), false) $$;

create function priv.sube_version() returns trigger language plpgsql set search_path = '' as $$
begin new.version := old.version + 1; return new; end $$;
create trigger personas_version before update on public.personas for each row execute function priv.sube_version();

-- Quien acompaña y el grupo deben ser de la misma iglesia
create function priv.misma_iglesia() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.resp is not null and not exists(select 1 from public.miembros where id = new.resp and iglesia_id = new.iglesia_id) then raise exception 'El servidor no es de esta iglesia'; end if;
  if new.grupo is not null and not exists(select 1 from public.grupos where id = new.grupo and iglesia_id = new.iglesia_id) then raise exception 'El grupo no es de esta iglesia'; end if;
  return new;
end $$;
create trigger personas_iglesia before insert or update of resp, grupo on public.personas for each row execute function priv.misma_iglesia();

-- Siempre debe quedar un administrador activo
create function priv.queda_admin() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.iglesias where id = old.iglesia_id for update;
  if old.rol = 'admin' and old.activo and old.user_id is not null and (new.rol <> 'admin' or not new.activo)
     and not exists(select 1 from public.miembros where iglesia_id = old.iglesia_id and id <> old.id and rol = 'admin' and activo and user_id is not null)
  then raise exception 'Debe quedar al menos un administrador'; end if;
  return new;
end $$;
create trigger miembros_admin before update on public.miembros for each row execute function priv.queda_admin();

alter table public.iglesias enable row level security;
alter table public.miembros enable row level security;
alter table public.grupos enable row level security;
alter table public.personas enable row level security;
alter table public.privados enable row level security;
alter table priv.invitaciones enable row level security;
alter table priv.registros enable row level security;

create policy ver on public.iglesias for select to authenticated using (priv.rol(id) is not null);
create policy editar on public.iglesias for update to authenticated using (priv.rol(id) = 'admin') with check (priv.rol(id) = 'admin');
create policy ver on public.miembros for select to authenticated using (priv.rol(iglesia_id) is not null);
create policy editar on public.miembros for update to authenticated using (priv.rol(iglesia_id) = 'admin') with check (priv.rol(iglesia_id) = 'admin');
create policy ver on public.grupos for select to authenticated using (priv.rol(iglesia_id) is not null);
create policy crear on public.grupos for insert to authenticated with check (priv.rol(iglesia_id) in ('admin','coordinador'));
create policy editar on public.grupos for update to authenticated using (priv.rol(iglesia_id) in ('admin','coordinador')) with check (priv.rol(iglesia_id) in ('admin','coordinador'));
create policy borrar on public.grupos for delete to authenticated using (priv.rol(iglesia_id) in ('admin','coordinador'));
create policy ver on public.personas for select to authenticated using (priv.ve_persona(iglesia_id, resp));
create policy editar on public.personas for update to authenticated using (priv.ve_persona(iglesia_id, resp)) with check (priv.ve_persona(iglesia_id, resp));
create policy borrar on public.personas for delete to authenticated using (priv.rol(iglesia_id) in ('admin','coordinador'));
create policy ver on public.privados for select to authenticated using (priv.ve_privado(persona_id));
create policy editar on public.privados for update to authenticated using (priv.ve_privado(persona_id)) with check (priv.ve_privado(persona_id));

revoke all on public.iglesias, public.miembros, public.grupos, public.personas, public.privados from anon, authenticated;
grant select on public.iglesias, public.miembros, public.grupos, public.personas, public.privados to authenticated;
grant update (nombre, config) on public.iglesias to authenticated;
grant update (nombre, rol, activo) on public.miembros to authenticated;
grant insert, delete on public.grupos to authenticated;
grant update (nombre, barrio, dia, hora, lider) on public.grupos to authenticated;
grant update (n, tel, acu, barrio, edad, via, f, et, resp, grupo, ps, tr, asis, log, esp, no) on public.personas to authenticated;
grant delete on public.personas to authenticated;
grant update (ora, nota) on public.privados to authenticated;

-- Servidor activo con menos personas a cargo
create function priv.menos_carga(p_iglesia uuid) returns uuid language sql stable security definer set search_path = '' as $$
  select m.id from public.miembros m left join public.personas p on p.resp = m.id and p.no = ''
  where m.iglesia_id = p_iglesia and m.activo and m.user_id is not null and m.rol in ('servidor','coordinador')
  group by m.id, m.creado order by count(p.id), m.creado limit 1 $$;

create function priv.guarda(p_iglesia uuid, d jsonb, p_origen text, p_resp uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid; v_f date := coalesce(nullif(d->>'f','')::date, (now() at time zone 'America/Bogota')::date); v_menor boolean := d->>'edad' = 'Menor de 18';
begin
  if (d->>'ok') is distinct from 'true' or length(coalesce(d->>'texto','')) < 20 then raise exception 'Falta la autorización de datos'; end if;
  if length(regexp_replace(coalesce(d->>'tel',''),'\D','','g')) not between 10 and 15 then raise exception 'Revisa el número de WhatsApp'; end if;
  if v_menor and length(btrim(coalesce(d->>'acu',''))) < 2 then raise exception 'Falta el nombre del acudiente'; end if;
  if v_f > (now() at time zone 'America/Bogota')::date or v_f < current_date - 3650 then raise exception 'Revisa la fecha'; end if;
  insert into public.personas(iglesia_id,n,tel,acu,barrio,edad,via,f,resp,asis,log,origen,autorizo_texto)
  values (p_iglesia, btrim(d->>'n'), btrim(d->>'tel'), case when v_menor then btrim(d->>'acu') else '' end, coalesce(btrim(d->>'barrio'),''), coalesce(d->>'edad',''), coalesce(d->>'via',''), v_f, p_resp,
    jsonb_build_array(v_f::text), jsonb_build_array(jsonb_build_object('t', (now() at time zone 'America/Bogota')::date::text, 'x', case p_origen when 'qr' then 'Se registró con el código QR' else 'Registro de primera visita' end || case when v_menor then '. El acudiente autorizó' else '. Autorizó' end || ' el uso de los datos.')), p_origen, d->>'texto') returning id into v;
  insert into public.privados(persona_id, ora) values (v, coalesce(btrim(d->>'ora'),''));
  return v;
end $$;

create function public.registrar(p_iglesia uuid, d jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
begin
  if priv.rol(p_iglesia) is null then raise exception 'Sin permiso' using errcode = '42501'; end if;
  return priv.guarda(p_iglesia, d, 'equipo', coalesce(nullif(d->>'resp','')::uuid, priv.menos_carga(p_iglesia)));
exception when unique_violation then raise exception 'Ese número ya está registrado';
end $$;

create function public.iglesia_publica(p_slug text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('nombre', nombre, 'saludo', coalesce(config->>'saludoQr','')) from public.iglesias where slug = p_slug and activa and coalesce(config->>'qr','true') = 'true' $$;

-- Registro público por QR. Responde igual si el número ya existía, para no revelar quién asiste.
create function public.registro_publico(p_slug text, d jsonb) returns text language plpgsql security definer set search_path = '' as $$
declare v_i uuid; v_ip bytea; begin
  select id into v_i from public.iglesias where slug = p_slug and activa and coalesce(config->>'qr','true') = 'true';
  if v_i is null then raise exception 'Este registro no está disponible'; end if;
  if coalesce(d->>'web','') <> '' then return 'ok'; end if;
  v_ip := sha256(convert_to(v_i::text || coalesce(split_part(coalesce(nullif(current_setting('request.headers', true),''),'{}')::jsonb->>'x-forwarded-for', ',', 1),''),'UTF8'));
  perform pg_advisory_xact_lock(hashtext(v_i::text));
  delete from priv.registros where en < now() - interval '1 day';
  if (select count(*) from priv.registros where iglesia_id = v_i and en > now() - interval '1 hour') >= 200
     or (select count(*) from priv.registros where iglesia_id = v_i and ip = v_ip and en > now() - interval '1 hour') >= 80
  then raise exception 'Hay muchos registros en este momento. Pide ayuda en la entrada.'; end if;
  insert into priv.registros(iglesia_id, ip) values (v_i, v_ip);
  begin perform priv.guarda(v_i, d - 'f' - 'resp', 'qr', case when (select coalesce(config->>'repartir','true') from public.iglesias where id = v_i) = 'true' then priv.menos_carga(v_i) end);
  exception when unique_violation then null; end;
  return 'ok';
end $$;

-- Equipo: el administrador crea un enlace de un solo uso
create function public.invitar(p_iglesia uuid, p_nombre text, p_rol text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v uuid; c text := replace(gen_random_uuid()::text || gen_random_uuid()::text,'-',''); begin
  if priv.rol(p_iglesia) is distinct from 'admin' then raise exception 'Solo un administrador puede invitar' using errcode = '42501'; end if;
  insert into public.miembros(iglesia_id, nombre, rol) values (p_iglesia, btrim(p_nombre), p_rol) returning id into v;
  insert into priv.invitaciones(huella, miembro_id, tipo) values (sha256(convert_to(c,'UTF8')), v, 'invitar');
  return jsonb_build_object('id', v, 'codigo', c);
end $$;
create function public.nuevo_enlace(p_miembro uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.miembros; c text := replace(gen_random_uuid()::text || gen_random_uuid()::text,'-',''); begin
  select * into m from public.miembros where id = p_miembro;
  if m.id is null or priv.rol(m.iglesia_id) is distinct from 'admin' then raise exception 'Solo un administrador puede hacerlo' using errcode = '42501'; end if;
  if not m.activo then raise exception 'Reactiva primero a esta persona'; end if;
  if m.user_id is not null and exists(select 1 from public.miembros where user_id = m.user_id and iglesia_id <> m.iglesia_id) then raise exception 'Esta cuenta también pertenece a otra iglesia. Pide ayuda a soporte.'; end if;
  delete from priv.invitaciones where miembro_id = m.id;
  insert into priv.invitaciones(huella, miembro_id, tipo) values (sha256(convert_to(c,'UTF8')), m.id, case when m.user_id is null then 'invitar' else 'clave' end);
  return jsonb_build_object('id', m.id, 'codigo', c, 'tipo', case when m.user_id is null then 'invitar' else 'clave' end);
end $$;

-- Solo las usa la función de borde "equipo" (service_role)
create function public.srv_mirar(p_codigo text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('tipo', v.tipo, 'nombre', m.nombre, 'iglesia', i.nombre, 'user_id', m.user_id) from priv.invitaciones v join public.miembros m on m.id = v.miembro_id join public.iglesias i on i.id = m.iglesia_id
  where v.huella = sha256(convert_to(p_codigo,'UTF8')) and v.usada is null and v.vence > now() and m.activo and i.activa $$;
create function public.srv_usar(p_codigo text, p_user uuid) returns boolean language plpgsql security definer set search_path = '' as $$
declare v_m uuid; v_t text; begin
  update priv.invitaciones set usada = now() where huella = sha256(convert_to(p_codigo,'UTF8')) and usada is null and vence > now() returning miembro_id, tipo into v_m, v_t;
  if v_m is null then return false; end if;
  if v_t = 'invitar' then update public.miembros set user_id = p_user where id = v_m and user_id is null and activo; return found; end if;
  return exists(select 1 from public.miembros where id = v_m and user_id = p_user and activo);
end $$;

-- Alta de una iglesia nueva: se ejecuta desde el panel de Supabase. Devuelve el código del primer administrador.
create function priv.crear_iglesia(p_slug text, p_nombre text, p_admin text, p_config jsonb default '{}') returns text language plpgsql set search_path = '' as $$
declare v_i uuid; v_m uuid; c text := replace(gen_random_uuid()::text || gen_random_uuid()::text,'-',''); begin
  insert into public.iglesias(slug, nombre, config) values (p_slug, p_nombre, p_config) returning id into v_i;
  insert into public.miembros(iglesia_id, nombre, rol) values (v_i, p_admin, 'admin') returning id into v_m;
  insert into priv.invitaciones(huella, miembro_id, tipo) values (sha256(convert_to(c,'UTF8')), v_m, 'invitar');
  return c;
end $$;

revoke execute on all functions in schema priv from public, anon, authenticated;
grant execute on function priv.rol(uuid), priv.yo(uuid), priv.ve_persona(uuid,uuid), priv.ve_privado(uuid) to authenticated;
revoke execute on function public.registrar(uuid,jsonb), public.iglesia_publica(text), public.registro_publico(text,jsonb), public.invitar(uuid,text,text), public.nuevo_enlace(uuid), public.srv_mirar(text), public.srv_usar(text,uuid) from public, anon, authenticated;
grant execute on function public.registrar(uuid,jsonb), public.invitar(uuid,text,text), public.nuevo_enlace(uuid) to authenticated;
grant execute on function public.iglesia_publica(text), public.registro_publico(text,jsonb) to anon, authenticated;
grant execute on function public.srv_mirar(text), public.srv_usar(text,uuid) to service_role;
