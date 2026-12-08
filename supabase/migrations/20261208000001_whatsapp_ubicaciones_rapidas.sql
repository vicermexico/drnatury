-- Ubicacion rapida por WhatsApp (/ubicacion y /master/ubicaciones-rapidas).
-- La tabla ya existia en la base al escribir esta migracion; aqui queda
-- versionada tal como esta. Es idempotente: no borra ni cambia datos.

CREATE SEQUENCE IF NOT EXISTS public.whatsapp_ubicaciones_rapidas_numero_seq
  START WITH 101;

CREATE TABLE IF NOT EXISTS public.whatsapp_ubicaciones_rapidas (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_referencia integer NOT NULL UNIQUE
                    DEFAULT nextval('public.whatsapp_ubicaciones_rapidas_numero_seq'),
  latitud           double precision NOT NULL,
  longitud          double precision NOT NULL,
  precision_metros  double precision,
  nota              text,
  creado_en         timestamptz NOT NULL DEFAULT now()
);

ALTER SEQUENCE public.whatsapp_ubicaciones_rapidas_numero_seq
  OWNED BY public.whatsapp_ubicaciones_rapidas.numero_referencia;

ALTER TABLE public.whatsapp_ubicaciones_rapidas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS wur_insert_public ON public.whatsapp_ubicaciones_rapidas;
CREATE POLICY wur_insert_public ON public.whatsapp_ubicaciones_rapidas
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS wur_select_master ON public.whatsapp_ubicaciones_rapidas;
CREATE POLICY wur_select_master ON public.whatsapp_ubicaciones_rapidas
  FOR SELECT TO authenticated
  USING (has_role('MASTER'::user_role));
