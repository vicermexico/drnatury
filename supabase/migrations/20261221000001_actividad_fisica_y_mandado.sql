-- Agrega nivel de actividad fisica (para el factor de la formula de
-- Mifflin-St Jeor) y guarda las calorias objetivo calculadas en la propia
-- receta, para que la pantalla del paciente pueda mostrarlas sin tener que
-- recalcularlas.
alter table recetas
  add column if not exists nivel_actividad text not null default 'sedentario'
    check (nivel_actividad in ('sedentario', 'ligero', 'moderado', 'activo', 'muy_activo')),
  add column if not exists calorias_objetivo_dia numeric;

-- Catalogo de "Mi mandado": que marca especifica comprar, en que tienda y a
-- que costo aproximado, para cada ingrediente generico que aparece en las
-- recetas. Los costos son estimados (pueden variar por tienda/region/fecha),
-- no precios verificados en vivo -- el equipo de la clinica puede ajustarlos.
create table if not exists productos_compra (
  id uuid primary key default gen_random_uuid(),
  palabra_clave text not null unique,
  nombre_generico text not null,
  marca_sugerida text not null,
  tienda_sugerida text not null,
  presentacion text,
  costo_estimado_mxn numeric not null,
  categoria text not null,
  imagen_url text,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);
