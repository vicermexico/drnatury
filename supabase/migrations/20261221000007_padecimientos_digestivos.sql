-- Agrega 4 nuevos padecimientos digestivos seleccionables y clasifica los
-- 99 productos activos del catálogo de dieta contra cada uno:
-- Esofagitis, Úlcera gástrica, Colitis, Diverticulosis.
--
-- Cambio de datos puro, ya aplicado en vivo vía Supabase MCP; esta
-- migración documenta y reproduce ese cambio.
--
-- Criterio clínico por condición:
--
-- * Esofagitis / Úlcera gástrica: dieta blanda, evitando irritantes
--   directos de la mucosa (cítricos fuertes, jitomate ácido, ajo/chile).
--   Se excluyen (apto=false): jugo de naranja/limón/rábano, pepino con
--   limón, camarones al ajillo, y los platillos con jitomate (huachinango,
--   pavo con elote y jitomate, pollo con nopal y jitomate, queso panela
--   con jitomate, requesón con pepino y jitomate, jitomate cocido solo).
--
-- * Colitis: se reutiliza EXACTAMENTE el mismo patrón de exclusión ya
--   usado para "Intestino inflamado" en este catálogo (alimentos que
--   generan gas o fermentan: leguminosas, crucíferas, ciertos frutos
--   secos), pero clasificando el 100% de los 99 productos activos (el
--   padecimiento "Intestino inflamado" original tiene algunos productos
--   sin clasificar todavía, que aquí sí se completan como aptos=true).
--
-- * Diverticulosis: la evidencia actual (no es un brote agudo de
--   diverticulitis) recomienda dieta alta en fibra e hidratación, y YA NO
--   restringe nueces/semillas (mito descartado). Lo que sí se asocia a
--   mayor riesgo es la carne procesada/embutido, así que se excluyen los
--   jamones y pechuga de pavo tipo fiambre (Parma, Sigma/FUD, Kir,
--   Great Value) y los platillos que los usan, mismo criterio que ya se
--   usa para Tuberculosis / Sistema inmunológico bajo / Pulmón en este
--   catálogo.

insert into padecimientos (nombre, orden)
select v.nombre, (select coalesce(max(orden), 0) from padecimientos) + v.pos
from (values ('Esofagitis', 1), ('Úlcera gástrica', 2), ('Colitis', 3), ('Diverticulosis', 4)) as v(nombre, pos)
where not exists (select 1 from padecimientos p where p.nombre = v.nombre);

insert into producto_padecimiento (producto_id, padecimiento_id, apto)
select pd.id, p.id, true
from productos_dieta pd
cross join (
  select id from padecimientos
  where nombre in ('Esofagitis', 'Úlcera gástrica', 'Colitis', 'Diverticulosis')
) p
where pd.activo = true
on conflict (producto_id, padecimiento_id) do update set apto = excluded.apto;

update producto_padecimiento
set apto = false
where padecimiento_id in (
  select id from padecimientos where nombre in ('Esofagitis', 'Úlcera gástrica')
)
  and producto_id in (
    select pd.id from productos_dieta pd
    where pd.nombre_producto in (
      'Jugo de naranja, limón y rábano',
      'Pepino con limón (snack)',
      'Camarones al ajillo con ensalada',
      'Filete de huachinango con ensalada y jitomate',
      'Pechuga de pavo con elote y jitomate',
      'Pechuga de pollo con nopal y jitomate',
      'Queso panela con jitomate (snack)',
      'Queso panela con jitomate y pan integral',
      'Requesón con pepino y jitomate (cena)',
      'Jitomate cocido (guisado o en salsa casera, sin exceso de aceite)'
    )
  );

update producto_padecimiento
set apto = false
where padecimiento_id = (select id from padecimientos where nombre = 'Colitis')
  and producto_id in (
    select pd.id from productos_dieta pd
    where pd.nombre_producto in (
      'Almendras y nuez de Brasil (snack)',
      'Atún con ensalada y frijoles',
      'Avena con fresas y almendras',
      'Camarones con verduras al vapor (cena)',
      'Edamame al vapor (snack)',
      'Ensalada de garbanzo con atún',
      'Ensalada de garbanzo y verduras (cena vegetariana)',
      'Ensalada de pollo con elote y zanahoria',
      'Ensalada de pollo con zanahoria y apio (cena)',
      'Filete de salmón con brócoli y calabacita',
      'Filete de tilapia al vapor con calabacita y brócoli',
      'Garbanzo con espinacas (cena vegetariana)',
      'Garbanzo con verduras salteadas y queso panela',
      'Jugo de naranja, limón y rábano',
      'Lentejas con ensalada (cena vegetariana)',
      'Lentejas con pollo y verduras',
      'Manzana con almendras (snack)',
      'Pechuga de pavo al horno con verduras',
      'Pechuga de pavo con elote y jitomate',
      'Pechuga de pavo con lentejas (cena)',
      'Pechuga de pollo con garbanzo y ensalada',
      'Yogur griego con almendras (cena)',
      'Yogur griego con almendras y manzana',
      'Yogur griego con nuez de Brasil',
      'Zanahoria con hummus de garbanzo',
      'Zanahoria y apio con queso panela (snack)'
    )
  );

update producto_padecimiento
set apto = false
where padecimiento_id = (select id from padecimientos where nombre = 'Diverticulosis')
  and producto_id in (
    select pd.id from productos_dieta pd
    where pd.nombre_producto in (
      'Pechuga de pavo con ensalada (cena)',
      'Huevo con pechuga de pavo y pan integral',
      'Pechuga de pavo con lentejas (cena)',
      'Sándwich de pavo y queso panela',
      'Jamón de pavo Campestre Virginia (250 g)',
      'Jamón de pavo Virginia (450 g)',
      'Jamón de pavo Virginia (250 g)',
      'Pechuga de pavo rebanada'
    )
  );
