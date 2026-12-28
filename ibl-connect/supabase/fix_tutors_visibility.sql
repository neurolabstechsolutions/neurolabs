-- ====================================================================
-- CORRECCIÓN: Permitir a los administradores y secretarias ver a los docentes
-- ====================================================================
-- CAUSA: En el fix anterior restringimos demasiado la lectura de roles.
--        Si solo pueden leer su propio rol, la tabla de docentes aparece vacía.
-- SOLUCIÓN: Permitir lectura de roles a todos los usuarios autenticados.
-- ====================================================================

DROP POLICY IF EXISTS "users read own roles" ON public.user_roles;
DROP POLICY IF EXISTS "user_roles readable by all" ON public.user_roles;

CREATE POLICY "user_roles readable by all" ON public.user_roles
  FOR SELECT USING (true);
