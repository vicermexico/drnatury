-- Agrega al catalogo de "Mi mandado" ingredientes que SI aparecen con
-- cantidad real en las recetas (tes/infusiones, miel, canela y galletas
-- de arroz) pero que nunca tenian fila en productos_compra -- como no
-- habia ninguna palabra_clave que hiciera match, calcularMandado los
-- descartaba en silencio (no aparecian ni en el mandado ni en ningun
-- lado, sin ningun aviso).
--
-- Precios y presentaciones verificados en soriana.com.

insert into productos_compra
  (palabra_clave, nombre_generico, marca_sugerida, tienda_sugerida, presentacion,
   costo_estimado_mxn, categoria, es_empacado, gramos_por_presentacion,
   gramos_por_pieza, nombre_pieza, presentaciones, activo)
values
  (
    'toronjil',
    'Toronjil (melisa)',
    'McCormick (blend con manzanilla y menta)',
    'Walmart, Soriana',
    'caja 24 sobres',
    27.00,
    'otro',
    true,
    36,
    1.5,
    'sobre',
    '[{"gramos": 36, "precio": 27.00, "nombre": "Té McCormick Manzanilla, Toronjil y Menta 24 sobres"}]'::jsonb,
    true
  ),
  (
    'manzanilla',
    'Manzanilla (flor seca / té)',
    'McCormick',
    'Walmart, Soriana',
    '25 sobres / 50 sobres',
    20.50,
    'otro',
    true,
    38,
    1.5,
    'sobre',
    '[
      {"gramos": 38, "precio": 20.50, "nombre": "Té McCormick Manzanilla 25 sobres"},
      {"gramos": 75, "precio": 36.50, "nombre": "Té McCormick Manzanilla 50 sobres"}
    ]'::jsonb,
    true
  ),
  (
    'jamaica',
    'Flor de jamaica seca',
    'Verde Valle',
    'Walmart, Soriana',
    '200 g',
    73.50,
    'otro',
    true,
    200,
    null,
    null,
    '[{"gramos": 200, "precio": 73.50, "nombre": "Jamaica Verde Valle 200 g"}]'::jsonb,
    true
  ),
  (
    'miel',
    'Miel de abeja',
    'Valley Foods',
    'Walmart, Soriana',
    '300 g / 500 g',
    61.90,
    'otro',
    true,
    300,
    null,
    null,
    '[
      {"gramos": 300, "precio": 61.90, "nombre": "Miel de Abeja Valley Foods 300 g"},
      {"gramos": 500, "precio": 78.50, "nombre": "Miel de Abeja Valley Foods 500 g"}
    ]'::jsonb,
    true
  ),
  (
    'laurel',
    'Hoja de laurel',
    'Valley Foods',
    'Walmart, Soriana',
    '30 g',
    11.90,
    'otro',
    true,
    30,
    0.5,
    'hoja',
    '[{"gramos": 30, "precio": 11.90, "nombre": "Hoja de Laurel Valley Foods 30 g"}]'::jsonb,
    true
  ),
  (
    'canela',
    'Canela molida / en raja',
    'Valley Foods',
    'Walmart, Soriana',
    '50 g / 325 g',
    18.50,
    'otro',
    true,
    50,
    null,
    null,
    '[
      {"gramos": 50, "precio": 18.50, "nombre": "Canela Molida Valley Foods 50 g"},
      {"gramos": 325, "precio": 160.00, "nombre": "Canela Molida Valley Foods 325 g"}
    ]'::jsonb,
    true
  ),
  (
    'galletas de arroz',
    'Galletas de arroz inflado',
    'Sin marca especifica (integral sin sal)',
    'Walmart, Soriana',
    'bolsa 72 g',
    34.90,
    'otro',
    true,
    72,
    9,
    'galleta',
    '[
      {"gramos": 72, "precio": 34.90, "nombre": "Galleta Arroz Integral Sin Sal 72 g"},
      {"gramos": 112, "precio": 36.50, "nombre": "Galletas de Arroz y Quinoa Sanissimo 112 g"}
    ]'::jsonb,
    true
  );
