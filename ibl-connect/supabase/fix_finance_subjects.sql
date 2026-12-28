-- Habilitar a Finanzas para actualizar materias (precios)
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
