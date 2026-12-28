-- Migración para añadir el enlace de grabación
BEGIN;
ALTER TABLE public.class_schedules ADD COLUMN recording_url TEXT;
COMMIT;
