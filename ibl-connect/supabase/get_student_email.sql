-- ====================================================================
-- RPC: get_student_email
-- PROPÓSITO: Permite al admin recuperar el email real de un estudiante
--            desde auth.users (tabla protegida) de forma segura.
-- SEGURIDAD: Solo funciona si el llamador tiene rol 'admin' o 'secretary'.
-- ====================================================================

CREATE OR REPLACE FUNCTION public.get_student_email(_user_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _caller_id uuid;
  _email text;
BEGIN
  -- 1. Obtener el UID del llamador
  _caller_id := auth.uid();

  -- 2. Verificar que el llamador tiene rol 'admin' o 'secretary'
  IF NOT (
    public.has_role(_caller_id, 'admin') OR
    public.has_role(_caller_id, 'secretary')
  ) THEN
    RAISE EXCEPTION 'Acceso denegado: se requiere rol de administrador o secretaría.'
      USING ERRCODE = '42501'; -- insufficient_privilege
  END IF;

  -- 3. Obtener el email del estudiante desde auth.users
  SELECT email INTO _email
  FROM auth.users
  WHERE id = _user_id;

  RETURN _email;
END;
$$;

-- Revocar acceso de roles no deseados y solo dejar que authenticated llame
REVOKE EXECUTE ON FUNCTION public.get_student_email(uuid) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.get_student_email(uuid) TO authenticated;
