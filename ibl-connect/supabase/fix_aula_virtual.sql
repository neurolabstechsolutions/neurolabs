-- =============================================
-- EJECUTAR ESTO EN SUPABASE > SQL EDITOR
-- Añade la columna de grabación y hace el query más seguro
-- =============================================

-- 1. Añadir columna recording_url si no existe
ALTER TABLE public.class_schedules 
ADD COLUMN IF NOT EXISTS recording_url TEXT;

-- 2. Verificar que la tabla tiene datos (debug)
SELECT id, subject_id, day_of_week, start_time, end_time, meeting_url, recording_url
FROM public.class_schedules
ORDER BY created_at DESC
LIMIT 10;
