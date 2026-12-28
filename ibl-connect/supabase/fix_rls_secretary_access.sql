-- ====================================================================
-- FIX: Políticas RLS para roles administrativos (secretary, finance, academic)
-- PROBLEMA: La secretaria no puede leer profiles ni user_roles → panel en blanco
-- SOLUCIÓN: Ampliar las políticas RLS para permitir acceso al staff administrativo
-- ====================================================================

-- Helper: Verificar si el usuario actual tiene algún rol administrativo
-- (admin, director, secretary, finance, academic, tutor)
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role IN ('admin', 'director', 'secretary', 'finance', 'academic', 'tutor')
  )
$$;

-- ============================================================
-- PROFILES: Permitir lectura al staff administrativo completo
-- ============================================================
DROP POLICY IF EXISTS "own profile select" ON public.profiles;
CREATE POLICY "own profile select" ON public.profiles
  FOR SELECT USING (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'director')
    OR public.has_role(auth.uid(), 'secretary')
    OR public.has_role(auth.uid(), 'finance')
    OR public.has_role(auth.uid(), 'academic')
    OR public.has_role(auth.uid(), 'tutor')
  );

-- Permitir que la secretaria actualice perfiles (datos de admisión)
DROP POLICY IF EXISTS "own profile update" ON public.profiles;
CREATE POLICY "own profile update" ON public.profiles
  FOR UPDATE USING (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'director')
    OR public.has_role(auth.uid(), 'secretary')
  );

-- ============================================================
-- USER_ROLES: Permitir que el staff vea todos los roles
-- (necesario para filtrar quiénes son estudiantes)
-- ============================================================
DROP POLICY IF EXISTS "users read own roles" ON public.user_roles;
CREATE POLICY "users read own roles" ON public.user_roles
  FOR SELECT USING (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'director')
    OR public.has_role(auth.uid(), 'secretary')
    OR public.has_role(auth.uid(), 'finance')
    OR public.has_role(auth.uid(), 'academic')
  );

-- Permitir que la secretaria inserte roles (para crear cuentas manuales)
DROP POLICY IF EXISTS "admins manage roles" ON public.user_roles;
CREATE POLICY "admins manage roles" ON public.user_roles
  FOR ALL USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'director')
    OR public.has_role(auth.uid(), 'secretary')
  ) WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'director')
    OR public.has_role(auth.uid(), 'secretary')
  );

-- ============================================================
-- ENROLLMENTS: Permitir que secretaria y finanzas los gestionen
-- ============================================================
DROP POLICY IF EXISTS "enrollments select" ON public.enrollments;
CREATE POLICY "enrollments select" ON public.enrollments
  FOR SELECT USING (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'director')
    OR public.has_role(auth.uid(), 'secretary')
    OR public.has_role(auth.uid(), 'finance')
    OR public.has_role(auth.uid(), 'academic')
    OR EXISTS (
      SELECT 1 FROM public.subjects s
      WHERE s.id = enrollments.subject_id AND s.tutor_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "enrollments update" ON public.enrollments;
CREATE POLICY "enrollments update" ON public.enrollments
  FOR UPDATE USING (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'director')
    OR public.has_role(auth.uid(), 'secretary')
    OR public.has_role(auth.uid(), 'academic')
    OR EXISTS (
      SELECT 1 FROM public.subjects s
      WHERE s.id = enrollments.subject_id AND s.tutor_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "enrollments insert" ON public.enrollments;
CREATE POLICY "enrollments insert" ON public.enrollments
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'director')
    OR public.has_role(auth.uid(), 'secretary')
  );

-- ============================================================
-- PAYMENTS: Permitir que finanzas y secretaria gestionen pagos
-- ============================================================
DROP POLICY IF EXISTS "payments select" ON public.payments;
CREATE POLICY "payments select" ON public.payments
  FOR SELECT USING (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'director')
    OR public.has_role(auth.uid(), 'secretary')
    OR public.has_role(auth.uid(), 'finance')
  );

DROP POLICY IF EXISTS "payments insert" ON public.payments;
CREATE POLICY "payments insert" ON public.payments
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'director')
    OR public.has_role(auth.uid(), 'secretary')
    OR public.has_role(auth.uid(), 'finance')
  );

-- ============================================================
-- Dar GRANT al rol de función is_staff para que sea accesible
-- ============================================================
REVOKE EXECUTE ON FUNCTION public.is_staff() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_staff() TO authenticated;

-- ============================================================
-- VERIFICACIÓN: Ver cuántos perfiles puede ver el staff
-- ============================================================
SELECT 'Políticas RLS actualizadas correctamente' AS resultado;
SELECT COUNT(*) AS total_profiles FROM public.profiles;
SELECT COUNT(*) AS total_user_roles FROM public.user_roles;
SELECT COUNT(*) AS estudiantes FROM public.user_roles WHERE role = 'student';
