-- Corrige dos productos del catalogo de mandado que estaban marcados como
-- "sueltos por peso" (como fruta o carne de mostrador) cuando en realidad se
-- venden en paquete/pieza fija en Soriana, y por eso el mandado los cobraba
-- prorrateado por gramo (ej. 120 g de filete de tilapia -> $13) en vez de
-- cobrar el paquete/pieza completa que de verdad se compra en tienda.
--
-- Precios y presentaciones verificados en soriana.com:
--   - Filete Tilapia Sin piel Valley Foods Fresh 500 g -> $84.90
--   - Filete Tilapia Sin piel Valley Foods Fresh 1 kg  -> $159.00
--   - Pechuga de Pavo Congelada (Kg)                   -> $199.90
--   - Pechuga Pavo Butterball 1.36 kg (precio por kilo)-> $389.00

update productos_compra
set
  es_empacado = true,
  marca_sugerida = 'Valley Foods',
  presentacion = '500 g / 1 kg',
  costo_estimado_mxn = 84.90,
  gramos_por_presentacion = 500,
  presentaciones = '[
    {"gramos": 500, "precio": 84.90, "nombre": "Filete Tilapia Sin Piel Valley Foods Fresh 500 g"},
    {"gramos": 1000, "precio": 159.00, "nombre": "Filete Tilapia Sin Piel Valley Foods Fresh 1 kg"}
  ]'::jsonb
where palabra_clave = 'tilapia';

update productos_compra
set
  es_empacado = true,
  marca_sugerida = 'Butterball',
  presentacion = '1 kg / 1.36 kg',
  costo_estimado_mxn = 199.90,
  gramos_por_presentacion = 1000,
  presentaciones = '[
    {"gramos": 1000, "precio": 199.90, "nombre": "Pechuga de Pavo Entera Congelada 1 kg"},
    {"gramos": 1360, "precio": 389.00, "nombre": "Pechuga de Pavo Butterball 1.36 kg"}
  ]'::jsonb
where palabra_clave = 'pavo entera';
