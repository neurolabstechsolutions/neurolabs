-- Fix RLS policy for certificate_requests to include 'director' role

DROP POLICY IF EXISTS "Allow all for staff" ON public.certificate_requests;

CREATE POLICY "Allow all for staff"
ON public.certificate_requests FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles ur 
    WHERE ur.user_id = auth.uid() 
    AND ur.role IN ('admin', 'secretary', 'academic', 'director')
  )
);
