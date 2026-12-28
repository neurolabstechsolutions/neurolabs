
-- ENUMS
CREATE TYPE public.academic_status AS ENUM ('pendiente','cursando','aprobada','reprobada');
CREATE TYPE public.payment_status AS ENUM ('pendiente','pagado');
CREATE TYPE public.payment_method AS ENUM ('efectivo','transferencia','tarjeta','paypal','zelle','otro');

-- updated_at helper
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- PROGRAMS
CREATE TABLE public.programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "programs readable by all" ON public.programs FOR SELECT USING (true);

-- SUBJECTS
CREATE TABLE public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
  code text NOT NULL,
  name text NOT NULL,
  unit_price numeric(10,2) NOT NULL DEFAULT 50.00,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(program_id, code)
);
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "subjects readable by all" ON public.subjects FOR SELECT USING (true);

-- PROFILES
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  program_id uuid REFERENCES public.programs(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile select" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE TRIGGER profiles_updated BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ENROLLMENTS (student x subject)
CREATE TABLE public.enrollments (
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
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own enrollments select" ON public.enrollments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own enrollments insert" ON public.enrollments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own enrollments update" ON public.enrollments FOR UPDATE USING (auth.uid() = user_id);
CREATE TRIGGER enrollments_updated BEFORE UPDATE ON public.enrollments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- PAYMENTS
CREATE TABLE public.payments (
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
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own payments select" ON public.payments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own payments insert" ON public.payments FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Trigger: create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email));
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger: when profile.program_id is set/changed, sync enrollments
CREATE OR REPLACE FUNCTION public.sync_enrollments_for_program()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.program_id IS NOT NULL AND (OLD.program_id IS DISTINCT FROM NEW.program_id) THEN
    INSERT INTO public.enrollments (user_id, subject_id)
    SELECT NEW.user_id, s.id
    FROM public.subjects s
    WHERE s.program_id = NEW.program_id
    ON CONFLICT (user_id, subject_id) DO NOTHING;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER profiles_sync_enrollments
  AFTER INSERT OR UPDATE OF program_id ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.sync_enrollments_for_program();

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
CREATE TRIGGER payments_mark_paid
  AFTER INSERT ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.mark_enrollment_paid();

-- SEED programs
INSERT INTO public.programs (slug, name, description) VALUES
  ('teologia-basica','Teología Básica','Fundamentos bíblicos y doctrinales.'),
  ('ministerial','Ministerial','Formación para el ministerio pastoral.'),
  ('profundizacion','Profundización','Estudios avanzados y especialización.');

-- SEED subjects: Teología Básica (18)
INSERT INTO public.subjects (program_id, code, name, sort_order, unit_price)
SELECT p.id, x.code, x.name, x.ord, 50.00
FROM public.programs p
JOIN (VALUES
  ('TB01','Pentateuco',1),('TB02','Libros Históricos',2),('TB03','Libros Poéticos',3),
  ('TB04','Profetas Mayores',4),('TB05','Profetas Menores',5),('TB06','Evangelios Sinópticos',6),
  ('TB07','Evangelio de Juan',7),('TB08','Hechos de los Apóstoles',8),('TB09','Epístolas Paulinas I',9),
  ('TB10','Epístolas Paulinas II',10),('TB11','Epístolas Generales',11),('TB12','Apocalipsis',12),
  ('TB13','Hermenéutica',13),('TB14','Doctrina Bíblica I',14),('TB15','Doctrina Bíblica II',15),
  ('TB16','Vida Cristiana',16),('TB17','Oración y Ayuno',17),('TB18','Discipulado',18)
) AS x(code,name,ord) ON p.slug = 'teologia-basica';

-- SEED subjects: Ministerial (16)
INSERT INTO public.subjects (program_id, code, name, sort_order, unit_price)
SELECT p.id, x.code, x.name, x.ord, 60.00
FROM public.programs p
JOIN (VALUES
  ('MN01','Homilética I',1),('MN02','Homilética II',2),('MN03','Liderazgo Cristiano',3),
  ('MN04','Teología Pastoral',4),('MN05','Consejería Bíblica',5),('MN06','Evangelismo',6),
  ('MN07','Misiones',7),('MN08','Plantación de Iglesias',8),('MN09','Administración Eclesiástica',9),
  ('MN10','Ética Ministerial',10),('MN11','Familia Cristiana',11),('MN12','Adoración',12),
  ('MN13','Educación Cristiana',13),('MN14','Apologética',14),('MN15','Historia de la Iglesia',15),
  ('MN16','Teología Sistemática',16)
) AS x(code,name,ord) ON p.slug = 'ministerial';

-- SEED subjects: Profundización (14)
INSERT INTO public.subjects (program_id, code, name, sort_order, unit_price)
SELECT p.id, x.code, x.name, x.ord, 75.00
FROM public.programs p
JOIN (VALUES
  ('PR01','Hebreo Bíblico I',1),('PR02','Hebreo Bíblico II',2),('PR03','Griego Bíblico I',3),
  ('PR04','Griego Bíblico II',4),('PR05','Exégesis del Antiguo Testamento',5),
  ('PR06','Exégesis del Nuevo Testamento',6),('PR07','Teología del Antiguo Testamento',7),
  ('PR08','Teología del Nuevo Testamento',8),('PR09','Escatología Avanzada',9),
  ('PR10','Pneumatología',10),('PR11','Cristología',11),('PR12','Soteriología',12),
  ('PR13','Eclesiología Avanzada',13),('PR14','Tesis Final',14)
) AS x(code,name,ord) ON p.slug = 'profundizacion';
