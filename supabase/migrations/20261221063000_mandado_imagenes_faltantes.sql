-- Los 6 productos que se agregaron a "Mi mandado" en la migracion
-- 20261221054931 (toronjil, manzanilla, jamaica, miel, laurel) y en
-- 20261221061500 (galletas de arroz) se insertaron sin imagen_url, asi
-- que en la tarjeta del mandado salian con el icono generico de hojita
-- en vez de una foto real del producto.
--
-- Se agregan las fotos reales del mismo producto/presentacion que ya
-- se eligio para el catalogo, tomadas de soriana.com (mismo patron que
-- ya usan todos los demas productos de la tabla).

update productos_compra set imagen_url =
  'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw330dd63a/images/product/7500525608857_A.jpg'
where palabra_clave = 'jamaica';

update productos_compra set imagen_url =
  'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw6c79bf35/images/product/7500525493002_A.jpg'
where palabra_clave = 'miel';

update productos_compra set imagen_url =
  'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dwf4692b92/images/product/7503022068018_A.jpg'
where palabra_clave = 'galletas de arroz';

update productos_compra set imagen_url =
  'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dwcd9e264a/images/product/7501003304209_A.jpg'
where palabra_clave = 'toronjil';

update productos_compra set imagen_url =
  'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw5c87368a/images/product/7501003339133_A.jpg'
where palabra_clave = 'manzanilla';

update productos_compra set imagen_url =
  'https://www.soriana.com/dw/image/v2/BGBD_PRD/on/demandware.static/-/Sites-soriana-grocery-master-catalog/default/dw042aebda/images/product/7506634942073_A.jpg'
where palabra_clave = 'laurel';
