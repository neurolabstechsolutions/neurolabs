-- ============================================================
-- PASO 1: Reparar cuentas de tutores/estudiantes ya creados
-- (Este INSERT repara todos los usuarios que no pueden entrar)
-- ============================================================
INSERT INTO auth.identities (
  id, user_id, provider_id,
  identity_data, provider,
  last_sign_in_at, created_at, updated_at
)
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

-- ============================================================
-- PASO 2: Reemplazar función create_tutor_account (con el fix)
-- ============================================================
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

  INSERT INTO auth.users (
    instance_id, id, aud, role, email,
    encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at
  ) VALUES (
    '00000000-0000-0000-0000-000000000000', new_user_id,
    'authenticated', 'authenticated', _email,
    extensions.crypt(_password, extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object(
      'full_name', _full_name, 'campus_id', _campus_id,
      'phone', _phone, 'address', _address, 'verification_status', 'aprobado'
    ),
    now(), now()
  );

  -- *** LA LINEA QUE FALTABA ***
  INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  VALUES (gen_random_uuid(), new_user_id, new_user_id::text,
    jsonb_build_object('sub', new_user_id::text, 'email', _email),
    'email', now(), now(), now());

  UPDATE public.profiles SET verification_status = 'aprobado' WHERE user_id = new_user_id;

  INSERT INTO public.user_roles (user_id, role) VALUES (new_user_id, 'tutor')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN new_user_id;
END;
$$;

-- ============================================================
-- PASO 3: Reemplazar función create_student_account (con el fix)
-- ============================================================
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

  INSERT INTO auth.users (
    instance_id, id, aud, role, email,
    encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at
  ) VALUES (
    '00000000-0000-0000-0000-000000000000', new_user_id,
    'authenticated', 'authenticated', _email,
    extensions.crypt(_password, extensions.gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object(
      'full_name', _full_name, 'program_id', _program_id, 'campus_id', _campus_id,
      'phone', _phone, 'address', _address, 'verification_status', 'aprobado'
    ),
    now(), now()
  );

  -- *** LA LINEA QUE FALTABA ***
  INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  VALUES (gen_random_uuid(), new_user_id, new_user_id::text,
    jsonb_build_object('sub', new_user_id::text, 'email', _email),
    'email', now(), now(), now());

  UPDATE public.profiles
  SET verification_status = 'aprobado', has_cedula = _has_cedula,
      has_foto = _has_foto, has_diploma = _has_diploma,
      has_carta_pastoral = _has_carta_pastoral
  WHERE user_id = new_user_id;

  INSERT INTO public.user_roles (user_id, role) VALUES (new_user_id, 'student')
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.enrollments (user_id, subject_id, academic_status, payment_status)
  SELECT new_user_id, s.id, 'pendiente', 'pendiente'
  FROM public.subjects s WHERE s.program_id = _program_id
  ON CONFLICT (user_id, subject_id) DO NOTHING;

  RETURN new_user_id;
END;
$$;

-- Verificación final
SELECT 'Usuarios sin identidad (debería ser 0):' AS check, COUNT(*) AS total
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM auth.identities i WHERE i.user_id = u.id);
