
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.assign_default_role() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_enrollments_for_program() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.mark_enrollment_paid() FROM PUBLIC, anon, authenticated;
