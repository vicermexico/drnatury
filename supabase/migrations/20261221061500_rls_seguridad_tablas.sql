-- Activa Row Level Security (RLS) en 51 tablas publicas que no la tenian
-- activada. Sin RLS, cualquiera con la "anon key" (publica, la misma que
-- usa el navegador) puede leer o escribir esas tablas directo contra la
-- API de Supabase (REST), sin pasar por la app ni por ningun login --
-- entre ellas tablas con datos de pacientes (patient_contacts, recetas),
-- financieras (comisiones_generadas, cortes) y de inventario.
--
-- La gran mayoria de estas tablas SOLO se usan desde el servidor con el
-- "service role key" (createAdminClient en src/lib/supabase/admin.ts),
-- que siempre brinca RLS -- para esas, activar RLS sin ninguna politica
-- las cierra por completo a cualquier acceso directo por fuera de la app,
-- sin romper nada (mismo patron que ya se usaba en compras_mandado).
--
-- Un grupo mas chico de tablas SI se leen directo desde paginas que usan
-- la sesion del usuario (src/lib/supabase/server.ts / client.ts, no el
-- admin), asi que a esas se les agregan politicas que reflejan
-- exactamente lo que la app ya hace en codigo (filtra por patient_id,
-- por rol, etc.) -- mismo patron ya usado en appointments/profiles.
--
-- De paso esto corrige un bug real: compras_mandado ya tenia RLS activado
-- pero SIN ninguna politica, asi que la consulta de "paciente/receta/[id]/
-- mandado/page.tsx" que checa que productos ya estan cubiertos (para no
-- volver a pedirlos) siempre regresaba vacio en silencio -- el producto
-- marcado "ya lo compre" nunca dejaba de aparecer en el mandado. Se agrega
-- la politica de SELECT que le hacia falta.

-- 1) Tablas que SOLO se tocan desde el servidor con service role (admin) --
--    se activa RLS sin politicas, no requiere cambios de codigo.
alter table public.products enable row level security;
alter table public.inventory_items enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.blocked_slots enable row level security;
alter table public.landing_config enable row level security;
alter table public.landing_services enable row level security;
alter table public.pedidos_biored enable row level security;
alter table public.agua_energetica_config enable row level security;
alter table public.agua_energetica_activaciones enable row level security;
alter table public.agua_energetica_solicitudes enable row level security;
alter table public.comisiones_config_sucursal enable row level security;
alter table public.comisiones_config_asistente enable row level security;
alter table public.comisiones_config_producto_sucursal enable row level security;
alter table public.comisiones_config_producto_asistente enable row level security;
alter table public.comisiones_generadas enable row level security;
alter table public.cortes enable row level security;
alter table public.corte_comisiones enable row level security;
alter table public.ph_revision_config enable row level security;
alter table public.iris_reference_images enable row level security;
alter table public.iris_patient_photos enable row level security;
alter table public.iris_findings enable row level security;
alter table public.iris_manual_entries enable row level security;
alter table public.google_calendar_connection enable row level security;
alter table public.patient_contact_counter enable row level security;
alter table public.patient_contacts enable row level security;
alter table public.whatsapp_bot_correcciones enable row level security;
alter table public.whatsapp_bot_anuncios enable row level security;
alter table public.whatsapp_bot_bienvenida enable row level security;
alter table public.landing_fondos enable row level security;
alter table public.landing_personajes enable row level security;
alter table public.chat_leads enable row level security;
alter table public.chat_messages enable row level security;
alter table public.whatsapp_bot_ubicaciones enable row level security;
alter table public.whatsapp_bots enable row level security;
alter table public.pomada_pedidos enable row level security;
alter table public.rutas_entrega enable row level security;
alter table public.whatsapp_bot_links enable row level security;
alter table public.productos enable row level security;
alter table public.producto_fotos enable row level security;
alter table public.domicilio_config enable row level security;
alter table public.producto_padecimiento enable row level security;
alter table public.producto_nutriente enable row level security;
alter table public.platillos enable row level security;
alter table public.platillo_padecimiento enable row level security;

-- 2) Tablas de catalogo/referencia que SI se leen directo desde la sesion
--    del usuario (paciente o terapeuta), pero son solo lectura y no
--    contienen datos sensibles de ningun paciente en particular --
--    lectura abierta a cualquier usuario que haya iniciado sesion,
--    escritura solo para MASTER (las escrituras reales ya pasan por
--    rutas /api/* con el admin client, esto es solo un respaldo).
alter table public.padecimientos enable row level security;
create policy padecimientos_select on public.padecimientos
  for select using (auth.uid() is not null);
create policy padecimientos_write on public.padecimientos
  for all using (has_role('MASTER'::user_role)) with check (has_role('MASTER'::user_role));

alter table public.nutrientes enable row level security;
create policy nutrientes_select on public.nutrientes
  for select using (auth.uid() is not null);
create policy nutrientes_write on public.nutrientes
  for all using (has_role('MASTER'::user_role)) with check (has_role('MASTER'::user_role));

alter table public.productos_dieta enable row level security;
create policy productos_dieta_select on public.productos_dieta
  for select using (auth.uid() is not null);
create policy productos_dieta_write on public.productos_dieta
  for all using (has_role('MASTER'::user_role)) with check (has_role('MASTER'::user_role));

alter table public.alimentos enable row level security;
create policy alimentos_select on public.alimentos
  for select using (auth.uid() is not null);
create policy alimentos_write on public.alimentos
  for all using (has_role('MASTER'::user_role)) with check (has_role('MASTER'::user_role));

alter table public.productos_compra enable row level security;
create policy productos_compra_select on public.productos_compra
  for select using (auth.uid() is not null);
create policy productos_compra_write on public.productos_compra
  for all using (has_role('MASTER'::user_role)) with check (has_role('MASTER'::user_role));

-- 3) Tablas con datos de un paciente especifico, leidas directo desde la
--    sesion del paciente/terapeuta -- mismo patron que appointments:
--    el paciente ve solo lo suyo, el terapeuta ve lo de sus pacientes,
--    MASTER y ASISTENTE ven todo.
alter table public.recetas enable row level security;
create policy recetas_select on public.recetas
  for select using (
    patient_id = auth.uid()
    or has_role('MASTER'::user_role)
    or has_role('ASISTENTE'::user_role)
    or (has_role('TERAPEUTA'::user_role) and therapist_id = auth.uid())
  );

alter table public.receta_plan_comidas enable row level security;
create policy receta_plan_comidas_select on public.receta_plan_comidas
  for select using (
    exists (
      select 1 from public.recetas r
      where r.id = receta_plan_comidas.receta_id
        and (
          r.patient_id = auth.uid()
          or has_role('MASTER'::user_role)
          or has_role('ASISTENTE'::user_role)
          or (has_role('TERAPEUTA'::user_role) and r.therapist_id = auth.uid())
        )
    )
  );

-- compras_mandado YA tenia RLS activado (desde su creacion) pero sin
-- ninguna politica -- por eso nunca se le habia puesto en la lista de
-- "RLS disabled". Le faltaba esta politica de SELECT; sin ella la
-- consulta en paciente/receta/[id]/mandado/page.tsx que filtra por
-- patient_id = auth.uid() siempre regresaba vacio.
create policy compras_mandado_select on public.compras_mandado
  for select using (
    patient_id = auth.uid()
    or has_role('MASTER'::user_role)
    or has_role('ASISTENTE'::user_role)
    or has_role('TERAPEUTA'::user_role)
  );
