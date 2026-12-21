-- Corrige el calculo de "Mi mandado": antes se prorrateaba el precio del
-- paquete completo segun los gramos exactos que se necesitan (ej. "80g de
-- un queso de 200g" se cobraba como 40% del precio), cuando en la tienda
-- siempre se compra el paquete completo. Ahora cada producto empacado
-- puede tener varias presentaciones reales (tamaños/precios de Soriana) y
-- el sistema elige cuantos paquetes completos hay que comprar.
--
-- Los productos frescos/a granel (frutas, verduras, carnes de mostrador)
-- se siguen calculando por peso exacto como antes (es_empacado = false),
-- porque asi es como realmente se compran en el supermercado.

alter table productos_compra
  add column if not exists es_empacado boolean not null default false,
  add column if not exists presentaciones jsonb;

comment on column productos_compra.es_empacado is
  'true = se vende en paquetes de tamaño fijo (hay que comprar el paquete completo). false = se vende suelto/por peso (fruta, verdura, carne de mostrador).';
comment on column productos_compra.presentaciones is
  'Array de {gramos, precio, nombre} con los tamaños de paquete reales disponibles (de soriana.com). Si es null, se usa gramos_por_presentacion/costo_estimado_mxn como unica presentacion.';

-- Tabla para que el paciente o la terapeuta marquen "ya lo compré" en un
-- producto del mandado. Mientras la fecha de hoy sea <= cubre_hasta, ese
-- producto ya no se vuelve a pedir en el mandado de esa misma dieta.
create table if not exists compras_mandado (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references profiles(id),
  receta_id uuid references recetas(id),
  palabra_clave text not null,
  gramos_cubiertos numeric not null,
  costo numeric not null,
  fecha_compra date not null default current_date,
  cubre_hasta date not null,
  registrado_por uuid references profiles(id),
  created_at timestamptz not null default now()
);

create index if not exists compras_mandado_patient_palabra_idx
  on compras_mandado (patient_id, palabra_clave, cubre_hasta);

alter table compras_mandado enable row level security;
-- Sin policies para anon/authenticated: solo se accede via API routes con
-- el cliente admin (mismo patron que el resto de tablas sensibles de esta
-- app, ej. appointments).

-- Presentaciones reales (tamaño y precio) tomadas de soriana.com el
-- 2026-12-21, para los productos del catalogo que se venden empacados.
update productos_compra set
  es_empacado = true,
  marca_sugerida = 'Lala',
  presentacion = '200 g / 400 g',
  gramos_por_presentacion = 200,
  costo_estimado_mxn = 48.00,
  presentaciones = '[
    {"gramos":200,"precio":48.00,"nombre":"Queso Panela Lala 200 g"},
    {"gramos":400,"precio":79.00,"nombre":"Queso Panela Lala 400 g"}
  ]'::jsonb
where palabra_clave = 'queso panela';

update productos_compra set
  es_empacado = true,
  presentacion = '900 g',
  gramos_por_presentacion = 900,
  costo_estimado_mxn = 42.90,
  presentaciones = '[{"gramos":900,"precio":42.90,"nombre":"Arroz Integral Verde Valle 900 g"}]'::jsonb
where palabra_clave = 'arroz integral';

update productos_compra set
  es_empacado = true,
  marca_sugerida = 'Quaker',
  presentacion = '340 g / 475 g',
  gramos_por_presentacion = 340,
  costo_estimado_mxn = 48.90,
  presentaciones = '[
    {"gramos":340,"precio":48.90,"nombre":"Hojuelas de Avena Integral Quaker Oats 340 g"},
    {"gramos":475,"precio":78.50,"nombre":"Hojuelas de Avena Integral Quaker Oats 475 g Bote"}
  ]'::jsonb
where palabra_clave = 'avena';

update productos_compra set
  es_empacado = true,
  presentacion = '454 g',
  gramos_por_presentacion = 454,
  costo_estimado_mxn = 64.50,
  presentaciones = '[{"gramos":454,"precio":64.50,"nombre":"Edamame sin vaina Valley Foods Fresh 454 g"}]'::jsonb
where palabra_clave = 'edamame';

update productos_compra set
  es_empacado = true,
  marca_sugerida = 'La Costeña',
  presentacion = '220 g / 560 g',
  gramos_por_presentacion = 220,
  costo_estimado_mxn = 10.50,
  presentaciones = '[
    {"gramos":220,"precio":10.50,"nombre":"Frijol La Costeña 220 g Pouch"},
    {"gramos":560,"precio":17.00,"nombre":"Frijoles Negros La Costeña 560 g"}
  ]'::jsonb
where palabra_clave = 'frijoles';

update productos_compra set
  es_empacado = true,
  presentacion = '454 g',
  gramos_por_presentacion = 454,
  costo_estimado_mxn = 35.90,
  presentaciones = '[{"gramos":454,"precio":35.90,"nombre":"Garbanzo Cocido 454 g"}]'::jsonb
where palabra_clave = 'garbanzo';

update productos_compra set
  es_empacado = true,
  presentacion = '500 g',
  gramos_por_presentacion = 500,
  costo_estimado_mxn = 27.90,
  presentaciones = '[{"gramos":500,"precio":27.90,"nombre":"Lentejas Verde Valle 500 g"}]'::jsonb
where palabra_clave = 'lentejas';

update productos_compra set
  es_empacado = true,
  presentacion = '340 g / 610 g',
  gramos_por_presentacion = 340,
  costo_estimado_mxn = 46.50,
  presentaciones = '[
    {"gramos":340,"precio":46.50,"nombre":"Pan en Barra Cero Cero Bimbo Chico 340 g"},
    {"gramos":610,"precio":75.50,"nombre":"Pan en Barra Cero Cero Bimbo Grande 610 g"}
  ]'::jsonb
where palabra_clave = 'pan integral';

update productos_compra set
  es_empacado = true,
  marca_sugerida = 'Valley Foods',
  presentacion = '100 g / 200 g',
  gramos_por_presentacion = 100,
  costo_estimado_mxn = 24.90,
  presentaciones = '[
    {"gramos":100,"precio":24.90,"nombre":"Ciruela Pasa con Hueso Valley 100 g"},
    {"gramos":200,"precio":47.50,"nombre":"Ciruela Pasa con Hueso Valley 200 g"}
  ]'::jsonb
where palabra_clave = 'ciruela pasa';

update productos_compra set
  es_empacado = true,
  marca_sugerida = 'Valley Foods',
  presentacion = '60 g / 200 g',
  gramos_por_presentacion = 60,
  costo_estimado_mxn = 33.50,
  presentaciones = '[
    {"gramos":60,"precio":33.50,"nombre":"Almendra Natural Valley Foods 60 g"},
    {"gramos":200,"precio":111.50,"nombre":"Almendra Natural Valley Foods 200 g"}
  ]'::jsonb
where palabra_clave = 'almendra';

update productos_compra set
  es_empacado = true,
  presentacion = '100 g / 320 g',
  gramos_por_presentacion = 100,
  costo_estimado_mxn = 23.90,
  presentaciones = '[
    {"gramos":100,"precio":23.90,"nombre":"Semilla de Chía Valley Foods 100 g"},
    {"gramos":320,"precio":79.90,"nombre":"Chía Verde Valle 320 g"}
  ]'::jsonb
where palabra_clave = 'chía';

update productos_compra set
  es_empacado = true,
  presentacion = '320 g',
  gramos_por_presentacion = 320,
  costo_estimado_mxn = 37.90,
  presentaciones = '[{"gramos":320,"precio":37.90,"nombre":"Linaza Verde Valle 320 g"}]'::jsonb
where palabra_clave = 'linaza';

update productos_compra set
  es_empacado = true,
  presentacion = '1 L',
  gramos_por_presentacion = 1000,
  costo_estimado_mxn = 27.50,
  presentaciones = '[{"gramos":1000,"precio":27.50,"nombre":"Leche Light UHT San Marcos 1 L"}]'::jsonb
where palabra_clave = 'leche light';

update productos_compra set
  es_empacado = true,
  presentacion = '200 g / 450 g',
  gramos_por_presentacion = 200,
  costo_estimado_mxn = 45.50,
  presentaciones = '[
    {"gramos":200,"precio":45.50,"nombre":"Requesón Bionda 200 g"},
    {"gramos":450,"precio":99.50,"nombre":"Queso Requesón Bionda Saludable 450 g"}
  ]'::jsonb
where palabra_clave = 'requesón';

update productos_compra set
  es_empacado = true,
  presentacion = '145 g / 1 kg',
  gramos_por_presentacion = 145,
  costo_estimado_mxn = 16.50,
  presentaciones = '[
    {"gramos":145,"precio":16.50,"nombre":"Yoghurt Batido Yoplait Griego Natural Sin Azúcar 145 g"},
    {"gramos":1000,"precio":97.90,"nombre":"Yoghurt Batido Yoplait Griego Natural Sin Azúcar 1 kg"}
  ]'::jsonb
where palabra_clave = 'yogur griego';

update productos_compra set
  es_empacado = true,
  presentacion = 'caja 25 g',
  gramos_por_presentacion = 25,
  gramos_por_pieza = 25,
  nombre_pieza = 'caja',
  costo_estimado_mxn = 18.20,
  presentaciones = '[{"gramos":25,"precio":18.20,"nombre":"Gelatina Jell-O Light 25 g"}]'::jsonb
where palabra_clave = 'gelatina light';

update productos_compra set
  es_empacado = true,
  marca_sugerida = 'Dolores',
  presentacion = 'lata 140 g / 295 g',
  gramos_por_presentacion = 140,
  gramos_por_pieza = 140,
  costo_estimado_mxn = 22.90,
  presentaciones = '[
    {"gramos":140,"precio":22.90,"nombre":"Atún Dolores en Agua 140 g"},
    {"gramos":295,"precio":43.90,"nombre":"Atún Dolores en Agua Lata 295 g"}
  ]'::jsonb
where palabra_clave = 'atún en agua';

update productos_compra set
  es_empacado = true,
  marca_sugerida = 'San Juan',
  presentacion = 'bote 500 g / 1 L',
  gramos_por_presentacion = 500,
  costo_estimado_mxn = 27.50,
  presentaciones = '[
    {"gramos":500,"precio":27.50,"nombre":"Claras de Huevo San Juan 500 g"},
    {"gramos":1000,"precio":46.50,"nombre":"Claras de Huevo San Juan 1 kg"}
  ]'::jsonb
where palabra_clave = 'clara';

update productos_compra set
  es_empacado = true,
  marca_sugerida = 'San Juan',
  presentacion = 'caja 12 / 30 pzas',
  gramos_por_presentacion = 660,
  gramos_por_pieza = 55,
  costo_estimado_mxn = 31.00,
  presentaciones = '[
    {"gramos":660,"precio":31.00,"nombre":"Huevo Blanco San Juan 12 Piezas"},
    {"gramos":1650,"precio":74.90,"nombre":"Huevo Blanco San Juan 30 Piezas"}
  ]'::jsonb
where palabra_clave = 'huevo';

update productos_compra set
  es_empacado = true,
  marca_sugerida = 'FUD',
  presentacion = '230 g / 450 g',
  gramos_por_presentacion = 230,
  gramos_por_pieza = 20,
  costo_estimado_mxn = 51.90,
  presentaciones = '[
    {"gramos":230,"precio":51.90,"nombre":"Jamón de Pavo Virginia Fud Cuida-t 230 g"},
    {"gramos":450,"precio":75.90,"nombre":"Jamón de Pavo Virginia FUD 450 g"}
  ]'::jsonb
where palabra_clave = 'jamón de pavo virginia';

update productos_compra set
  es_empacado = true,
  marca_sugerida = 'Bernina',
  presentacion = '200 g',
  gramos_por_presentacion = 200,
  gramos_por_pieza = 20,
  costo_estimado_mxn = 124.00,
  presentaciones = '[{"gramos":200,"precio":124.00,"nombre":"Pechuga de Pavo Bajo en Grasa Bernina 200 g"}]'::jsonb
where palabra_clave = 'pavo baja en grasa';

update productos_compra set
  es_empacado = true,
  marca_sugerida = 'Dolores',
  presentacion = 'lata 120 g',
  gramos_por_presentacion = 120,
  gramos_por_pieza = 120,
  costo_estimado_mxn = 32.50,
  presentaciones = '[{"gramos":120,"precio":32.50,"nombre":"Sardina Dolores Premium 120 g"}]'::jsonb
where palabra_clave = 'sardinas';

update productos_compra set
  es_empacado = true,
  marca_sugerida = 'Valley Foods',
  presentacion = '160 g / 225 g',
  gramos_por_presentacion = 160,
  costo_estimado_mxn = 28.90,
  presentaciones = '[
    {"gramos":160,"precio":28.90,"nombre":"Champiñón Blanco Entero Valley Foods Fresh 160 g"},
    {"gramos":225,"precio":35.90,"nombre":"Champiñón Blanco Entero Valley Foods Fresh 225 g"}
  ]'::jsonb
where palabra_clave = 'champiñones';

update productos_compra set
  es_empacado = true,
  marca_sugerida = 'Vegetalistos',
  presentacion = 'bolsa 125 g / 250 g',
  gramos_por_presentacion = 125,
  costo_estimado_mxn = 33.90,
  presentaciones = '[
    {"gramos":125,"precio":33.90,"nombre":"Espinaca Baby Vegetalistos 125 g"},
    {"gramos":250,"precio":63.90,"nombre":"Espinaca Baby Vegetalistos 250 g"}
  ]'::jsonb
where palabra_clave = 'espinaca';

-- Nota: "nuez de brasil" se dejó sin cambios (no se encontró con ese
-- nombre especifico en soriana.com); sigue con el precio estimado.
