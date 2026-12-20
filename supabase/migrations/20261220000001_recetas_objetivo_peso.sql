-- Documenta columnas de "recetas" que ya existian en produccion sin migracion
-- versionada (patient_id, nutrientes, fecha_inicio_dieta), y agrega el nuevo
-- campo objetivo_peso: permite marcar si el paciente necesita bajar de peso,
-- mantenerlo o aumentar masa corporal, para que el generador de dietas
-- (generarPlanComidas) ajuste las porciones/calorias de cada comida.
alter table recetas
  add column if not exists patient_id uuid references profiles(id),
  add column if not exists nutrientes jsonb not null default '[]',
  add column if not exists fecha_inicio_dieta date not null default current_date,
  add column if not exists objetivo_peso text not null default 'mantener'
    check (objetivo_peso in ('bajar_peso', 'mantener', 'aumentar_masa'));
