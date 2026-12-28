-- ====================================================================
-- MIGRACIÓN: Asistencia del Tutor y Vigencia de Actividades
-- Ejecutar en: Supabase SQL Editor → Run
-- ====================================================================

-- 1. Añadir max_absences a subjects
ALTER TABLE public.subjects
  ADD COLUMN IF NOT EXISTS max_absences integer NOT NULL DEFAULT 3;

-- 2. Añadir fechas a unit_activities
ALTER TABLE public.unit_activities
  ADD COLUMN IF NOT EXISTS starts_at timestamptz,
  ADD COLUMN IF NOT EXISTS ends_at timestamptz;

-- 3. Tabla attendance_sessions
CREATE TABLE IF NOT EXISTS public.attendance_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  live_session_id uuid REFERENCES public.live_sessions(id) ON DELETE SET NULL,
  session_date date NOT NULL DEFAULT CURRENT_DATE,
  title text NOT NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Tabla attendance_records
CREATE TABLE IF NOT EXISTS public.attendance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.attendance_sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'presente'
    CHECK (status IN ('presente', 'ausente', 'excusado')),
  notes text,
  recorded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(session_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_attendance_records_subject_user 
  ON public.attendance_records(subject_id, user_id);

-- 5. Actualizar Trigger existente de student_absences para usar max_absences
CREATE OR REPLACE FUNCTION public.check_absence_limit()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  absence_count integer;
  max_abs integer;
BEGIN
  -- Obtener el conteo actual de student_absences para este estudiante y materia
  SELECT COUNT(*) INTO absence_count
  FROM public.student_absences
  WHERE user_id = NEW.user_id AND subject_id = NEW.subject_id;

  -- Obtener el límite de la materia
  SELECT max_absences INTO max_abs
  FROM public.subjects
  WHERE id = NEW.subject_id;

  -- Fallback por si max_abs es nulo (no debería por el DEFAULT)
  IF max_abs IS NULL THEN
    max_abs := 3;
  END IF;

  -- Si se alcanza o supera el umbral, reprobar
  IF absence_count >= max_abs THEN
    UPDATE public.enrollments
      SET academic_status = 'reprobada'
    WHERE user_id = NEW.user_id AND subject_id = NEW.subject_id;
  END IF;
  
  RETURN NEW;
END; $$;

-- 6. Trigger para generar la alerta automáticamente en student_absences desde attendance_records
CREATE OR REPLACE FUNCTION public.check_attendance_record_limit()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  absence_count integer;
  max_abs integer;
  enrollment_record uuid;
BEGIN
  -- Solo evaluar si el registro es 'ausente'
  IF NEW.status = 'ausente' THEN
    -- Contar fallas de este estudiante en esta materia
    SELECT COUNT(*) INTO absence_count
    FROM public.attendance_records
    WHERE user_id = NEW.user_id AND subject_id = NEW.subject_id AND status = 'ausente';

    -- Obtener el límite
    SELECT max_absences INTO max_abs
    FROM public.subjects
    WHERE id = NEW.subject_id;

    IF max_abs IS NULL THEN max_abs := 3; END IF;

    -- Si alcanza el límite y no hemos notificado antes (para no duplicar en student_absences)
    IF absence_count = max_abs THEN
      -- Obtener el enrollment_id
      SELECT id INTO enrollment_record
      FROM public.enrollments
      WHERE user_id = NEW.user_id AND subject_id = NEW.subject_id;

      -- Insertar alerta en student_absences, que a su vez dispara check_absence_limit y reprueba
      INSERT INTO public.student_absences (user_id, subject_id, enrollment_id, reason, notes)
      VALUES (NEW.user_id, NEW.subject_id, enrollment_record, 'Alerta automática: Límite de ausencias alcanzado', 'Generado por Asistencia')
      ON CONFLICT (user_id, subject_id, absence_date) DO NOTHING;
    END IF;
  END IF;
  
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS attendance_records_check_limit ON public.attendance_records;
CREATE TRIGGER attendance_records_check_limit
  AFTER INSERT OR UPDATE OF status ON public.attendance_records
  FOR EACH ROW EXECUTE FUNCTION public.check_attendance_record_limit();

-- 7. Políticas RLS para nuevas tablas
ALTER TABLE public.attendance_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;

-- attendance_sessions: read all authenticated, manage admins/tutors
DROP POLICY IF EXISTS "attendance_sessions read" ON public.attendance_sessions;
CREATE POLICY "attendance_sessions read" ON public.attendance_sessions
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "attendance_sessions manage" ON public.attendance_sessions;
CREATE POLICY "attendance_sessions manage" ON public.attendance_sessions
  FOR ALL USING (public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.subjects s WHERE s.id = attendance_sessions.subject_id AND s.tutor_id = auth.uid()))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.subjects s WHERE s.id = attendance_sessions.subject_id AND s.tutor_id = auth.uid()));

-- attendance_records: read students (own), tutors/admins (all). Manage tutors/admins.
DROP POLICY IF EXISTS "attendance_records read" ON public.attendance_records;
CREATE POLICY "attendance_records read" ON public.attendance_records
  FOR SELECT USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.subjects s WHERE s.id = attendance_records.subject_id AND s.tutor_id = auth.uid()));

DROP POLICY IF EXISTS "attendance_records manage" ON public.attendance_records;
CREATE POLICY "attendance_records manage" ON public.attendance_records
  FOR ALL USING (public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.subjects s WHERE s.id = attendance_records.subject_id AND s.tutor_id = auth.uid()))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.subjects s WHERE s.id = attendance_records.subject_id AND s.tutor_id = auth.uid()));

-- Refrescar esquema PostgREST
NOTIFY pgrst, 'reload schema';
