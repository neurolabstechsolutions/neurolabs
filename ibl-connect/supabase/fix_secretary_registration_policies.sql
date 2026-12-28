-- ====================================================================
-- PERMISOS PARA QUE LA SECRETARÍA PUEDA REGISTRAR ESTUDIANTES
-- ====================================================================

-- 1. Permitir a la secretaria ACTUALIZAR los perfiles de otros
DROP POLICY IF EXISTS "own profile update" ON public.profiles;
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE USING (
  auth.uid() = user_id OR 
  public.has_role(auth.uid(), 'admin') OR 
  public.has_role(auth.uid(), 'secretary')
);

-- 2. Permitir a la secretaria INSERTAR matrículas (enrollments)
DROP POLICY IF EXISTS "enrollments insert" ON public.enrollments;
CREATE POLICY "enrollments insert" ON public.enrollments FOR INSERT WITH CHECK (
  auth.uid() = user_id OR 
  public.has_role(auth.uid(), 'admin') OR 
  public.has_role(auth.uid(), 'secretary')
);

-- 3. Permitir a la secretaria ACTUALIZAR matrículas (enrollments) - Por si acaso
DROP POLICY IF EXISTS "enrollments update" ON public.enrollments;
CREATE POLICY "enrollments update" ON public.enrollments FOR UPDATE USING (
  public.has_role(auth.uid(), 'admin') OR 
  public.has_role(auth.uid(), 'secretary')
);

-- 4. Permitir a la secretaria INSERTAR/ACTUALIZAR pagos (payments)
DROP POLICY IF EXISTS "payments insert" ON public.payments;
CREATE POLICY "payments insert" ON public.payments FOR INSERT WITH CHECK (
  public.has_role(auth.uid(), 'admin') OR 
  public.has_role(auth.uid(), 'secretary')
);

DROP POLICY IF EXISTS "payments update" ON public.payments;
CREATE POLICY "payments update" ON public.payments FOR UPDATE USING (
  public.has_role(auth.uid(), 'admin') OR 
  public.has_role(auth.uid(), 'secretary')
);
