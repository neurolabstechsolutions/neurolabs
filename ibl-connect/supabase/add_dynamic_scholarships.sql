-- =======================================================
-- SISTEMA DE BECAS Y DESCUENTOS DINÁMICOS - IBL Connect
-- Ejecutar en Supabase SQL Editor
-- =======================================================

-- 1. Crear tabla de becas
CREATE TABLE IF NOT EXISTS scholarships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    discount_percentage NUMERIC DEFAULT 0,
    discount_fixed NUMERIC DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar RLS
ALTER TABLE scholarships ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS
DROP POLICY IF EXISTS "Anyone can read scholarships" ON scholarships;
CREATE POLICY "Anyone can read scholarships" ON scholarships
FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin and Finance can modify scholarships" ON scholarships;
CREATE POLICY "Admin and Finance can modify scholarships" ON scholarships
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('admin', 'finance')
  )
);

-- 2. Modificar tabla profiles
-- Eliminamos los campos estáticos anteriores (si existen)
DO $$ 
BEGIN 
  IF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='scholarship_type') THEN
    ALTER TABLE profiles DROP COLUMN scholarship_type;
  END IF;
  IF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='scholarship_discount') THEN
    ALTER TABLE profiles DROP COLUMN scholarship_discount;
  END IF;
END $$;

-- Agregamos la relación con scholarships
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS scholarship_id UUID REFERENCES scholarships(id) ON DELETE SET NULL;
