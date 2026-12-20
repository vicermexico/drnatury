-- Seed del catalogo "Mi mandado": que marca comprar, en que tienda y a que
-- costo aproximado, para cada ingrediente generico usado en las 70 recetas.
-- Donde ya contabamos con una foto real de producto (tomada de la tabla
-- productos_dieta, via Open Food Facts) se usa esa misma imagen para
-- mantener consistencia entre lo que el paciente ve en su receta y lo que
-- ve en su mandado. El resto son productos frescos/genericos sin foto de
-- empaque (fruta, verdura, carne fresca, pescado fresco).
-- Los costos son estimados (pueden variar por tienda/region/fecha), no
-- precios verificados en vivo -- el equipo de la clinica puede ajustarlos.

insert into productos_compra
  (palabra_clave, nombre_generico, marca_sugerida, tienda_sugerida, presentacion, costo_estimado_mxn, categoria, imagen_url)
values
  ('pechuga de pollo', 'Pechuga de pollo sin piel', 'Pollo fresco (mostrador o bandeja)', 'Walmart, Soriana, carnicería', '1 kg', 100, 'proteina', null),
  ('pavo entera', 'Pechuga de pavo entera', 'Pavo fresco (mostrador o bandeja)', 'Walmart, Soriana', '1 kg', 130, 'proteina', null),
  ('pavo baja en grasa', 'Pechuga de pavo baja en grasa (embutido)', 'Great Value', 'Walmart, Soriana, Bodega Aurrera', 'paquete 200 g', 55, 'proteina', 'https://images.openfoodfacts.org/images/products/750/179/166/1751/front_es.3.400.jpg'),
  ('jamón de pavo virginia', 'Jamón de pavo Virginia', 'FUD', 'Walmart, Soriana, Bodega Aurrera', '450 g', 48, 'proteina', 'https://images.openfoodfacts.org/images/products/750/104/000/3844/front_es.18.400.jpg'),
  ('atún en agua', 'Atún en agua', 'Marina Azul', 'Walmart, Bodega Aurrera, Soriana', 'lata 140 g', 18, 'proteina', 'https://images.openfoodfacts.org/images/products/750/222/404/2161/front_en.4.400.jpg'),
  ('huevo', 'Huevo entero', 'San Juan o Bachoco', 'Cualquier tienda', 'caja 18 pzas', 55, 'proteina', null),
  ('clara', 'Claras de huevo', 'Huevo San Juan (separar claras) o clara líquida Ovoplus', 'Walmart, Soriana', 'bote 1 L', 45, 'proteina', null),
  ('camarón', 'Camarón', 'Fresco o congelado', 'Walmart, La Comer, mercado', '1 kg', 180, 'proteina', null),
  ('tilapia', 'Filete de tilapia', 'Congelado', 'Walmart, Soriana', '1 kg', 110, 'proteina', null),
  ('huachinango', 'Filete de huachinango', 'Fresco', 'Pescadería, Walmart', '1 kg', 160, 'proteina', null),
  ('salmón', 'Filete de salmón', 'Fresco o congelado', 'Walmart, Costco', '1 kg', 280, 'proteina', null),
  ('sardinas', 'Sardinas en agua', 'Yavaros o Dolores', 'Bodega Aurrera, Walmart', 'lata', 20, 'proteina', null),
  ('sirloin', 'Sirloin de res magro', 'Sin grasa visible', 'Walmart, Soriana, carnicería', '1 kg', 150, 'proteina', null),
  ('requesón', 'Requesón bajo en grasa', 'Lala o Alpura', 'Walmart, Soriana', '400 g', 35, 'lacteo', null),
  ('queso panela', 'Queso panela bajo en grasa', 'Lyncott', 'Walmart, Soriana, Bodega Aurrera', '400 g', 45, 'lacteo', 'https://images.openfoodfacts.org/images/products/750/109/211/3720/front_es.3.400.jpg'),
  ('yogur griego', 'Yogur griego natural sin azúcar', 'Yoplait Griego', 'Walmart, Soriana', '220 g', 30, 'lacteo', null),
  ('leche light', 'Leche light sin lactosa', 'San Marcos', 'Cualquier tienda', '1 L', 28, 'lacteo', 'https://images.openfoodfacts.org/images/products/750/115/841/4518/front_es.18.400.jpg'),
  ('avena', 'Avena', 'Quaker', 'Cualquier tienda', '1 kg', 35, 'carbohidrato', null),
  ('pan integral', 'Pan integral', 'Bimbo Cero Cero', 'Cualquier tienda', 'paquete', 42, 'carbohidrato', 'https://images.openfoodfacts.org/images/products/750/103/046/7090/front_en.112.400.jpg'),
  ('arroz integral', 'Arroz integral', 'Verde Valle', 'Cualquier tienda', '900 g', 30, 'carbohidrato', null),
  ('garbanzo', 'Garbanzo cocido', 'La Costeña (lata) o a granel', 'Cualquier tienda', 'lata / 1 kg a granel', 20, 'carbohidrato', null),
  ('lentejas', 'Lentejas', 'A granel', 'Cualquier tienda', '1 kg', 30, 'carbohidrato', null),
  ('frijoles', 'Frijoles cocidos', 'La Costeña (lata) o a granel', 'Cualquier tienda', 'lata', 22, 'carbohidrato', null),
  ('elote', 'Elote', 'Fresco', 'Cualquier tienda', 'pieza', 10, 'carbohidrato', null),
  ('edamame', 'Edamame congelado', 'Great Value', 'Walmart, Costco', '400 g', 55, 'carbohidrato', null),
  ('almendra', 'Almendras naturales', 'Great Value o a granel', 'Walmart, Costco', '400 g', 120, 'grasa', null),
  ('nuez de brasil', 'Nuez de Brasil', 'A granel (nueces/semillas)', 'Walmart, tienda naturista', '250 g', 150, 'grasa', null),
  ('chía', 'Chía', 'McCormick o a granel', 'Cualquier tienda', '250 g', 45, 'grasa', null),
  ('linaza', 'Linaza molida', 'A granel', 'Tienda naturista, Walmart', '250 g', 35, 'grasa', null),
  ('aguacate', 'Aguacate', 'Fresco', 'Cualquier tienda', 'pieza', 15, 'grasa', null),
  ('plátano', 'Plátano', 'Fresco', 'Cualquier tienda/mercado', '1 kg', 18, 'fruta', null),
  ('manzana', 'Manzana', 'Fresca', 'Cualquier tienda', '1 kg', 35, 'fruta', null),
  ('fresas', 'Fresas', 'Frescas', 'Cualquier tienda', 'caja chica', 30, 'fruta', null),
  ('papaya', 'Papaya', 'Fresca', 'Cualquier tienda', '1 kg', 15, 'fruta', null),
  ('naranja', 'Naranja', 'Fresca', 'Cualquier tienda', '1 kg', 20, 'fruta', null),
  ('limón', 'Limón', 'Fresco', 'Cualquier tienda', '1 kg', 15, 'fruta', null),
  ('ciruela pasa', 'Ciruela pasa', 'A granel o empacada', 'Cualquier tienda', '250 g', 35, 'fruta', null),
  ('jitomate', 'Jitomate', 'Fresco', 'Cualquier tienda', '1 kg', 25, 'verdura', null),
  ('pepino', 'Pepino', 'Fresco', 'Cualquier tienda', '1 kg', 15, 'verdura', null),
  ('zanahoria', 'Zanahoria', 'Fresca', 'Cualquier tienda', '1 kg', 15, 'verdura', null),
  ('apio', 'Apio', 'Fresco', 'Cualquier tienda', 'manojo', 20, 'verdura', null),
  ('espinaca', 'Espinaca', 'Fresca (bolsa)', 'Cualquier tienda', 'bolsa', 25, 'verdura', null),
  ('brócoli', 'Brócoli', 'Fresco', 'Cualquier tienda', 'pieza', 30, 'verdura', null),
  ('calabacita', 'Calabacita', 'Fresca', 'Cualquier tienda', '1 kg', 18, 'verdura', null),
  ('champiñones', 'Champiñones', 'Frescos', 'Cualquier tienda', '250 g', 35, 'verdura', null),
  ('nopal', 'Nopal', 'Fresco, ya limpio', 'Cualquier tienda/mercado', '1 kg', 15, 'verdura', null),
  ('ensalada verde', 'Lechuga, pepino y jitomate para ensalada', 'Verduras frescas', 'Cualquier tienda', 'porción mixta', 25, 'verdura', null),
  ('rábano', 'Rábano', 'Fresco', 'Cualquier tienda/mercado', 'manojo', 10, 'verdura', null),
  ('perejil', 'Perejil', 'Fresco', 'Cualquier tienda/mercado', 'manojo', 8, 'verdura', null),
  ('jengibre', 'Jengibre', 'Fresco', 'Cualquier tienda/mercado', 'pieza', 12, 'otro', null),
  ('agua de coco', 'Agua de coco', 'Vita Coco o Jumex Coco', 'Walmart, Soriana, OXXO', 'botella 330 ml', 25, 'bebida', null),
  ('gelatina light', 'Gelatina light sin azúcar', 'D''gari Light o Jell-O Zero', 'Cualquier tienda', 'caja', 15, 'otro', null)
on conflict (palabra_clave) do update set
  nombre_generico = excluded.nombre_generico,
  marca_sugerida = excluded.marca_sugerida,
  tienda_sugerida = excluded.tienda_sugerida,
  presentacion = excluded.presentacion,
  costo_estimado_mxn = excluded.costo_estimado_mxn,
  categoria = excluded.categoria,
  imagen_url = excluded.imagen_url;
