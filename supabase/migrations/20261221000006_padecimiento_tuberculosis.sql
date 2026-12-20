-- Agrega "Tuberculosis" como nuevo padecimiento seleccionable y clasifica
-- los 99 productos activos del catálogo de dieta contra esta condición.
--
-- Criterio clínico: un paciente con tuberculosis activa requiere una dieta
-- alta en proteína y calorías (enfermedad catabólica/consuntiva) y además
-- suele tratarse con isoniazida, un inhibidor de la MAO/DAO que genera
-- riesgo de interacción con alimentos ricos en tiramina e histamina
-- (carnes frías/curadas, embutidos). Por eso se reutiliza exactamente el
-- mismo patrón de exclusión ya usado para "Sistema inmunológico bajo" y
-- "Pulmón / Función respiratoria": todo el catálogo apto=true, excepto los
-- 4 platillos a base de pechuga de pavo procesada (fiambre/embutido),
-- que quedan apto=false.
--
-- IMPORTANTE: esta migración documenta cambios que ya se aplicaron en vivo
-- vía Supabase MCP (ver nota en CLAUDE.md sobre cambios de datos puros).
-- El id de "Tuberculosis" ya fue generado al insertar la fila; se vuelve a
-- resolver aquí por nombre para que la migración sea reproducible desde
-- cero en cualquier ambiente.

insert into padecimientos (nombre, orden)
select 'Tuberculosis', (select coalesce(max(orden), 0) + 1 from padecimientos)
where not exists (
  select 1 from padecimientos where nombre = 'Tuberculosis'
);

insert into producto_padecimiento (producto_id, padecimiento_id, apto)
select pd.id, p.id, true
from productos_dieta pd
cross join (select id from padecimientos where nombre = 'Tuberculosis') p
where pd.activo = true
on conflict (producto_id, padecimiento_id) do update set apto = excluded.apto;

update producto_padecimiento
set apto = false
where padecimiento_id = (select id from padecimientos where nombre = 'Tuberculosis')
  and producto_id in (
    select pd.id from productos_dieta pd
    where pd.nombre_producto in (
      'Pechuga de pavo con ensalada (cena)',
      'Huevo con pechuga de pavo y pan integral',
      'Pechuga de pavo con lentejas (cena)',
      'Sándwich de pavo y queso panela'
    )
  );
