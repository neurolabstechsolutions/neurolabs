-- ====================================================================
-- CORRECCIÓN DEFINITIVA: Eliminar recursión infinita en user_roles
-- ====================================================================
-- CAUSA: La política SELECT de user_roles llama a has_role()
--        que vuelve a leer user_roles → bucle infinito → crash.
-- SOLUCIÓN: La política SELECT de user_roles solo usa auth.uid() = user_id
--           (sin llamar a has_role).
-- ====================================================================

-- 1. CORREGIR LA POLÍTICA SELECT DE user_roles (la que causa el crash)
DROP POLICY IF EXISTS "users read own roles" ON public.user_roles;
CREATE POLICY "users read own roles" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id);

-- 2. CORREGIR has_role para que use SECURITY DEFINER y bypass de RLS
--    Nota: role es tipo app_role (enum), necesita cast explícito
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role::public.app_role
  );
$$;

-- 3. Verificar que no hay recursión: esta query debe retornar resultados
SELECT 'OK: has_role funciona sin recursion' AS test, public.has_role(auth.uid(), 'admin') AS resultado;

