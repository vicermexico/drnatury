-- Soriana y Promanuez no venden nuez de Brasil (es poco comun en
-- supermercados/tiendas de nueces en Mexico). El usuario proporciono su
-- propia foto de referencia, que se guardo en el repo en
-- public/images/productos/nuez-de-brasil.jpg (servida directo por la app,
-- sin depender de un sitio externo), y se ajusta la tienda sugerida.

UPDATE productos_compra
SET
  imagen_url = '/images/productos/nuez-de-brasil.jpg',
  tienda_sugerida = 'Amazon o tiendas naturistas (poco común en supermercado)'
WHERE palabra_clave = 'nuez de brasil';
