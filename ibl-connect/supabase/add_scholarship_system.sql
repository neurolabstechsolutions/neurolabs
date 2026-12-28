-- =======================================================
-- SISTEMA DE BECAS Y DESCUENTOS - IBL Connect
-- Ejecutar en Supabase SQL Editor
-- =======================================================

-- 1. Agregar columna scholarship_type a la tabla profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS scholarship_type TEXT NOT NULL DEFAULT 'ninguno'
  CHECK (scholarship_type IN ('ninguno', 'media_beca', 'beca_completa', 'personalizado'));

-- 2. Agregar columna scholarship_discount para descuento personalizado (valor fijo en COP)
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS scholarship_discount NUMERIC NOT NULL DEFAULT 0;

-- 3. Actualizar la politica de UPDATE en profiles para que finance pueda actualizar
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Admin can update profiles" ON profiles;
DROP POLICY IF EXISTS "Admin and secretary can update profiles" ON profiles;

CREATE POLICY "Admin and staff can update profiles" ON profiles
FOR UPDATE USING (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('admin', 'finance', 'academic')
  )
);

-- 4. Permiso para que Finance actualice subjects (precios)
DROP POLICY IF EXISTS "Admin and Finance can update subjects" ON subjects;
DROP POLICY IF EXISTS "Admins can update subjects" ON subjects;

CREATE POLICY "Admin and Finance can update subjects" ON subjects
FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('admin', 'finance', 'academic')
  )
);

-- Listo! Ahora el perfil de cada alumno guarda su tipo de beca.
