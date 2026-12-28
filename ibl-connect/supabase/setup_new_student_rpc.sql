-- RPC Function: setup_new_student
-- This function runs with SECURITY DEFINER, bypassing RLS,
-- to allow the secretary/admin to set up a new student's role,
-- profile verification, and course enrollments after signing them up.
CREATE OR REPLACE FUNCTION public.setup_new_student(
    p_user_id UUID,
    p_program_id UUID,
    p_has_cedula BOOLEAN DEFAULT FALSE,
    p_has_foto BOOLEAN DEFAULT FALSE,
    p_has_diploma BOOLEAN DEFAULT FALSE,
    p_has_carta_pastoral BOOLEAN DEFAULT FALSE
  ) RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE subj RECORD;
BEGIN -- 1. Assign "student" role
INSERT INTO public.user_roles (user_id, role)
VALUES (p_user_id, 'student') ON CONFLICT DO NOTHING;
-- 2. Update profile verification status and document flags
UPDATE public.profiles
SET verification_status = 'aprobado',
  has_cedula = p_has_cedula,
  has_foto = p_has_foto,
  111 has_diploma = p_has_diploma,
  has_carta_pastoral = p_has_carta_pastoral
WHERE user_id = p_user_id;
-- 3. Pre-enroll in all subjects of the assigned program
FOR subj IN
SELECT id
FROM public.subjects
WHERE program_id = p_program_id LOOP
INSERT INTO public.enrollments (
    user_id,
    subject_id,
    academic_status,
    payment_status
  )
VALUES (p_user_id, subj.id, 'pendiente', 'pendiente') ON CONFLICT DO NOTHING;
END LOOP;
END;
$$;
-- Grant execution rights to authenticated users (the admin calling from the frontend)
GRANT EXECUTE ON FUNCTION public.setup_new_student(UUID, UUID, BOOLEAN, BOOLEAN, BOOLEAN, BOOLEAN) TO authenticated;