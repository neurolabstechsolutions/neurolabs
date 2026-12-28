-- 1. Actualizar tabla de enrollments para seguimiento de conectividad
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS last_accessed_at timestamptz;
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS access_count integer DEFAULT 0;

-- 2. Crear tabla para registrar qué recursos (PDFs/videos) ha visto cada estudiante
CREATE TABLE IF NOT EXISTS public.user_resource_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resource_id uuid NOT NULL REFERENCES public.unit_resources(id) ON DELETE CASCADE,
  viewed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, resource_id)
);

-- 3. Habilitar RLS en la nueva tabla
ALTER TABLE public.user_resource_views ENABLE ROW LEVEL SECURITY;

-- 4. Políticas para user_resource_views
DROP POLICY IF EXISTS "students view own resource tracking" ON public.user_resource_views;
CREATE POLICY "students view own resource tracking" ON public.user_resource_views
  FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tutor'));

DROP POLICY IF EXISTS "students insert own resource tracking" ON public.user_resource_views;
CREATE POLICY "students insert own resource tracking" ON public.user_resource_views
  FOR INSERT WITH CHECK (auth.uid() = user_id);
