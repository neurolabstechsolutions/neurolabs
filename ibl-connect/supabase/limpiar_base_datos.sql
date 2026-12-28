-- ====================================================================
-- LIMPIEZA DE BASE DE DATOS
-- Este script elimina cuentas creadas de forma corrupta.
-- Al borrar de auth.users, todas las tablas relacionadas (profiles, 
-- user_roles, enrollments, identities) se borrarán automáticamente
-- gracias a "ON DELETE CASCADE".
-- ====================================================================

-- OPCIÓN 1: Borrar TODOS los estudiantes
DELETE FROM auth.users
WHERE id IN (
  SELECT user_id FROM public.user_roles WHERE role = 'student'
);

-- OPCIÓN 2: Borrar TODOS los tutores (docentes)
DELETE FROM auth.users
WHERE id IN (
  SELECT user_id FROM public.user_roles WHERE role = 'tutor'
);

-- (Opcional) Si quieres borrar absolutamente todos los usuarios 
-- EXCEPTO los administradores y la secretaria, puedes usar esto:
-- DELETE FROM auth.users
-- WHERE id NOT IN (
--   SELECT user_id FROM public.user_roles WHERE role IN ('admin', 'secretary')
-- );
