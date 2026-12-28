-- Habilitar Supabase Realtime para las nuevas tablas de Dirección Académica
BEGIN;

-- Añadir tablas a la publicación de realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.class_schedules;
ALTER PUBLICATION supabase_realtime ADD TABLE public.pei_documents;
ALTER PUBLICATION supabase_realtime ADD TABLE public.institutional_evaluations;

COMMIT;
