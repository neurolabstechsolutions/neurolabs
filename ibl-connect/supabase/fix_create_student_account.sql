-- ====================================================================
-- FIX: create_student_account RPC
-- PROBLEMA: La función original NO insertaba en user_roles ni
--            sincronizaba los enrollments (materias) del programa.
-- SOLUCIÓN: Reemplaza la función con la versión corregida que:
--   1. Inserta el usuario en auth.users
--   2. Inserta su perfil completo en public.profiles
--   3. Asigna el rol 'student' en public.user_roles
--   4. Pre-matricula todas las materias del programa seleccionado
-- ====================================================================

CREATE OR REPLACE FUNCTION public.create_student_account(
  _email text,
  _password text,
  _full_name text,
  _program_id uuid,
  _campus_id uuid,
  _phone text DEFAULT NULL,
  _address text DEFAULT NULL,
  _has_cedula boolean DEFAULT false,
  _has_foto boolean DEFAULT false,
  _has_diploma boolean DEFAULT false,
  _has_carta_pastoral boolean DEFAULT false
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_user_id uuid;
BEGIN
  -- ----------------------------------------------------------------
  -- 1. Crear el usuario en auth.users directamente
  --    (sin cerrar la sesión del usuario activo en el frontend)
  -- ----------------------------------------------------------------
  INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at
  )
  VALUES (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    _email,
    extensions.crypt(_password, extensions.gen_salt('bf')),
    now(),  -- email confirmado instantáneamente (matrícula directa)
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object(
      'full_name',            _full_name,
      'program_id',           _program_id,
      'campus_id',            _campus_id,
      'phone',                _phone,
      'address',              _address,
      'verification_status',  'aprobado'
    ),
    now(),
    now()
  )
  RETURNING id INTO new_user_id;

  -- ----------------------------------------------------------------
  -- 2. Actualizar el perfil creado automáticamente por el trigger
  --    handle_new_user() con los datos de documentos y verificación
  -- ----------------------------------------------------------------
  UPDATE public.profiles
  SET
    verification_status = 'aprobado',
    has_cedula          = _has_cedula,
    has_foto            = _has_foto,
    has_diploma         = _has_diploma,
    has_carta_pastoral  = _has_carta_pastoral
  WHERE user_id = new_user_id;

  -- ----------------------------------------------------------------
  -- 3. CORRECCIÓN CRÍTICA: Asignar el rol 'student' en user_roles
  --    (el trigger assign_default_role NO se dispara en inserciones
  --    directas a auth.users, solo en signups normales)
  -- ----------------------------------------------------------------
  INSERT INTO public.user_roles (user_id, role)
  VALUES (new_user_id, 'student')
  ON CONFLICT (user_id, role) DO NOTHING;

  -- ----------------------------------------------------------------
  -- 4. CORRECCIÓN CRÍTICA: Pre-matricular todas las materias del 
  --    programa asignado en estado 'pendiente'
  --    (el trigger sync_enrollments_for_program tampoco se ejecuta
  --    automáticamente al insertar directo en auth.users)
  -- ----------------------------------------------------------------
  INSERT INTO public.enrollments (user_id, subject_id, academic_status, payment_status)
  SELECT
    new_user_id,
    s.id,
    'pendiente',
    'pendiente'
  FROM public.subjects s
  WHERE s.program_id = _program_id
  ON CONFLICT (user_id, subject_id) DO NOTHING;

  RETURN new_user_id;
END;
$$;

-- ====================================================================
-- REPARAR ESTUDIANTES REGISTRADOS CON LA VERSIÓN DEFECTUOSA ANTERIOR
-- Ejecuta esto para corregir cualquier cuenta que ya se haya creado
-- sin rol y sin materias.
-- ====================================================================

-- Insertar rol 'student' a perfiles que no lo tienen
INSERT INTO public.user_roles (user_id, role)
SELECT p.user_id, 'student'
FROM public.profiles p
WHERE p.verification_status IN ('pendiente', 'aprobado')
  AND NOT EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = p.user_id AND ur.role = 'student'
  )
ON CONFLICT (user_id, role) DO NOTHING;

-- Pre-matricular materias faltantes para perfiles con program_id asignado
INSERT INTO public.enrollments (user_id, subject_id, academic_status, payment_status)
SELECT
  p.user_id,
  s.id,
  'pendiente',
  'pendiente'
FROM public.profiles p
JOIN public.subjects s ON s.program_id = p.program_id
WHERE p.program_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.enrollments e
    WHERE e.user_id = p.user_id AND e.subject_id = s.id
  )
ON CONFLICT (user_id, subject_id) DO NOTHING;

-- Confirmación de corrección
SELECT 
  'Estudiantes con rol asignado' AS descripcion,
  COUNT(*) AS total
FROM public.user_roles 
WHERE role = 'student'
UNION ALL
SELECT 
  'Enrollments existentes' AS descripcion,
  COUNT(*) AS total
FROM public.enrollments;
