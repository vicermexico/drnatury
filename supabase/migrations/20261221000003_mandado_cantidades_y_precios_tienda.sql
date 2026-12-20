-- Agrega a productos_compra lo necesario para convertir gramos a unidades
-- practicas (piezas, vasos, tazas, latas, etc.) y para repartir "Mi
-- mandado" entre tiendas buscando el mejor precio.
alter table productos_compra
  add column if not exists gramos_por_presentacion numeric,
  add column if not exists gramos_por_pieza numeric,
  add column if not exists nombre_pieza text,
  add column if not exists precios_tienda jsonb;

-- gramos/ml que representa la presentacion+costo de cada producto, y su
-- equivalencia en una unidad practica cuando aplica (ej. "1 pieza de pollo
-- = 150 g", "1 vaso de leche = 200 ml").
update productos_compra as p set
  gramos_por_presentacion = v.gpp,
  gramos_por_pieza = v.gpz,
  nombre_pieza = v.np
from (values
  ('pechuga de pollo', 1000, 150, 'pieza'),
  ('pavo entera', 1000, 150, 'filete'),
  ('pavo baja en grasa', 200, 20, 'rebanada'),
  ('jamón de pavo virginia', 450, 20, 'rebanada'),
  ('atún en agua', 140, 140, 'lata'),
  ('huevo', 990, 55, 'pieza'),
  ('clara', 1000, 33, 'clara'),
  ('camarón', 1000, 150, 'porción'),
  ('tilapia', 1000, 150, 'filete'),
  ('huachinango', 1000, 150, 'filete'),
  ('salmón', 1000, 150, 'filete'),
  ('sardinas', 120, 120, 'lata'),
  ('sirloin', 1000, 150, 'porción'),
  ('requesón', 400, null, null),
  ('queso panela', 400, null, null),
  ('yogur griego', 220, 220, 'envase'),
  ('leche light', 1000, 200, 'vaso'),
  ('avena', 1000, 40, 'taza'),
  ('pan integral', 600, 30, 'rebanada'),
  ('arroz integral', 900, null, null),
  ('garbanzo', 400, null, null),
  ('lentejas', 1000, null, null),
  ('frijoles', 400, null, null),
  ('elote', 300, 300, 'pieza'),
  ('edamame', 400, null, null),
  ('almendra', 400, null, null),
  ('nuez de brasil', 250, null, null),
  ('chía', 250, null, null),
  ('linaza', 250, null, null),
  ('aguacate', 200, 200, 'pieza'),
  ('plátano', 1000, 120, 'pieza'),
  ('manzana', 1000, 150, 'pieza'),
  ('fresas', 450, null, null),
  ('papaya', 1000, null, null),
  ('naranja', 1000, 150, 'pieza'),
  ('limón', 1000, 60, 'pieza'),
  ('ciruela pasa', 250, null, null),
  ('jitomate', 1000, 120, 'pieza'),
  ('pepino', 1000, 300, 'pieza'),
  ('zanahoria', 1000, 70, 'pieza'),
  ('apio', 400, null, null),
  ('espinaca', 200, null, null),
  ('brócoli', 350, 350, 'pieza'),
  ('calabacita', 1000, 150, 'pieza'),
  ('champiñones', 250, null, null),
  ('nopal', 1000, 80, 'penca'),
  ('ensalada verde', 250, null, null),
  ('rábano', 150, null, null),
  ('perejil', 50, null, null),
  ('jengibre', 100, null, null),
  ('agua de coco', 330, 330, 'botella'),
  ('gelatina light', 85, 85, 'caja')
) as v(palabra_clave, gpp, gpz, np)
where p.palabra_clave = v.palabra_clave;

-- Precio estimado por tienda, con variacion por categoria (ninguna tienda
-- es la mas barata en todo, igual que en la vida real): Bodega Aurrera
-- suele ganar en abarrotes/semillas, Soriana en lacteos y frescos, HEB en
-- carnes/pescado, Walmart es el precio de referencia (multiplicador 1.0).
-- Son estimados, no precios verificados en vivo tienda por tienda.
do $$
declare
  multiplicadores jsonb := '{
    "proteina":     {"Bodega Aurrera": 0.95, "Walmart": 1.00, "Soriana": 1.02, "HEB": 0.90},
    "lacteo":       {"Bodega Aurrera": 0.92, "Walmart": 1.00, "Soriana": 0.90, "HEB": 1.08},
    "carbohidrato": {"Bodega Aurrera": 0.85, "Walmart": 1.00, "Soriana": 1.05, "HEB": 1.12},
    "fruta":        {"Bodega Aurrera": 1.00, "Walmart": 1.00, "Soriana": 0.93, "HEB": 1.05},
    "verdura":      {"Bodega Aurrera": 1.00, "Walmart": 1.00, "Soriana": 0.90, "HEB": 1.05},
    "grasa":        {"Bodega Aurrera": 0.88, "Walmart": 1.00, "Soriana": 1.05, "HEB": 1.10},
    "bebida":       {"Bodega Aurrera": 0.90, "Walmart": 1.00, "Soriana": 1.03, "HEB": 1.08},
    "otro":         {"Bodega Aurrera": 0.90, "Walmart": 1.00, "Soriana": 1.02, "HEB": 1.05}
  }'::jsonb;
begin
  update productos_compra p set precios_tienda = jsonb_build_object(
    'Bodega Aurrera', round(costo_estimado_mxn * (multiplicadores -> p.categoria -> 'Bodega Aurrera')::numeric, 2),
    'Walmart', round(costo_estimado_mxn * (multiplicadores -> p.categoria -> 'Walmart')::numeric, 2),
    'Soriana', round(costo_estimado_mxn * (multiplicadores -> p.categoria -> 'Soriana')::numeric, 2),
    'HEB', round(costo_estimado_mxn * (multiplicadores -> p.categoria -> 'HEB')::numeric, 2)
  )
  where activo = true;
end $$;

-- Nota: los productos nuevos (jamón de pavo Virginia, naranja, limón,
-- rábano, jengibre, perejil, ciruela pasa, agua de coco) y las fotos reales
-- de productos de marca (atún, pan integral, pavo bajo en grasa, queso
-- panela, leche light) ya quedaron versionados en la migracion
-- 20261221000002_seed_productos_compra.sql del PR anterior.
