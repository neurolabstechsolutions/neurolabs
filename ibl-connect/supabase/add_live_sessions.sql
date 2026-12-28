-- ============================================================
-- Tabla: live_sessions
-- Permite al tutor crear y gestionar salas Jitsi en vivo
-- para los estudiantes de un módulo/materia.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.live_sessions (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  subject_id  UUID REFERENCES public.subjects(id) ON DELETE CASCADE NOT NULL,
  tutor_id    UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title       TEXT NOT NULL,
  room_name   TEXT NOT NULL UNIQUE,   -- nombre de la sala Jitsi (URL-safe)
  scheduled_at TIMESTAMPTZ,           -- fecha/hora programada (opcional)
  is_active   BOOLEAN DEFAULT FALSE,  -- el tutor lo activa cuando empieza
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- RLS
ALTER TABLE public.live_sessions ENABLE ROW LEVEL SECURITY;

-- Tutores pueden crear y gestionar sus propias sesiones
CREATE POLICY "Tutores gestionan sus sesiones" ON public.live_sessions
  FOR ALL USING (auth.uid() = tutor_id);

-- Estudiantes pueden VER sesiones de sus materias
CREATE POLICY "Estudiantes ven sesiones de sus materias" ON public.live_sessions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.enrollments e
      WHERE e.subject_id = live_sessions.subject_id
        AND e.user_id = auth.uid()
    )
  );
