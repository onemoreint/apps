-- Amos y mascotas · esquema para Supabase
-- Nadie lee tablas directamente: todo pasa por funciones que validan el enlace del cliente (p_*) o la sesión del equipo (s_*).
create table public.config(id int primary key default 1 check(id=1), abre int not null default 8, cierra int not null default 20, cupos int not null default 2);
insert into public.config default values;
create table public.equipo(correo text primary key check(correo=lower(correo)), rol text not null default 'equipo');
create table public.clientes(id uuid primary key default gen_random_uuid(), nombre text not null check(length(nombre) between 1 and 80), tel text not null unique check(tel ~ '^[0-9]{10}$'), direccion text not null default '' check(length(direccion)<=200), token text not null unique default replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''), autorizo_datos timestamptz not null default now(), creado timestamptz not null default now());
create table public.mascotas(id uuid primary key default gen_random_uuid(), cliente_id uuid not null references public.clientes on delete cascade, nombre text not null check(length(nombre) between 1 and 40), especie text not null, raza text, sexo text, nacimiento date, peso numeric(5,1), alergias text check(length(alergias)<=200));
create table public.servicios(id uuid primary key default gen_random_uuid(), nombre text not null, grupo text not null, precio int not null check(precio>=0), activo boolean not null default true, creado timestamptz not null default clock_timestamp());
create table public.productos(id uuid primary key default gen_random_uuid(), nombre text not null, detalle text, precio int not null check(precio>=0), activo boolean not null default true, creado timestamptz not null default clock_timestamp());
create table public.citas(id uuid primary key default gen_random_uuid(), cliente_id uuid not null references public.clientes on delete cascade, mascota_id uuid not null references public.mascotas on delete cascade, servicio_id uuid not null references public.servicios, fecha date not null, hora text not null check(hora ~ '^[0-2][0-9]:(00|30)$'), domicilio boolean not null default false, direccion text not null default '' check(length(direccion)<=200), nota text not null default '' check(length(nota)<=300), estado text not null default 'solicitada' check(estado in('solicitada','confirmada','en_clinica','terminada','cancelada')), paso int not null default 0 check(paso between 0 and 3), creado timestamptz not null default now());
create table public.registros(id uuid primary key default gen_random_uuid(), mascota_id uuid not null references public.mascotas on delete cascade, tipo text not null check(tipo in('vacuna','desparasitacion','antipulgas','control','medicamento','peluqueria','consulta')), titulo text not null check(length(titulo) between 1 and 80), fecha date not null, proxima date, detalle text check(length(detalle)<=600), hecho boolean not null default false, autor text, creado timestamptz not null default now());
create table public.mensajes(id uuid primary key default gen_random_uuid(), cliente_id uuid not null references public.clientes on delete cascade, de text not null check(de in('cliente','clinica')), texto text not null check(length(texto) between 1 and 1000), leido boolean not null default false, creado timestamptz not null default clock_timestamp());
create table public.pedidos(id uuid primary key default gen_random_uuid(), cliente_id uuid not null references public.clientes on delete cascade, items jsonb not null, total int not null, direccion text not null check(length(direccion) between 1 and 200), estado text not null default 'recibido' check(estado in('recibido','preparando','en_camino','entregado','cancelado')), creado timestamptz not null default now());
create index on public.mascotas(cliente_id); create index on public.citas(cliente_id); create index on public.citas(mascota_id); create index on public.citas(servicio_id); create index on public.citas(fecha,hora); create index on public.registros(mascota_id); create index on public.registros(proxima) where not hecho; create index on public.mensajes(cliente_id,creado); create index on public.pedidos(cliente_id);

do $$ declare x text; begin foreach x in array array['config','equipo','clientes','mascotas','servicios','productos','citas','registros','mensajes','pedidos'] loop
  execute format('alter table public.%I enable row level security',x); execute format('revoke all on public.%I from anon,authenticated',x); end loop; end $$;

create schema if not exists privado; revoke all on schema privado from public;
create function privado.cliente(k text) returns uuid language plpgsql stable security definer set search_path='' as $$ declare r uuid; begin
  select id into r from public.clientes where token=k; if r is null then raise exception 'Este enlace no es válido. Pide uno nuevo a la veterinaria'; end if; return r; end $$;
create function public.es_equipo() returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from auth.users u join public.equipo e on e.correo=lower(u.email) where u.id=auth.uid() and u.email_confirmed_at is not null) $$;
create function privado.equipo() returns void language plpgsql stable security definer set search_path='' as $$ begin
  if not public.es_equipo() then raise exception 'Tu correo no tiene acceso a este panel'; end if; end $$;

-- Tiempo real: solo viaja la señal "cambio"; los datos se piden después por la función segura.
create function privado.avisa() returns trigger language plpgsql security definer set search_path='' as $$ declare f jsonb:=to_jsonb(coalesce(new,old)); k text; begin
  perform realtime.send('{}'::jsonb,'cambio','equipo',true);
  if tg_table_name in('servicios','productos') then for k in select token from public.clientes loop perform realtime.send('{}'::jsonb,'cambio','c:'||k,false); end loop;
  else select c.token into k from public.clientes c where c.id=case tg_table_name when 'clientes' then (f->>'id')::uuid when 'registros' then (select m.cliente_id from public.mascotas m where m.id=(f->>'mascota_id')::uuid) else (f->>'cliente_id')::uuid end;
    if k is not null then perform realtime.send('{}'::jsonb,'cambio','c:'||k,false); end if; end if;
  return null; end $$;
do $$ declare x text; begin foreach x in array array['clientes','mascotas','servicios','productos','citas','registros','mensajes','pedidos'] loop
  execute format('create trigger avisa after insert or update or delete on public.%I for each row execute function privado.avisa()',x); end loop; end $$;
create policy equipo_escucha on realtime.messages for select to authenticated using(public.es_equipo() and realtime.topic()='equipo');

-- ===== Cliente =====
create function public.p_ver(t text) returns jsonb language plpgsql stable security definer set search_path='' as $$ declare c uuid:=privado.cliente(t); begin return jsonb_build_object(
  'cliente',(select jsonb_build_object('id',id,'nombre',nombre,'tel',tel,'direccion',direccion) from public.clientes where id=c),
  'mascotas',(select coalesce(jsonb_agg(m order by m.nombre),'[]') from public.mascotas m where cliente_id=c),
  'citas',(select coalesce(jsonb_agg(x),'[]') from public.citas x where cliente_id=c),
  'registros',(select coalesce(jsonb_agg(to_jsonb(r)-'autor' order by r.creado),'[]') from public.registros r join public.mascotas m on m.id=r.mascota_id where m.cliente_id=c),
  'mensajes',(select coalesce(jsonb_agg(x order by x.creado),'[]') from (select * from public.mensajes where cliente_id=c order by creado desc limit 200) x),
  'pedidos',(select coalesce(jsonb_agg(x order by x.creado),'[]') from public.pedidos x where cliente_id=c),
  'servicios',(select coalesce(jsonb_agg(x order by x.creado),'[]') from public.servicios x where activo),
  'productos',(select coalesce(jsonb_agg(x order by x.creado),'[]') from public.productos x where activo),
  'ocupados',(select coalesce(jsonb_agg(o),'[]') from (select fecha,hora,count(*) n from public.citas where estado in('solicitada','confirmada') and fecha>=(now() at time zone 'America/Bogota')::date group by 1,2) o),
  'config',(select to_jsonb(g) from public.config g)); end $$;
create function public.p_cita(t text,mascota uuid,servicio uuid,fecha date,hora text,domicilio boolean,direccion text,nota text) returns void language plpgsql security definer set search_path='' as $$ declare c uuid:=privado.cliente(t); g public.config; ahora timestamp:=now() at time zone 'America/Bogota'; begin
  select * into g from public.config;
  if not exists(select 1 from public.mascotas m where m.id=p_cita.mascota and m.cliente_id=c) then raise exception 'Elige una de tus mascotas'; end if;
  if not exists(select 1 from public.servicios s where s.id=p_cita.servicio and s.activo) then raise exception 'Ese servicio ya no está disponible'; end if;
  if p_cita.hora !~ '^[0-2][0-9]:(00|30)$' or left(p_cita.hora,2)::int<g.abre or left(p_cita.hora,2)::int>=g.cierra or p_cita.fecha+p_cita.hora::time<=ahora or p_cita.fecha>ahora::date+60 then raise exception 'Esa hora no está disponible. Elige otra'; end if;
  if p_cita.domicilio and coalesce(trim(p_cita.direccion),'')='' then raise exception 'Falta la dirección para ir a tu casa'; end if;
  if (select count(*) from public.citas x where x.cliente_id=c and x.estado in('solicitada','confirmada'))>=10 then raise exception 'Ya tienes varias citas abiertas. Escríbenos por el chat'; end if;
  perform pg_advisory_xact_lock(hashtext(p_cita.fecha::text||p_cita.hora));
  if (select count(*) from public.citas x where x.fecha=p_cita.fecha and x.hora=p_cita.hora and x.estado in('solicitada','confirmada'))>=g.cupos then raise exception 'Esa hora se acaba de ocupar. Elige otra'; end if;
  insert into public.citas(cliente_id,mascota_id,servicio_id,fecha,hora,domicilio,direccion,nota) values(c,p_cita.mascota,p_cita.servicio,p_cita.fecha,p_cita.hora,coalesce(p_cita.domicilio,false),case when p_cita.domicilio then left(p_cita.direccion,200) else '' end,left(coalesce(p_cita.nota,''),300)); end $$;
create function public.p_cancelar(t text,cita uuid) returns void language plpgsql security definer set search_path='' as $$ declare c uuid:=privado.cliente(t); begin
  update public.citas x set estado='cancelada' where x.id=p_cancelar.cita and x.cliente_id=c and x.estado in('solicitada','confirmada'); if not found then raise exception 'Esa cita ya no se puede cancelar'; end if; end $$;
create function public.p_mensaje(t text,texto text) returns void language plpgsql security definer set search_path='' as $$ declare c uuid:=privado.cliente(t); begin
  if coalesce(trim(p_mensaje.texto),'')='' then raise exception 'Escribe un mensaje'; end if;
  if (select count(*) from public.mensajes m where m.cliente_id=c and m.de='cliente' and m.creado>now()-interval '1 minute')>=15 then raise exception 'Espera un momento antes de enviar más mensajes'; end if;
  insert into public.mensajes(cliente_id,de,texto) values(c,'cliente',left(trim(p_mensaje.texto),1000)); end $$;
create function public.p_leido(t text) returns void language plpgsql security definer set search_path='' as $$ declare c uuid:=privado.cliente(t); begin update public.mensajes set leido=true where cliente_id=c and de='clinica' and not leido; end $$;
create function public.p_pedido(t text,items jsonb,direccion text) returns void language plpgsql security definer set search_path='' as $$ declare c uuid:=privado.cliente(t); l jsonb; s int; begin
  if coalesce(trim(p_pedido.direccion),'')='' then raise exception 'Falta la dirección de entrega'; end if;
  if (select count(*) from public.pedidos x where x.cliente_id=c and x.estado in('recibido','preparando'))>=5 then raise exception 'Ya tienes varios pedidos abiertos'; end if;
  select jsonb_agg(jsonb_build_object('nombre',p.nombre,'cant',i.cant,'precio',p.precio)),sum(i.cant*p.precio) into l,s from jsonb_to_recordset(p_pedido.items) i(id uuid,cant int) join public.productos p on p.id=i.id and p.activo where i.cant between 1 and 20;
  if l is null then raise exception 'Agrega al menos un producto'; end if;
  insert into public.pedidos(cliente_id,items,total,direccion) values(c,l,s,left(trim(p_pedido.direccion),200)); end $$;
create function public.p_mascota(t text,datos jsonb) returns void language plpgsql security definer set search_path='' as $$ declare c uuid:=privado.cliente(t); begin
  if (select count(*) from public.mascotas where cliente_id=c)>=20 then raise exception 'Llegaste al máximo de mascotas'; end if;
  insert into public.mascotas(cliente_id,nombre,especie,raza,sexo,nacimiento,alergias) values(c,left(trim(datos->>'nombre'),40),left(datos->>'especie',20),left(datos->>'raza',40),left(datos->>'sexo',10),nullif(datos->>'nacimiento','')::date,left(datos->>'alergias',200)); end $$;
create function public.p_registro(datos jsonb) returns text language plpgsql security definer set search_path='' as $$ declare k text; i uuid; n text:=right(regexp_replace(coalesce(datos->>'tel',''),'\D','','g'),10); begin
  if (datos->>'autoriza')::boolean is not true then raise exception 'Necesitamos tu autorización para guardar tus datos'; end if;
  if n !~ '^3[0-9]{9}$' then raise exception 'Escribe un celular de 10 dígitos'; end if;
  if (select count(*) from public.clientes where creado>now()-interval '1 hour')>=40 then raise exception 'Hay muchos registros en este momento. Inténtalo más tarde'; end if;
  if exists(select 1 from public.clientes where tel=n) then raise exception 'Ese celular ya está registrado. Pide tu enlace por WhatsApp a la veterinaria'; end if;
  insert into public.clientes(nombre,tel) values(left(trim(datos->>'nombre'),80),n) returning id,token into i,k;
  insert into public.mascotas(cliente_id,nombre,especie) values(i,left(trim(datos->>'mascota'),40),left(datos->>'especie',20)); return k; end $$;

-- ===== Equipo =====
create function public.s_ver() returns jsonb language plpgsql stable security definer set search_path='' as $$ begin perform privado.equipo(); return jsonb_build_object(
  'clientes',(select coalesce(jsonb_agg(x order by x.nombre),'[]') from public.clientes x),'mascotas',(select coalesce(jsonb_agg(x order by x.nombre),'[]') from public.mascotas x),
  'citas',(select coalesce(jsonb_agg(x),'[]') from public.citas x where estado in('solicitada','confirmada','en_clinica') or fecha>current_date-30),
  'registros',(select coalesce(jsonb_agg(x order by x.creado),'[]') from public.registros x),'mensajes',(select coalesce(jsonb_agg(x order by x.creado),'[]') from (select * from public.mensajes order by creado desc limit 2000) x),
  'pedidos',(select coalesce(jsonb_agg(x order by x.creado),'[]') from public.pedidos x where estado not in('entregado','cancelado') or creado>now()-interval '30 days'),
  'servicios',(select coalesce(jsonb_agg(x order by x.creado),'[]') from public.servicios x),'productos',(select coalesce(jsonb_agg(x order by x.creado),'[]') from public.productos x),'config',(select to_jsonb(g) from public.config g)); end $$;
create function public.s_cita(cita uuid,estado text,paso int) returns void language plpgsql security definer set search_path='' as $$ begin perform privado.equipo(); update public.citas x set estado=s_cita.estado,paso=coalesce(s_cita.paso,0) where x.id=s_cita.cita; if not found then raise exception 'Esa cita ya no existe'; end if; end $$;
create function public.s_registro(datos jsonb) returns void language plpgsql security definer set search_path='' as $$ declare m uuid:=(datos->>'mascota_id')::uuid; begin perform privado.equipo();
  update public.registros set hecho=true where mascota_id=m and not hecho and (id=nullif(datos->>'cierra','')::uuid or lower(titulo)=lower(trim(datos->>'titulo')));
  insert into public.registros(mascota_id,tipo,titulo,fecha,proxima,detalle,autor) values(m,datos->>'tipo',trim(datos->>'titulo'),(datos->>'fecha')::date,nullif(datos->>'proxima','')::date,datos->>'detalle',(select email from auth.users where id=auth.uid()));
  if nullif(datos->>'peso','') is not null then update public.mascotas set peso=(datos->>'peso')::numeric where id=m; end if;
  if nullif(datos->>'cita','') is not null then update public.citas set estado='terminada' where id=(datos->>'cita')::uuid and mascota_id=m; end if; end $$;
create function public.s_mensaje(cliente uuid,texto text) returns void language plpgsql security definer set search_path='' as $$ begin perform privado.equipo(); insert into public.mensajes(cliente_id,de,texto) values(s_mensaje.cliente,'clinica',trim(s_mensaje.texto)); end $$;
create function public.s_leido(cliente uuid) returns void language plpgsql security definer set search_path='' as $$ begin perform privado.equipo(); update public.mensajes set leido=true where cliente_id=s_leido.cliente and de='cliente' and not leido; end $$;
create function public.s_pedido(pedido uuid,estado text) returns void language plpgsql security definer set search_path='' as $$ begin perform privado.equipo(); update public.pedidos x set estado=s_pedido.estado where x.id=s_pedido.pedido; end $$;
create function public.s_cliente(datos jsonb) returns void language plpgsql security definer set search_path='' as $$ declare i uuid; n text:=right(regexp_replace(datos->>'tel','\D','','g'),10); begin perform privado.equipo();
  if (datos->>'autoriza')::boolean is not true then raise exception 'Falta la autorización del cliente'; end if; if n !~ '^3[0-9]{9}$' then raise exception 'Escribe un celular de 10 dígitos'; end if;
  if exists(select 1 from public.clientes where tel=n) then raise exception 'Ese celular ya está registrado'; end if;
  insert into public.clientes(nombre,tel,direccion) values(trim(datos->>'nombre'),n,coalesce(datos->>'direccion','')) returning id into i; insert into public.mascotas(cliente_id,nombre,especie) values(i,trim(datos->>'mascota'),datos->>'especie'); end $$;
create function public.s_mascota(datos jsonb) returns void language plpgsql security definer set search_path='' as $$ declare i uuid:=nullif(datos->>'id','')::uuid; begin perform privado.equipo();
  if i is null then insert into public.mascotas(cliente_id,nombre,especie) values((datos->>'cliente_id')::uuid,trim(datos->>'nombre'),datos->>'especie') returning id into i; end if;
  update public.mascotas set nombre=trim(datos->>'nombre'),especie=datos->>'especie',raza=datos->>'raza',sexo=datos->>'sexo',nacimiento=nullif(datos->>'nacimiento','')::date,peso=nullif(datos->>'peso','')::numeric,alergias=datos->>'alergias' where id=i; end $$;
create function public.s_catalogo(clase text,datos jsonb) returns void language plpgsql security definer set search_path='' as $$ declare i uuid:=nullif(datos->>'id','')::uuid; a boolean:=(datos->>'activo')::boolean; p int:=(datos->>'precio')::int; begin perform privado.equipo();
  if clase='servicio' then if i is null then insert into public.servicios(nombre,grupo,precio,activo) values(datos->>'nombre',datos->>'grupo',p,a); else update public.servicios set nombre=datos->>'nombre',grupo=datos->>'grupo',precio=p,activo=a where id=i; end if;
  else if i is null then insert into public.productos(nombre,detalle,precio,activo) values(datos->>'nombre',datos->>'detalle',p,a); else update public.productos set nombre=datos->>'nombre',detalle=datos->>'detalle',precio=p,activo=a where id=i; end if; end if; end $$;

do $$ declare f record; begin for f in select p.oid::regprocedure s,p.proname n from pg_proc p join pg_namespace e on e.oid=p.pronamespace where (e.nspname='public' and (p.proname ~ '^[ps]_' or p.proname='es_equipo')) or e.nspname='privado' loop
  execute format('revoke all on function %s from public,anon,authenticated',f.s);
  if f.n ~ '^p_' then execute format('grant execute on function %s to anon,authenticated',f.s); elsif f.n ~ '^s_' or f.n='es_equipo' then execute format('grant execute on function %s to authenticated',f.s); end if; end loop; end $$;
