-- ====================================================================
-- FIX: Agregar enrollment_id a student_absences
-- Esto permite el JOIN desde enrollments → student_absences en PostgREST
-- Ejecutar en: Supabase SQL Editor → Run
-- ====================================================================

-- 1. Agregar columna enrollment_id (nullable para no romper registros existentes)
ALTER TABLE public.student_absences
  ADD COLUMN IF NOT EXISTS enrollment_id uuid REFERENCES public.enrollments(id) ON DELETE CASCADE;

-- 2. Agregar columna reason (alias de notes para compatibilidad con el código)
ALTER TABLE public.student_absences
  ADD COLUMN IF NOT EXISTS reason text;

-- 3. Crear índice para la nueva FK
CREATE INDEX IF NOT EXISTS idx_absences_enrollment ON public.student_absences(enrollment_id);

-- 4. Refrescar caché del esquema de PostgREST
NOTIFY pgrst, 'reload schema';
