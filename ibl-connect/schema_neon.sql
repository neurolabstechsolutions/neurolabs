-- =============================================================================
-- ESQUEMA OFICIAL POSTGRESQL (NEON) — IBL Connect (Instituto Bíblico Latinoamericano)
-- Consolidado desde ibl-connect/supabase/*.sql sin dependencias de Supabase Auth/RLS
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. ENUMS
-- -----------------------------------------------------------------------------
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
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'verification_status') THEN
    CREATE TYPE public.verification_status AS ENUM ('pendiente', 'aprobado', 'rechazado');
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 2. FUNCIÓN GENÉRICA updated_at
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END; $$;

-- -----------------------------------------------------------------------------
-- 3. IDENTIDAD Y ROLES (Reemplaza auth.users de Supabase)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  email_verified BOOLEAN NOT NULL DEFAULT true,
  token_version INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS users_updated ON public.users;
CREATE TRIGGER users_updated BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

-- -----------------------------------------------------------------------------
-- 4. CATÁLOGOS ACADÉMICOS Y BECAS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.campuses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL,
  address TEXT,
  sede_type TEXT NOT NULL DEFAULT 'otro'
    CHECK (sede_type IN ('principal', 'area_metropolitana', 'distrito', 'otro')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(12,2) NOT NULL DEFAULT 0,
  schedule_type TEXT NOT NULL DEFAULT 'diurna'
    CHECK (schedule_type IN ('diurna', 'nocturna', 'ambas')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.scholarships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  discount_percentage NUMERIC DEFAULT 0,
  discount_fixed NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id UUID NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  unit_price NUMERIC(10,2) NOT NULL DEFAULT 50.00,
  sort_order INT NOT NULL DEFAULT 0,
  description TEXT,
  objectives TEXT,
  credits INTEGER NOT NULL DEFAULT 3,
  weekly_hours INTEGER NOT NULL DEFAULT 4,
  tutor_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  module_month INTEGER,
  duration_months INTEGER NOT NULL DEFAULT 1
    CHECK (duration_months >= 1 AND duration_months <= 12),
  max_absences INTEGER NOT NULL DEFAULT 3,
  banner_url TEXT,
  announcement TEXT,
  announcement_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(program_id, code)
);

ALTER TABLE public.subjects
  ADD COLUMN IF NOT EXISTS banner_url TEXT,
  ADD COLUMN IF NOT EXISTS announcement TEXT,
  ADD COLUMN IF NOT EXISTS announcement_date TIMESTAMPTZ;

-- -----------------------------------------------------------------------------
-- 5. PERFILES, MATRÍCULAS Y PAGOS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  full_name TEXT,
  program_id UUID REFERENCES public.programs(id) ON DELETE SET NULL,
  campus_id UUID REFERENCES public.campuses(id) ON DELETE SET NULL,
  scholarship_id UUID REFERENCES public.scholarships(id) ON DELETE SET NULL,
  phone TEXT,
  address TEXT,
  verification_status public.verification_status NOT NULL DEFAULT 'pendiente',
  has_cedula BOOLEAN NOT NULL DEFAULT false,
  has_foto BOOLEAN NOT NULL DEFAULT false,
  has_diploma BOOLEAN NOT NULL DEFAULT false,
  has_carta_pastoral BOOLEAN NOT NULL DEFAULT false,
  doc_cedula_url TEXT,
  doc_foto_url TEXT,
  doc_diploma_url TEXT,
  doc_carta_url TEXT,
  avatar_url TEXT,
  signature_base64 TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS profiles_updated ON public.profiles;
CREATE TRIGGER profiles_updated BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  academic_status public.academic_status NOT NULL DEFAULT 'pendiente',
  payment_status public.payment_status NOT NULL DEFAULT 'pendiente',
  grade NUMERIC(4,2),
  last_accessed_at TIMESTAMPTZ,
  access_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, subject_id)
);

DROP TRIGGER IF EXISTS enrollments_updated ON public.enrollments;
CREATE TRIGGER enrollments_updated BEFORE UPDATE ON public.enrollments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.sync_enrollments_for_program()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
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

DROP TRIGGER IF EXISTS profiles_sync_enrollments ON public.profiles;
CREATE TRIGGER profiles_sync_enrollments
  AFTER INSERT OR UPDATE OF program_id ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.sync_enrollments_for_program();

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  concept TEXT NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  method public.payment_method NOT NULL DEFAULT 'transferencia',
  reference TEXT,
  status TEXT DEFAULT 'pending',
  paid_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 6. AULA VIRTUAL (LMS): UNIDADES, RECURSOS, ACTIVIDADES, ENTREGAS, TRACKING
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subject_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_subject_units_subject ON public.subject_units(subject_id, sort_order);

CREATE TABLE IF NOT EXISTS public.unit_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id UUID NOT NULL REFERENCES public.subject_units(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('document', 'video', 'link')),
  url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.unit_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id UUID NOT NULL REFERENCES public.subject_units(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  max_score NUMERIC(4,2) NOT NULL DEFAULT 5.00,
  due_date TIMESTAMPTZ,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.activity_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id UUID NOT NULL REFERENCES public.unit_activities(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  content TEXT,
  file_url TEXT,
  score NUMERIC(4,2),
  feedback TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  graded_at TIMESTAMPTZ,
  graded_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  UNIQUE(activity_id, user_id)
);

CREATE OR REPLACE FUNCTION public.calculate_enrollment_grade()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  _subject_id UUID;
  _avg_score NUMERIC(4,2);
  _new_status public.academic_status;
BEGIN
  IF (TG_OP = 'INSERT' AND NEW.score IS NOT NULL) OR
     (TG_OP = 'UPDATE' AND NEW.score IS DISTINCT FROM OLD.score) THEN
    SELECT u.subject_id INTO _subject_id
    FROM public.unit_activities a
    JOIN public.subject_units u ON u.id = a.unit_id
    WHERE a.id = NEW.activity_id;

    SELECT ROUND(AVG(s.score), 2) INTO _avg_score
    FROM public.activity_submissions s
    JOIN public.unit_activities a ON a.id = s.activity_id
    JOIN public.subject_units u ON u.id = a.unit_id
    WHERE s.user_id = NEW.user_id AND u.subject_id = _subject_id AND s.score IS NOT NULL;

    IF _avg_score >= 3.00 THEN
      _new_status := 'aprobada';
    ELSE
      _new_status := 'cursando';
    END IF;

    UPDATE public.enrollments
    SET grade = _avg_score,
        academic_status = CASE WHEN academic_status = 'aprobada' THEN 'aprobada' ELSE _new_status END,
        updated_at = now()
    WHERE user_id = NEW.user_id AND subject_id = _subject_id;
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS on_submission_graded ON public.activity_submissions;
CREATE TRIGGER on_submission_graded
  AFTER INSERT OR UPDATE OF score ON public.activity_submissions
  FOR EACH ROW EXECUTE FUNCTION public.calculate_enrollment_grade();

CREATE TABLE IF NOT EXISTS public.user_resource_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  resource_id UUID NOT NULL REFERENCES public.unit_resources(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, resource_id)
);

-- -----------------------------------------------------------------------------
-- 7. SESIONES EN VIVO, ASISTENCIA, HORARIOS, PEI, AUTOEVALUACIÓN, BIBLIOTECA
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.live_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE NOT NULL,
  tutor_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  room_name TEXT NOT NULL UNIQUE,
  scheduled_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.class_schedules (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE,
  program_id UUID REFERENCES public.programs(id) ON DELETE CASCADE,
  day_of_week VARCHAR(20) NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  meeting_url TEXT,
  recording_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.student_absences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  enrollment_id UUID REFERENCES public.enrollments(id) ON DELETE CASCADE,
  recorded_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  reason TEXT,
  notes TEXT,
  absence_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, subject_id, absence_date)
);
CREATE INDEX IF NOT EXISTS idx_absences_user_subject ON public.student_absences(user_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_absences_enrollment ON public.student_absences(enrollment_id);

CREATE TABLE IF NOT EXISTS public.attendance_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  live_session_id UUID REFERENCES public.live_sessions(id) ON DELETE SET NULL,
  session_date DATE NOT NULL DEFAULT CURRENT_DATE,
  title TEXT NOT NULL,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.attendance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.attendance_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'presente' CHECK (status IN ('presente', 'ausente', 'excusado')),
  notes TEXT,
  recorded_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(session_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_attendance_records_subject_user ON public.attendance_records(subject_id, user_id);

CREATE OR REPLACE FUNCTION public.check_absence_limit()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  absence_count INTEGER;
  max_abs INTEGER;
BEGIN
  SELECT COUNT(*) INTO absence_count
  FROM public.student_absences
  WHERE user_id = NEW.user_id AND subject_id = NEW.subject_id;

  SELECT max_absences INTO max_abs FROM public.subjects WHERE id = NEW.subject_id;
  IF max_abs IS NULL THEN max_abs := 3; END IF;

  IF absence_count >= max_abs THEN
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

CREATE OR REPLACE FUNCTION public.check_attendance_record_limit()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  absence_count INTEGER;
  max_abs INTEGER;
  enrollment_record UUID;
BEGIN
  IF NEW.status = 'ausente' THEN
    SELECT COUNT(*) INTO absence_count
    FROM public.attendance_records
    WHERE user_id = NEW.user_id AND subject_id = NEW.subject_id AND status = 'ausente';

    SELECT max_absences INTO max_abs FROM public.subjects WHERE id = NEW.subject_id;
    IF max_abs IS NULL THEN max_abs := 3; END IF;

    IF absence_count = max_abs THEN
      SELECT id INTO enrollment_record
      FROM public.enrollments
      WHERE user_id = NEW.user_id AND subject_id = NEW.subject_id;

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

CREATE TABLE IF NOT EXISTS public.pei_documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  version VARCHAR(50),
  file_url TEXT NOT NULL,
  uploaded_by UUID REFERENCES public.users(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.institutional_evaluations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.evaluation_responses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  evaluation_id UUID REFERENCES public.institutional_evaluations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  responses JSONB NOT NULL,
  comments TEXT,
  submitted_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(evaluation_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general'
    CHECK (category IN ('academica', 'administrativa', 'financiera', 'convivencia', 'general')),
  status TEXT NOT NULL DEFAULT 'pendiente'
    CHECK (status IN ('pendiente', 'en_revision', 'resuelta', 'cerrada')),
  admin_response TEXT,
  responded_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_complaints_user ON public.complaints(user_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON public.complaints(status);

DROP TRIGGER IF EXISTS complaints_updated ON public.complaints;
CREATE TRIGGER complaints_updated BEFORE UPDATE ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.library_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'general'
    CHECK (category IN ('biblia', 'teologia', 'ministerio', 'documentos', 'formularios', 'general')),
  file_url TEXT,
  external_url TEXT,
  resource_type TEXT NOT NULL DEFAULT 'documento'
    CHECK (resource_type IN ('documento', 'video', 'enlace', 'formulario')),
  program_id UUID REFERENCES public.programs(id) ON DELETE SET NULL,
  is_public BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS library_updated ON public.library_resources;
CREATE TRIGGER library_updated BEFORE UPDATE ON public.library_resources
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- -----------------------------------------------------------------------------
-- 8. CERTIFICADOS Y FOROS / GRUPOS DE ESTUDIO
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.certificate_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  requested_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('notas', 'estudios', 'convivencia')),
  status TEXT NOT NULL DEFAULT 'pending_academic' CHECK (status IN ('pending_academic', 'pending_director', 'issued', 'rejected')),
  academic_signature_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  director_signature_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  verification_code TEXT,
  file_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS certificate_requests_updated ON public.certificate_requests;
CREATE TRIGGER certificate_requests_updated BEFORE UPDATE ON public.certificate_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.subject_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.study_groups (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  created_by UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.study_group_members (
  group_id UUID NOT NULL REFERENCES public.study_groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (group_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.group_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES public.study_groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 8b. ALMACENAMIENTO DE ARCHIVOS EN NEON (Reemplaza temporalmente Supabase Storage)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stored_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket TEXT NOT NULL,
  path TEXT NOT NULL,
  content_type TEXT NOT NULL DEFAULT 'application/octet-stream',
  size_bytes INTEGER NOT NULL DEFAULT 0,
  data_base64 TEXT NOT NULL,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(bucket, path)
);
CREATE INDEX IF NOT EXISTS idx_stored_files_bucket_path ON public.stored_files(bucket, path);

-- -----------------------------------------------------------------------------
-- 9. SEMILLA INICIAL (SEDES REALES, PROGRAMAS, MATERIAS Y UNIDADES BASE)
-- -----------------------------------------------------------------------------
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

INSERT INTO public.programs (slug, name, description, price, schedule_type) VALUES
  ('teologia-basica', 'Teología Básica', 'Fundamentos bíblicos y doctrinales.', 120000, 'diurna'),
  ('ministerial', 'Ministerial', 'Formación para el ministerio pastoral.', 150000, 'diurna'),
  ('profundizacion', 'Profundización', 'Estudios avanzados y especialización.', 190000, 'diurna')
ON CONFLICT (slug) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      price = EXCLUDED.price;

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

UPDATE public.subjects SET module_month = sort_order WHERE module_month IS NULL;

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

INSERT INTO public.library_resources (title, description, category, resource_type, is_public)
SELECT x.title, x.description, x.category, x.resource_type, true
FROM (VALUES
  ('Reglamento Estudiantil IBL', 'Normas y reglamento interno del Instituto Bíblico Latinoamericano.', 'documentos', 'documento'),
  ('Formulario de Solicitud de Certificados', 'Formulario oficial para solicitar certificados de estudio.', 'formularios', 'formulario'),
  ('Calendario Académico', 'Fechas importantes del ciclo académico.', 'documentos', 'documento')
) AS x(title, description, category, resource_type)
WHERE NOT EXISTS (SELECT 1 FROM public.library_resources lr WHERE lr.title = x.title);
