
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_enrollments_for_program() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.mark_enrollment_paid() FROM PUBLIC, anon, authenticated;
