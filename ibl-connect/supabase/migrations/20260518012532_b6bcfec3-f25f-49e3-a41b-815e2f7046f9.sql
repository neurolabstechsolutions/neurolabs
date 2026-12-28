
ALTER TABLE public.subjects
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS objectives text,
  ADD COLUMN IF NOT EXISTS credits integer NOT NULL DEFAULT 3,
  ADD COLUMN IF NOT EXISTS weekly_hours integer NOT NULL DEFAULT 4;

CREATE TABLE IF NOT EXISTS public.subject_units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  title text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_subject_units_subject ON public.subject_units(subject_id, sort_order);

ALTER TABLE public.subject_units ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "subject_units readable by all" ON public.subject_units;
CREATE POLICY "subject_units readable by all"
ON public.subject_units FOR SELECT
USING (true);

-- Seed default description + 4 units for every subject that has no units yet
DO $$
DECLARE
  s RECORD;
BEGIN
  FOR s IN SELECT id, name FROM public.subjects LOOP
    UPDATE public.subjects
      SET description = COALESCE(description,
            'Estudio sistemático de ' || s.name || ' con un enfoque bíblico, teológico y práctico para la formación ministerial.'),
          objectives = COALESCE(objectives,
            'Al finalizar la materia el estudiante comprenderá los fundamentos de ' || s.name ||
            ', aplicará los principios estudiados a la vida cristiana y desarrollará criterio teológico para su ministerio.')
    WHERE id = s.id;

    IF NOT EXISTS (SELECT 1 FROM public.subject_units WHERE subject_id = s.id) THEN
      INSERT INTO public.subject_units (subject_id, sort_order, title, description) VALUES
        (s.id, 1, 'Unidad 1 — Introducción y fundamentos',
          'Marco general, definiciones clave, importancia para la formación ministerial y bibliografía base.'),
        (s.id, 2, 'Unidad 2 — Bases bíblicas y teológicas',
          'Análisis de los textos bíblicos relevantes, principios doctrinales y desarrollo histórico del tema.'),
        (s.id, 3, 'Unidad 3 — Aplicación práctica',
          'Estudios de caso, ejercicios de aplicación y discusión guiada sobre el contexto ministerial actual.'),
        (s.id, 4, 'Unidad 4 — Proyecto integrador y evaluación final',
          'Trabajo final, presentación oral y evaluación escrita que integra los contenidos del semestre.');
    END IF;
  END LOOP;
END $$;
