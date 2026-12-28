-- ====================================================================
-- CORRECCIÓN CRÍTICA: Agregar auth.identities a funciones de creación
-- ====================================================================
-- PROBLEMA: Las funciones create_tutor_account y create_student_account
-- insertan en auth.users pero NO en auth.identities.
-- Esto hace que GoTrue no pueda autenticar al usuario y devuelve el error:
--   "Database error querying schema"
-- SOLUCIÓN: Reemplazar ambas funciones con versiones que incluyen
-- la inserción en auth.identities.
-- ====================================================================

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. FUNCIÓN CORREGIDA: create_tutor_account
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.create_tutor_account(
  _email text,
  _password text,
  _full_name text,
  _campus_id uuid,
  _phone text DEFAULT NULL,
  _address text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_user_id uuid;
BEGIN
  new_user_id := gen_random_uuid();

  -- 1. Create user in auth.users
  INSERT INTO auth.users (
    instance_id, id, aud, role, email,
    encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    new_user_id,
    'authenticated',
    'authenticated',
    _email,
    extensions.crypt(_password, extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object(
      'full_name',           _full_name,
      'campus_id',           _campus_id,
      'phone',               _phone,
      'address',             _address,
      'verification_status', 'aprobado'
    ),
    now(), now()
  );

  -- 2. *** CRUCIAL: Create identity record so GoTrue can log the user in ***
  INSERT INTO auth.identities (
    id, user_id, provider_id, identity_data,
    provider, last_sign_in_at, created_at, updated_at
  ) VALUES (
    gen_random_uuid(),
    new_user_id,
    new_user_id::text,
    jsonb_build_object('sub', new_user_id::text, 'email', _email),
    'email',
    now(), now(), now()
  );

  -- 3. Update the profile created by handle_new_user trigger
  UPDATE public.profiles
  SET verification_status = 'aprobado'
  WHERE user_id = new_user_id;

  -- 4. Assign 'tutor' role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (new_user_id, 'tutor')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN new_user_id;
END;
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. FUNCIÓN CORREGIDA: create_student_account
-- ─────────────────────────────────────────────────────────────────────────────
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
SET search_path = public
AS $$
DECLARE
  new_user_id uuid;
BEGIN
  new_user_id := gen_random_uuid();

  -- 1. Create user in auth.users
  INSERT INTO auth.users (
    instance_id, id, aud, role, email,
    encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    new_user_id,
    'authenticated',
    'authenticated',
    _email,
    extensions.crypt(_password, extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object(
      'full_name',           _full_name,
      'program_id',          _program_id,
      'campus_id',           _campus_id,
      'phone',               _phone,
      'address',             _address,
      'verification_status', 'aprobado'
    ),
    now(), now()
  );

  -- 2. *** CRUCIAL: Create identity record so GoTrue can log the user in ***
  INSERT INTO auth.identities (
    id, user_id, provider_id, identity_data,
    provider, last_sign_in_at, created_at, updated_at
  ) VALUES (
    gen_random_uuid(),
    new_user_id,
    new_user_id::text,
    jsonb_build_object('sub', new_user_id::text, 'email', _email),
    'email',
    now(), now(), now()
  );

  -- 3. Update profile created by handle_new_user trigger
  UPDATE public.profiles
  SET
    verification_status = 'aprobado',
    has_cedula          = _has_cedula,
    has_foto            = _has_foto,
    has_diploma         = _has_diploma,
    has_carta_pastoral  = _has_carta_pastoral
  WHERE user_id = new_user_id;

  -- 4. Assign 'student' role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (new_user_id, 'student')
  ON CONFLICT (user_id, role) DO NOTHING;

  -- 5. Pre-enroll in all subjects of the assigned program
  INSERT INTO public.enrollments (user_id, subject_id, academic_status, payment_status)
  SELECT new_user_id, s.id, 'pendiente', 'pendiente'
  FROM public.subjects s
  WHERE s.program_id = _program_id
  ON CONFLICT (user_id, subject_id) DO NOTHING;

  RETURN new_user_id;
END;
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. REPARAR CUENTAS YA CREADAS SIN IDENTIDAD (sin esta fila no pueden login)
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
SELECT
  gen_random_uuid(),
  u.id,
  u.id::text,
  jsonb_build_object('sub', u.id::text, 'email', u.email),
  'email',
  now(), now(), now()
FROM auth.users u
WHERE NOT EXISTS (
  SELECT 1 FROM auth.identities i WHERE i.user_id = u.id
);

SELECT 'Corrección aplicada. Identidades creadas para: ' || COUNT(*) || ' usuarios.' AS resultado
FROM auth.identities;
