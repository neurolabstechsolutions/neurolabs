-- ====================================================================
-- SCRIPT DE ACTUALIZACIÓN RÁPIDA (LIVE MIGRATION UPGRADE)
-- Ejecuta este script en tu SQL Editor de Supabase si ya creaste las tablas anteriormente
-- ====================================================================

-- 1. AGREGAR NUEVOS ROLES AL ENUM EXISTENTE
-- Nota: En PostgreSQL, ALTER TYPE ADD VALUE no se puede ejecutar en bloques de transacciones (DO $$ ... $$).
-- Lo ejecutamos de forma directa. Si ya existen, fallará de forma segura o simplemente se agregará.
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'director';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'secretary';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'finance';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'academic';

-- 2. CREAR TABLA DE SEDES (CAMPUSES)
CREATE TABLE IF NOT EXISTS public.campuses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  city text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Habilitar RLS en Sedes
ALTER TABLE public.campuses ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS para Sedes
DROP POLICY IF EXISTS "campuses readable by all" ON public.campuses;
CREATE POLICY "campuses readable by all" ON public.campuses FOR SELECT USING (true);
DROP POLICY IF EXISTS "admins manage campuses" ON public.campuses;
CREATE POLICY "admins manage campuses" ON public.campuses FOR ALL USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 3. ACTUALIZAR TABLA DE PERFILES
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS campus_id uuid REFERENCES public.campuses(id) ON DELETE SET NULL;

-- 4. ACTUALIZAR TRIGGERS Y FUNCIONES PARA EL REGISTRO FLUIDO
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, program_id, campus_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NULLIF(NEW.raw_user_meta_data->>'program_id', '')::uuid,
    NULLIF(NEW.raw_user_meta_data->>'campus_id', '')::uuid
  );
  RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION public.assign_default_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  assigned_role public.app_role;
BEGIN
  assigned_role := COALESCE(NULLIF(NEW.raw_user_meta_data->>'role', '')::public.app_role, 'student');
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, assigned_role)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

-- 5. SEMBRAR SEDES INICIALES
INSERT INTO public.campuses (name, city) VALUES
  ('Sede Principal (Barranquilla)', 'Barranquilla'),
  ('Sede Norte (Barranquilla)', 'Barranquilla'),
  ('Sede Sur (Barranquilla)', 'Barranquilla')
ON CONFLICT (name) DO NOTHING;
