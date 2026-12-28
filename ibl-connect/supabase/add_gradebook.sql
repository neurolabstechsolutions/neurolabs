-- Agregar tipo de actividad para diferenciar tareas de quices finales
ALTER TABLE public.unit_activities ADD COLUMN IF NOT EXISTS activity_type text DEFAULT 'tarea' CHECK (activity_type IN ('tarea', 'quiz'));
