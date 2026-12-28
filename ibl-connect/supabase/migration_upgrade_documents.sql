-- ====================================================================
-- MIGRATE DATABASE: VERIFICATION FLOW, DOCUMENTS, PHONE & ADDRESS
-- Execute this script in your Supabase SQL Editor
-- ====================================================================

-- 1. Create verification status enum if it does not exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'verification_status') THEN
        CREATE TYPE public.verification_status AS ENUM ('pendiente', 'aprobado', 'rechazado');
    END IF;
END $$;

-- 2. Add columns to public.profiles
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS verification_status public.verification_status NOT NULL DEFAULT 'pendiente',
  ADD COLUMN IF NOT EXISTS has_cedula boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS has_foto boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS has_diploma boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS has_carta_pastoral boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS doc_cedula_url text,
  ADD COLUMN IF NOT EXISTS doc_foto_url text,
  ADD COLUMN IF NOT EXISTS doc_diploma_url text,
  ADD COLUMN IF NOT EXISTS doc_carta_url text;

-- 3. Update the handle_new_user trigger function to capture phone & address
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER 
LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = public 
AS $$
BEGIN
  INSERT INTO public.profiles (
    user_id, 
    full_name, 
    program_id, 
    campus_id,
    phone,
    address,
    verification_status,
    has_cedula,
    has_foto,
    has_diploma,
    has_carta_pastoral
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NULLIF(NEW.raw_user_meta_data->>'program_id', '')::uuid,
    NULLIF(NEW.raw_user_meta_data->>'campus_id', '')::uuid,
    NEW.raw_user_meta_data->>'phone',
    NEW.raw_user_meta_data->>'address',
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'verification_status', '')::public.verification_status, 'pendiente'),
    COALESCE((NEW.raw_user_meta_data->>'has_cedula')::boolean, false),
    COALESCE((NEW.raw_user_meta_data->>'has_foto')::boolean, false),
    COALESCE((NEW.raw_user_meta_data->>'has_diploma')::boolean, false),
    COALESCE((NEW.raw_user_meta_data->>'has_carta_pastoral')::boolean, false)
  );
  RETURN NEW;
END; 
$$;

-- 4. Enable pgcrypto extension in Supabase for secure password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- 5. Secure RPC function to allow Secretary to directly register a student
-- without getting signed out from the frontend session.
CREATE OR REPLACE FUNCTION public.create_student_account(
  _email text,
  _password text,
  _full_name text,
  _program_id uuid,
  _campus_id uuid,
  _phone text,
  _address text,
  _has_cedula boolean,
  _has_foto boolean,
  _has_diploma boolean,
  _has_carta_pastoral boolean
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_user_id uuid;
BEGIN
  -- Insert directly into auth.users (Supabase Auth table)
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
      'full_name', _full_name,
      'program_id', _program_id,
      'campus_id', _campus_id,
      'phone', _phone,
      'address', _address,
      'role', 'student',
      'verification_status', 'aprobado'
    ),
    now(),
    now()
  )
  RETURNING id INTO new_user_id;

  -- Update profiles with specific verification checks after the auth trigger created it
  UPDATE public.profiles
  SET 
    verification_status = 'aprobado',
    has_cedula = _has_cedula,
    has_foto = _has_foto,
    has_diploma = _has_diploma,
    has_carta_pastoral = _has_carta_pastoral
  WHERE user_id = new_user_id;

  RETURN new_user_id;
END;
$$;
