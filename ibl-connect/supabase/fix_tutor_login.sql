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
  -- 1. Create the user in auth.users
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
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object(
      'full_name',            _full_name,
      'campus_id',            _campus_id,
      'phone',                _phone,
      'address',              _address,
      'verification_status',  'aprobado'
    ),
    now(),
    now()
  )
  RETURNING id INTO new_user_id;

  -- 1.5 Create the identity in auth.identities to prevent GoTrue from crashing on login
  INSERT INTO auth.identities (
    id,
    user_id,
    provider_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  )
  VALUES (
    gen_random_uuid(),
    new_user_id,
    new_user_id::text,
    jsonb_build_object('sub', new_user_id, 'email', _email),
    'email',
    now(),
    now(),
    now()
  );

  -- 2. Update the profile created automatically by the handle_new_user trigger
  UPDATE public.profiles
  SET
    verification_status = 'aprobado'
  WHERE user_id = new_user_id;

  -- 3. Assign the 'tutor' role in user_roles
  INSERT INTO public.user_roles (user_id, role)
  VALUES (new_user_id, 'tutor')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN new_user_id;
END;
$$;
