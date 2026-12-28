-- ====================================================================
-- MIGRACIÓN: CAMBIOS REUNIÓN CON DIRECTORA
-- Ejecutar en: Supabase SQL Editor
-- ====================================================================

-- 1. AGREGAR COLUMNAS A programs
ALTER TABLE public.programs
  ADD COLUMN IF NOT EXISTS price numeric(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS schedule_type text NOT NULL DEFAULT 'diurna'
    CHECK (schedule_type IN ('diurna', 'nocturna', 'ambas'));

-- 2. AGREGAR COLUMNA duration_months A subjects
ALTER TABLE public.subjects
  ADD COLUMN IF NOT EXISTS duration_months integer NOT NULL DEFAULT 1
    CHECK (duration_months >= 1 AND duration_months <= 12);

-- 3. AMPLIAR TABLA campuses (address + sede_type)
ALTER TABLE public.campuses
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS sede_type text NOT NULL DEFAULT 'otro'
    CHECK (sede_type IN ('principal', 'area_metropolitana', 'distrito', 'otro'));

-- 4. ACTUALIZAR SEDES EXISTENTES Y AGREGAR LAS REALES
-- Borrar sedes placeholder que ya no aplican
DELETE FROM public.campuses
  WHERE name IN ('Sede Norte (Barranquilla)', 'Sede Sur (Barranquilla)');

-- Insertar / actualizar las 6 sedes reales del Instituto Bíblico
INSERT INTO public.campuses (name, city, address, sede_type) VALUES
  ('Sede Principal', 'Barranquilla', 'Barranquilla, Colombia', 'principal'),
  ('Sede 2 — Área Metropolitana', 'Área Metropolitana', 'Área Metropolitana de Barranquilla', 'area_metropolitana'),
  ('Distrito 6', 'Barranquilla', 'Distrito 6, Barranquilla', 'distrito'),
  ('Distrito 9', 'Barranquilla', 'Distrito 9, Barranquilla', 'distrito'),
  ('Distrito 10', 'Barranquilla', 'Distrito 10, Barranquilla', 'distrito'),
  ('Distrito 11', 'Barranquilla', 'Distrito 11, Barranquilla', 'distrito')
ON CONFLICT (name) DO UPDATE
  SET city = EXCLUDED.city,
      address = EXCLUDED.address,
      sede_type = EXCLUDED.sede_type;

-- 5. TABLA: student_absences (Fallas de Asistencia)
CREATE TABLE IF NOT EXISTS public.student_absences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  recorded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  notes text,
  absence_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, subject_id, absence_date)
);

CREATE INDEX IF NOT EXISTS idx_absences_user_subject ON public.student_absences(user_id, subject_id);

-- Trigger: si un estudiante alcanza 3+ fallas en un módulo → reprobado automáticamente
CREATE OR REPLACE FUNCTION public.check_absence_limit()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  absence_count integer;
BEGIN
  SELECT COUNT(*) INTO absence_count
  FROM public.student_absences
  WHERE user_id = NEW.user_id AND subject_id = NEW.subject_id;

  IF absence_count >= 3 THEN
    UPDATE public.enrollments
      SET academic_status = 'reprobada'
    WHERE user_id = NEW.user_id AND subject_id = NEW.subject_id;
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS absences_check_limit ON public.student_absences;
CREATE TRIGGER absences_check_limit
  AFTER INSERT ON public.student_absences
  FOR EACH ROW EXECUTE FUNCTION public.check_absence_limit();

-- 6. TABLA: complaints (Quejas y Reclamos)
CREATE TABLE IF NOT EXISTS public.complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL DEFAULT 'general'
    CHECK (category IN ('academica', 'administrativa', 'financiera', 'convivencia', 'general')),
  status text NOT NULL DEFAULT 'pendiente'
    CHECK (status IN ('pendiente', 'en_revision', 'resuelta', 'cerrada')),
  admin_response text,
  responded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  responded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_complaints_user ON public.complaints(user_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON public.complaints(status);

DROP TRIGGER IF EXISTS complaints_updated ON public.complaints;
CREATE TRIGGER complaints_updated BEFORE UPDATE ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 7. TABLA: library_resources (Biblioteca)
CREATE TABLE IF NOT EXISTS public.library_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  category text NOT NULL DEFAULT 'general'
    CHECK (category IN ('biblia', 'teologia', 'ministerio', 'documentos', 'formularios', 'general')),
  file_url text,
  external_url text,
  resource_type text NOT NULL DEFAULT 'documento'
    CHECK (resource_type IN ('documento', 'video', 'enlace', 'formulario')),
  program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL,
  is_public boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS library_updated ON public.library_resources;
CREATE TRIGGER library_updated BEFORE UPDATE ON public.library_resources
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 8. RLS POLÍTICAS

-- student_absences
ALTER TABLE public.student_absences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "students view own absences" ON public.student_absences;
CREATE POLICY "students view own absences" ON public.student_absences
  FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'secretary'));

DROP POLICY IF EXISTS "admins manage absences" ON public.student_absences;
CREATE POLICY "admins manage absences" ON public.student_absences
  FOR ALL USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'secretary'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'secretary'));

-- complaints
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "students manage own complaints" ON public.complaints;
CREATE POLICY "students manage own complaints" ON public.complaints
  FOR ALL USING (
    auth.uid() = user_id 
    OR public.has_role(auth.uid(), 'admin') 
    OR (public.has_role(auth.uid(), 'academic') AND category IN ('academica', 'convivencia'))
    OR (public.has_role(auth.uid(), 'finance') AND category = 'financiera')
    OR (public.has_role(auth.uid(), 'secretary') AND category IN ('administrativa', 'general'))
  )
  WITH CHECK (
    auth.uid() = user_id 
    OR public.has_role(auth.uid(), 'admin') 
    OR (public.has_role(auth.uid(), 'academic') AND category IN ('academica', 'convivencia'))
    OR (public.has_role(auth.uid(), 'finance') AND category = 'financiera')
    OR (public.has_role(auth.uid(), 'secretary') AND category IN ('administrativa', 'general'))
  );

-- library_resources
ALTER TABLE public.library_resources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "library readable by authenticated" ON public.library_resources;
CREATE POLICY "library readable by authenticated" ON public.library_resources
  FOR SELECT USING (is_public = true OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admins manage library" ON public.library_resources;
CREATE POLICY "admins manage library" ON public.library_resources
  FOR ALL USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'secretary'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'secretary'));

-- Actualizar política de campuses para que director también pueda gestionar
DROP POLICY IF EXISTS "admins manage campuses" ON public.campuses;
CREATE POLICY "admins manage campuses" ON public.campuses
  FOR ALL USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 9. ACTUALIZAR PRECIO DE PROGRAMAS POR DEFECTO
UPDATE public.programs SET price = 120000 WHERE slug = 'teologia-basica';
UPDATE public.programs SET price = 150000 WHERE slug = 'ministerial';
UPDATE public.programs SET price = 190000 WHERE slug = 'profundizacion';

-- 10. SEED de recursos de biblioteca por defecto
INSERT INTO public.library_resources (title, description, category, resource_type, is_public) VALUES
  ('Reglamento Estudiantil IBL', 'Normas y reglamento interno del Instituto Bíblico Latinoamericano.', 'documentos', 'documento', true),
  ('Formulario de Solicitud de Certificados', 'Formulario oficial para solicitar certificados de estudio.', 'formularios', 'formulario', true),
  ('Calendario Académico', 'Fechas importantes del ciclo académico.', 'documentos', 'documento', true)
ON CONFLICT DO NOTHING;

-- ====================================================================
-- FIN DE MIGRACIÓN
-- Ejecutar completo en Supabase SQL Editor → Run
-- ====================================================================
