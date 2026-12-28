
-- 1. ROLES
CREATE TYPE public.app_role AS ENUM ('admin', 'tutor', 'student');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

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

-- Policies user_roles
CREATE POLICY "users read own roles" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins manage roles" ON public.user_roles
  FOR ALL USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 2. Auto-asignar rol student al registrarse
CREATE OR REPLACE FUNCTION public.assign_default_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student')
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_role ON auth.users;
CREATE TRIGGER on_auth_user_created_role
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.assign_default_role();

-- 3. Tutor en materias
ALTER TABLE public.subjects ADD COLUMN tutor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.subjects ADD COLUMN module_month integer; -- mes/módulo dentro del programa (1..n)

-- 4. Permitir que admins y tutores vean perfiles
DROP POLICY IF EXISTS "own profile select" ON public.profiles;
CREATE POLICY "own profile select" ON public.profiles
  FOR SELECT USING (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'tutor')
  );

DROP POLICY IF EXISTS "own profile update" ON public.profiles;
CREATE POLICY "own profile update" ON public.profiles
  FOR UPDATE USING (
    auth.uid() = user_id OR public.has_role(auth.uid(), 'admin')
  );

CREATE POLICY "admins insert profiles" ON public.profiles
  FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin') OR auth.uid() = user_id);

-- 5. Enrollments: admin gestiona todo, tutor lee/actualiza notas de sus materias
DROP POLICY IF EXISTS "own enrollments select" ON public.enrollments;
CREATE POLICY "enrollments select" ON public.enrollments
  FOR SELECT USING (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin')
    OR EXISTS (
      SELECT 1 FROM public.subjects s
      WHERE s.id = enrollments.subject_id AND s.tutor_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "own enrollments update" ON public.enrollments;
CREATE POLICY "enrollments update" ON public.enrollments
  FOR UPDATE USING (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin')
    OR EXISTS (
      SELECT 1 FROM public.subjects s
      WHERE s.id = enrollments.subject_id AND s.tutor_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "own enrollments insert" ON public.enrollments;
CREATE POLICY "enrollments insert" ON public.enrollments
  FOR INSERT WITH CHECK (
    auth.uid() = user_id OR public.has_role(auth.uid(), 'admin')
  );

CREATE POLICY "admins delete enrollments" ON public.enrollments
  FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

-- 6. Pagos: admin ve todo
DROP POLICY IF EXISTS "own payments select" ON public.payments;
CREATE POLICY "payments select" ON public.payments
  FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "own payments insert" ON public.payments;
CREATE POLICY "payments insert" ON public.payments
  FOR INSERT WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- 7. Subjects: admin/tutor pueden gestionar contenidos (unidades)
CREATE POLICY "admins manage subjects" ON public.subjects
  FOR ALL USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "tutors update own subjects" ON public.subjects
  FOR UPDATE USING (tutor_id = auth.uid());

-- 8. Subject units: admin y tutor de la materia pueden gestionar
CREATE POLICY "admins manage units" ON public.subject_units
  FOR ALL USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "tutors manage own units" ON public.subject_units
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.subjects s WHERE s.id = subject_units.subject_id AND s.tutor_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.subjects s WHERE s.id = subject_units.subject_id AND s.tutor_id = auth.uid())
  );

-- 9. Programs: admin gestiona
CREATE POLICY "admins manage programs" ON public.programs
  FOR ALL USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 10. Asignar module_month según sort_order (un módulo por mes)
UPDATE public.subjects SET module_month = sort_order WHERE module_month IS NULL;
