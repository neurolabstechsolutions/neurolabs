-- ====================================================================
-- CONSOLIDATED DATABASE SETUP FOR IBL-CONNECT (WITH CAMPUSES AND EXTENDED ROLES)
-- ====================================================================

-- 1. CLEANUP (Optional: Uncomment if you need a fresh start)
-- DROP TABLE IF EXISTS public.subject_units CASCADE;
-- DROP TABLE IF EXISTS public.user_roles CASCADE;
-- DROP TABLE IF EXISTS public.payments CASCADE;
-- DROP TABLE IF EXISTS public.enrollments CASCADE;
-- DROP TABLE IF EXISTS public.profiles CASCADE;
-- DROP TABLE IF EXISTS public.subjects CASCADE;
-- DROP TABLE IF EXISTS public.programs CASCADE;
-- DROP TABLE IF EXISTS public.campuses CASCADE;
-- DROP TYPE IF EXISTS public.academic_status CASCADE;
-- DROP TYPE IF EXISTS public.payment_status CASCADE;
-- DROP TYPE IF EXISTS public.payment_method CASCADE;
-- DROP TYPE IF EXISTS public.app_role CASCADE;

-- 2. CREATE CUSTOM ENUMS AND TYPES
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'academic_status') THEN
        CREATE TYPE public.academic_status AS ENUM ('pendiente', 'cursando', 'aprobada', 'reprobada');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status') THEN
        CREATE TYPE public.payment_status AS ENUM ('pendiente', 'pagado');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_method') THEN
        CREATE TYPE public.payment_method AS ENUM ('efectivo', 'transferencia', 'tarjeta', 'paypal', 'zelle', 'otro');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_role') THEN
        CREATE TYPE public.app_role AS ENUM ('admin', 'tutor', 'student', 'director', 'secretary', 'finance', 'academic');
    END IF;
END $$;

-- 3. CREATE COMMON FUNCTIONS
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN 
    NEW.updated_at = now(); 
    RETURN NEW; 
END; $$;

-- 4. CREATE TABLES

CREATE TABLE IF NOT EXISTS public.campuses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  city text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
  code text NOT NULL,
  name text NOT NULL,
  unit_price numeric(10,2) NOT NULL DEFAULT 50.00,
  sort_order int NOT NULL DEFAULT 0,
  description text,
  objectives text,
  credits integer NOT NULL DEFAULT 3,
  weekly_hours integer NOT NULL DEFAULT 4,
  tutor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  module_month integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(program_id, code)
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL,
  campus_id uuid REFERENCES public.campuses(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  academic_status public.academic_status NOT NULL DEFAULT 'pendiente',
  payment_status public.payment_status NOT NULL DEFAULT 'pendiente',
  grade numeric(4,2),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, subject_id)
);

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id uuid REFERENCES public.subjects(id) ON DELETE SET NULL,
  concept text NOT NULL,
  amount numeric(10,2) NOT NULL,
  method public.payment_method NOT NULL DEFAULT 'transferencia',
  reference text,
  paid_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

CREATE TABLE IF NOT EXISTS public.subject_units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  title text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- CREATE INDEXES
CREATE INDEX IF NOT EXISTS idx_subject_units_subject ON public.subject_units(subject_id, sort_order);

-- 5. FUNCTION & TRIGGER DEFINITIONS

-- Has Role Check Helper
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Trigger: create profile on signup (extracting program_id and campus_id dynamically)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, program_id, campus_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NULLIF(NEW.raw_user_meta_data->>'program_id', '')::uuid,
    NULLIF(NEW.raw_user_meta_data->>'campus_id', '')::uuid
  );
  RETURN NEW;
END; $$;

-- Trigger: Assign student role on signup (unless explicitly assigned admin metadata)
CREATE OR REPLACE FUNCTION public.assign_default_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  assigned_role public.app_role;
BEGIN
  assigned_role := COALESCE(NULLIF(NEW.raw_user_meta_data->>'role', '')::public.app_role, 'student');
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, assigned_role)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

-- Trigger: when profile.program_id is set/changed, sync enrollments
CREATE OR REPLACE FUNCTION public.sync_enrollments_for_program()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.program_id IS NOT NULL AND (OLD.program_id IS DISTINCT FROM NEW.program_id OR OLD.program_id IS NULL) THEN
    INSERT INTO public.enrollments (user_id, subject_id)
    SELECT NEW.user_id, s.id
    FROM public.subjects s
    WHERE s.program_id = NEW.program_id
    ON CONFLICT (user_id, subject_id) DO NOTHING;
  END IF;
  RETURN NEW;
END; $$;

-- Trigger: payment marks enrollment as paid
CREATE OR REPLACE FUNCTION public.mark_enrollment_paid()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.subject_id IS NOT NULL THEN
    UPDATE public.enrollments
    SET payment_status = 'pagado'
    WHERE user_id = NEW.user_id AND subject_id = NEW.subject_id;
  END IF;
  RETURN NEW;
END; $$;

-- 6. ATTACH TRIGGERS
DROP TRIGGER IF EXISTS profiles_updated ON public.profiles;
CREATE TRIGGER profiles_updated BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS enrollments_updated ON public.enrollments;
CREATE TRIGGER enrollments_updated BEFORE UPDATE ON public.enrollments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

DROP TRIGGER IF EXISTS on_auth_user_created_role ON auth.users;
CREATE TRIGGER on_auth_user_created_role
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.assign_default_role();

DROP TRIGGER IF EXISTS profiles_sync_enrollments ON public.profiles;
CREATE TRIGGER profiles_sync_enrollments
  AFTER INSERT OR UPDATE OF program_id ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.sync_enrollments_for_program();

DROP TRIGGER IF EXISTS payments_mark_paid ON public.payments;
CREATE TRIGGER payments_mark_paid
  AFTER INSERT ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.mark_enrollment_paid();

-- 7. ENABLE ROW LEVEL SECURITY (RLS)
ALTER TABLE public.campuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subject_units ENABLE ROW LEVEL SECURITY;

-- 8. DEFINE RLS POLICIES

-- Campuses Policies
DROP POLICY IF EXISTS "campuses readable by all" ON public.campuses;
CREATE POLICY "campuses readable by all" ON public.campuses FOR SELECT USING (true);
DROP POLICY IF EXISTS "admins manage campuses" ON public.campuses;
CREATE POLICY "admins manage campuses" ON public.campuses FOR ALL USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Programs Policies
DROP POLICY IF EXISTS "programs readable by all" ON public.programs;
CREATE POLICY "programs readable by all" ON public.programs FOR SELECT USING (true);
DROP POLICY IF EXISTS "admins manage programs" ON public.programs;
CREATE POLICY "admins manage programs" ON public.programs FOR ALL USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Subjects Policies
DROP POLICY IF EXISTS "subjects readable by all" ON public.subjects;
CREATE POLICY "subjects readable by all" ON public.subjects FOR SELECT USING (true);
DROP POLICY IF EXISTS "admins manage subjects" ON public.subjects;
CREATE POLICY "admins manage subjects" ON public.subjects FOR ALL USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "tutors update own subjects" ON public.subjects;
CREATE POLICY "tutors update own subjects" ON public.subjects FOR UPDATE USING (tutor_id = auth.uid());

-- Profiles Policies
DROP POLICY IF EXISTS "own profile select" ON public.profiles;
CREATE POLICY "own profile select" ON public.profiles FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'tutor'));
DROP POLICY IF EXISTS "own profile update" ON public.profiles;
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "admins insert profiles" ON public.profiles;
CREATE POLICY "admins insert profiles" ON public.profiles FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin') OR auth.uid() = user_id);

-- Enrollments Policies
DROP POLICY IF EXISTS "enrollments select" ON public.enrollments;
CREATE POLICY "enrollments select" ON public.enrollments FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.subjects s WHERE s.id = enrollments.subject_id AND s.tutor_id = auth.uid()));
DROP POLICY IF EXISTS "enrollments update" ON public.enrollments;
CREATE POLICY "enrollments update" ON public.enrollments FOR UPDATE USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.subjects s WHERE s.id = enrollments.subject_id AND s.tutor_id = auth.uid()));
DROP POLICY IF EXISTS "enrollments insert" ON public.enrollments;
CREATE POLICY "enrollments insert" ON public.enrollments FOR INSERT WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "admins delete enrollments" ON public.enrollments;
CREATE POLICY "admins delete enrollments" ON public.enrollments FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

-- Payments Policies
DROP POLICY IF EXISTS "payments select" ON public.payments;
CREATE POLICY "payments select" ON public.payments FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "payments insert" ON public.payments;
CREATE POLICY "payments insert" ON public.payments FOR INSERT WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- User Roles Policies
DROP POLICY IF EXISTS "users read own roles" ON public.user_roles;
CREATE POLICY "users read own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "admins manage roles" ON public.user_roles;
CREATE POLICY "admins manage roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Subject Units Policies
DROP POLICY IF EXISTS "subject_units readable by all" ON public.subject_units;
CREATE POLICY "subject_units readable by all" ON public.subject_units FOR SELECT USING (true);
DROP POLICY IF EXISTS "admins manage units" ON public.subject_units;
CREATE POLICY "admins manage units" ON public.subject_units FOR ALL USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "tutors manage own units" ON public.subject_units;
CREATE POLICY "tutors manage own units" ON public.subject_units FOR ALL USING (EXISTS (SELECT 1 FROM public.subjects s WHERE s.id = subject_units.subject_id AND s.tutor_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.subjects s WHERE s.id = subject_units.subject_id AND s.tutor_id = auth.uid()));

-- 9. SECURITY PRIVILEGE RESTRICTIONS
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.assign_default_role() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_enrollments_for_program() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.mark_enrollment_paid() FROM PUBLIC, anon, authenticated;

-- ====================================================================
-- 10. INSERT SEED DATA
-- ====================================================================

-- Seed Campuses
INSERT INTO public.campuses (name, city) VALUES
  ('Sede Principal (Barranquilla)', 'Barranquilla'),
  ('Sede Norte (Barranquilla)', 'Barranquilla'),
  ('Sede Sur (Barranquilla)', 'Barranquilla')
ON CONFLICT (name) DO NOTHING;

-- Seed Programs
INSERT INTO public.programs (slug, name, description) VALUES
  ('teologia-basica','Teología Básica','Fundamentos bíblicos y doctrinales.'),
  ('ministerial','Ministerial','Formación para el ministerio pastoral.'),
  ('profundizacion','Profundización','Estudios avanzados y especialización.')
ON CONFLICT (slug) DO UPDATE 
SET name = EXCLUDED.name, description = EXCLUDED.description;

-- Seed Subjects: Teología Básica (18 subjects)
INSERT INTO public.subjects (program_id, code, name, sort_order, unit_price)
SELECT p.id, x.code, x.name, x.ord, 120000.00
FROM public.programs p
JOIN (VALUES
  ('TB01','Pentateuco',1),('TB02','Libros Históricos',2),('TB03','Libros Poéticos',3),
  ('TB04','Profetas Mayores',4),('TB05','Profetas Menores',5),('TB06','Evangelios Sinópticos',6),
  ('TB07','Evangelio de Juan',7),('TB08','Hechos de los Apóstoles',8),('TB09','Epístolas Paulinas I',9),
  ('TB10','Epístolas Paulinas II',10),('TB11','Epístolas Generales',11),('TB12','Apocalipsis',12),
  ('TB13','Hermenéutica',13),('TB14','Doctrina Bíblica I',14),('TB15','Doctrina Bíblica II',15),
  ('TB16','Vida Cristiana',16),('TB17','Oración y Ayuno',17),('TB18','Discipulado',18)
) AS x(code,name,ord) ON p.slug = 'teologia-basica'
ON CONFLICT (program_id, code) DO UPDATE
SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, unit_price = EXCLUDED.unit_price;

-- Seed Subjects: Ministerial (16 subjects)
INSERT INTO public.subjects (program_id, code, name, sort_order, unit_price)
SELECT p.id, x.code, x.name, x.ord, 150000.00
FROM public.programs p
JOIN (VALUES
  ('MN01','Homilética I',1),('MN02','Homilética II',2),('MN03','Liderazgo Cristiano',3),
  ('MN04','Teología Pastoral',4),('MN05','Consejería Bíblica',5),('MN06','Evangelismo',6),
  ('MN07','Misiones',7),('MN08','Plantación de Iglesias',8),('MN09','Administración Eclesiástica',9),
  ('MN10','Ética Ministerial',10),('MN11','Familia Cristiana',11),('MN12','Adoración',12),
  ('MN13','Educación Cristiana',13),('MN14','Apologética',14),('MN15','Historia de la Iglesia',15),
  ('MN16','Teología Sistemática',16)
) AS x(code,name,ord) ON p.slug = 'ministerial'
ON CONFLICT (program_id, code) DO UPDATE
SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, unit_price = EXCLUDED.unit_price;

-- Seed Subjects: Profundización (14 subjects)
INSERT INTO public.subjects (program_id, code, name, sort_order, unit_price)
SELECT p.id, x.code, x.name, x.ord, 190000.00
FROM public.programs p
JOIN (VALUES
  ('PR01','Hebreo Bíblico I',1),('PR02','Hebreo Bíblico II',2),('PR03','Griego Bíblico I',3),
  ('PR04','Griego Bíblico II',4),('PR05','Exégesis del Antiguo Testamento',5),
  ('PR06','Exégesis del Nuevo Testamento',6),('PR07','Teología del Antiguo Testamento',7),
  ('PR08','Teología del Nuevo Testamento',8),('PR09','Escatología Avanzada',9),
  ('PR10','Pneumatología',10),('PR11','Cristología',11),('PR12','Soteriología',12),
  ('PR13','Eclesiología Avanzada',13),('PR14','Tesis Final',14)
) AS x(code,name,ord) ON p.slug = 'profundizacion'
ON CONFLICT (program_id, code) DO UPDATE
SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, unit_price = EXCLUDED.unit_price;

-- Sync module_month
UPDATE public.subjects SET module_month = sort_order WHERE module_month IS NULL;

-- Seed default descriptions and 4 units per subject (if they don't have them)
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
