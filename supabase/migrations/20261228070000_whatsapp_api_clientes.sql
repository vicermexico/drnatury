-- Fase 1 del "Asistente WhatsApp" por API (pedido de Vic, 2026-12-28):
-- hasta ahora /master/asistente-whatsapp (renombrado en el menu a
-- "Asistente Chat DrNatury") es el chat simulado de la pagina
-- drnatury.com/chat -- un solo negocio (DrNatury), bots fijos en
-- codigo ("consultas"/"pomada", ver src/lib/whatsapp-bot/bots.ts).
--
-- El nuevo "Asistente WhatsApp" (este, con el numero real de WhatsApp
-- Business API -- todavia sin SIM conectado) es OTRO sistema aparte,
-- pensado para dar de alta VARIOS NEGOCIOS/clientes (no solo DrNatury),
-- cada uno con su propio numero de WhatsApp API y sus propios bots por
-- servicio -- por eso necesita su propia tabla de clientes, en vez de
-- reusar whatsapp_bots (que es fijo a DrNatury).
--
-- Credenciales reales de la API (phone_number_id, token, etc.) se
-- agregan en una migracion futura cuando Vic ya tenga el SIM -- por
-- ahora solo el nombre del cliente y sus bots, para armar el menu
-- Clientes -> Bots.

create table if not exists whatsapp_api_clientes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  created_at timestamptz not null default now()
);

create table if not exists whatsapp_api_bots (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references whatsapp_api_clientes(id) on delete cascade,
  nombre text not null,
  created_at timestamptz not null default now()
);

create index if not exists whatsapp_api_bots_cliente_id_idx on whatsapp_api_bots(cliente_id);

-- Ambas tablas solo se tocan desde el servidor con el service role
-- (createAdminClient), nunca directo desde el navegador -- se activa
-- RLS sin politicas para cerrarlas a cualquier acceso por fuera de la
-- app (mismo patron que el resto de las tablas de whatsapp_bots, ver
-- migracion 20261221061500_rls_seguridad_tablas.sql).
alter table whatsapp_api_clientes enable row level security;
alter table whatsapp_api_bots enable row level security;
