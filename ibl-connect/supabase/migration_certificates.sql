CREATE TABLE IF NOT EXISTS public.certificate_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
    requested_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    type TEXT NOT NULL CHECK (type IN ('notas', 'estudios', 'convivencia')),
    status TEXT NOT NULL DEFAULT 'pending_academic' CHECK (status IN ('pending_academic', 'pending_director', 'issued', 'rejected')),
    academic_signature_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    director_signature_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    verification_code TEXT,
    file_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.certificate_requests ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read (students need to see their own, but for now staff sees all)
CREATE POLICY "Allow read access to authenticated users" 
ON public.certificate_requests FOR SELECT 
TO authenticated 
USING (true);

-- Allow staff to insert/update
CREATE POLICY "Allow all for staff"
ON public.certificate_requests FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles ur 
    WHERE ur.user_id = auth.uid() 
    AND ur.role IN ('admin', 'secretary', 'academic')
  )
);
