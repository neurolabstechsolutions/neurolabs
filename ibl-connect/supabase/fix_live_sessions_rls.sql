-- ============================================================
-- FIX: Políticas RLS de live_sessions
-- Permite que CUALQUIER usuario autenticado vea sesiones activas.
-- (Son públicas por diseño: si el tutor la activa, todos los que
--  accedan al módulo deben poder verla.)
-- ============================================================

-- Primero eliminar las políticas anteriores si existen
DROP POLICY IF EXISTS "Tutores gestionan sus sesiones" ON public.live_sessions;
DROP POLICY IF EXISTS "Estudiantes ven sesiones de sus materias" ON public.live_sessions;

-- Política 1: Tutores pueden crear, leer, actualizar y eliminar SUS PROPIAS sesiones
CREATE POLICY "Tutores gestionan sus sesiones" ON public.live_sessions
  FOR ALL
  USING (auth.uid() = tutor_id)
  WITH CHECK (auth.uid() = tutor_id);

-- Política 2: Cualquier usuario autenticado puede VER todas las sesiones
-- (la UI ya filtra por subject_id, así que el acceso está controlado en frontend)
CREATE POLICY "Usuarios ven sesiones activas" ON public.live_sessions
  FOR SELECT
  USING (auth.uid() IS NOT NULL);
