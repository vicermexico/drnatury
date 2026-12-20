-- Fotos reales (de soriana.com, URLs publicas de imagen de producto) para
-- los items del catalogo de "Mi mandado" que todavia no tenian foto: frutas
-- y verduras frescas (ilustrativas, sin marca especifica) y productos de
-- marca (avena Quaker, yogur griego Yoplait, arroz Verde Valle, etc.).
--
-- Para los items donde la marca "sugerida" original no se encontro tal cual
-- en Soriana, se actualizo marca_sugerida a la marca real que si trae foto
-- (ej. "Jamón de pavo" generico -> marcas que si existen en tienda), para
-- que el texto y la foto no se contradigan.
--
-- No se encontro "nuez de Brasil" en el catalogo de Soriana (es un fruto
-- seco poco comun ahi); ese item se queda con el icono ilustrativo.

UPDATE productos_compra AS p
SET
  imagen_url = v.imagen_url,
  marca_sugerida = COALESCE(v.marca_nueva, p.marca_sugerida)
FROM (VALUES
  ('agua de coco', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dwe2b2f5dc/images/product/7503008669000_A.jpg', 'A de Coco'),
  ('arroz integral', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw6d96ee84/images/product/7501071300134_A.jpg', NULL),
  ('avena', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw8072dad8/images/product/7500478000401_A.jpg', NULL),
  ('edamame', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dwdec1b662/images/product/7500525492142_A.jpg', 'Valley Foods'),
  ('elote', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw5a44865f/images/product/0000000002998_A.jpg', NULL),
  ('frijoles', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dwf4f40cfe/images/product/7501071301353_A.jpg', 'Verde Valle'),
  ('garbanzo', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw50c5dedb/images/product/670488000252_A.jpg', 'Cocido (lata, listo para usar)'),
  ('lentejas', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw94bd1d93/images/product/670488000030_A.jpg', 'Cocida (lata, lista para usar)'),
  ('ciruela pasa', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dwfb5e39c0/images/product/7506634942127_A.jpg', 'Valley Foods'),
  ('fresas', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dwf0597827/images/product/0000000004268_A.jpg', NULL),
  ('limón', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw47afde0c/images/product/7500810022993_A.jpg', NULL),
  ('manzana', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw2139c487/images/product/0033383000817_A.jpg', NULL),
  ('naranja', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw45389eb0/images/product/7500525545367_A.jpg', NULL),
  ('papaya', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw0ad07b86/images/product/7500435148559_A.jpg', NULL),
  ('plátano', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw38ad5af3/images/product/7506475100786_A.jpg', NULL),
  ('aguacate', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw02f1982c/images/product/2000006751676_A.jpg', NULL),
  ('almendra', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw68ab6c82/images/product/7506634942219_A.jpg', 'Valley Foods'),
  ('chía', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw32504f13/images/product/7506634942011_A.jpg', 'Valley Foods'),
  ('linaza', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dwfb0ce46b/images/product/7501071304118_A.jpg', 'Verde Valle'),
  ('requesón', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dwa6fb26f0/images/product/7503005898410_A.jpg', 'Bionda'),
  ('yogur griego', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw9b0e4000/images/product/7501032398446_A.jpg', NULL),
  ('gelatina light', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw3fd40aec/images/product/7622300471811_A.jpg', 'Jell-O Light'),
  ('jengibre', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw9ec9f7e2/images/product/0000000002448_A.jpg', NULL),
  ('camarón', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw7f3945dd/images/product/7503037073144_A.jpg', 'Todo Marisco'),
  ('clara', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw0272eb9b/images/product/7502232251722_A.jpg', NULL),
  ('huachinango', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dwa5211734/images/product/0271470000009_A.jpg', NULL),
  ('salmón', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw1db8faa9/images/product/0241690000004_A.jpg', NULL),
  ('tilapia', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw900bcd36/images/product/7500525792334_A.jpg', 'Valley Foods'),
  ('huevo', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw1860f47a/images/product/7503000555011_A.jpg', NULL),
  ('pavo entera', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw824931b0/images/product/0022655274872_A.jpg', 'Butterball'),
  ('pechuga de pollo', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw0826b00e/images/product/0212430000004_A.jpg', NULL),
  ('sardinas', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dwc0812fa9/images/product/7501045403281_A.jpg', NULL),
  ('sirloin', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dwc246c3bc/images/product/0230050000006_A.jpg', 'Rancho Don Francisco'),
  ('apio', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw621fd4a1/images/product/0000000000154_A.jpg', NULL),
  ('brócoli', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dwa2b577dc/images/product/0000000000567_A.jpg', NULL),
  ('calabacita', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw102ae678/images/product/0000000001410_A.jpg', NULL),
  ('champiñones', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dwdf617e26/images/product/0000000001427_A.jpg', NULL),
  ('espinaca', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw43f67a90/images/product/0000000002967_A.jpg', NULL),
  ('jitomate', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw8c4bdb86/images/product/0000000005531_A.jpg', NULL),
  ('ensalada verde', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw8f7e3e5b/images/product/0000000003865_A.jpg', NULL),
  ('nopal', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw7a3ffae3/images/product/0000000000130_A.jpg', NULL),
  ('pepino', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw3203bc93/images/product/0000000004763_A.jpg', NULL),
  ('perejil', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dwc36857c9/images/product/0000000004725_A.jpg', NULL),
  ('rábano', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw02d9b7ca/images/product/0000000005265_A.jpg', NULL),
  ('zanahoria', 'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dwd9002749/images/product/0000000006040_A.jpg', NULL)
) AS v(palabra_clave, imagen_url, marca_nueva)
WHERE p.palabra_clave = v.palabra_clave;
