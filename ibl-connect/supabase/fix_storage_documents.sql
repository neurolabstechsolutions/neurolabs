-- ====================================================================
-- SUPABASE STORAGE BUCKET POLICIES FOR 'student-docs'
-- Execute this script in your Supabase SQL Editor to configure security RLS.
-- ====================================================================

-- 1. Ensure the bucket is created (if not already done)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'student-docs', 
  'student-docs', 
  false, 
  5242880, -- 5MB limit
  ARRAY['application/pdf', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO NOTHING;

-- 2. Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Students upload own docs" ON storage.objects;
DROP POLICY IF EXISTS "Students read own docs" ON storage.objects;
DROP POLICY IF EXISTS "Staff read all docs" ON storage.objects;

-- 3. Policy: Students can upload/insert only their own documents to their folder
-- Folder structure expected: student-docs/{user_id}/{document_type}/{filename}
CREATE POLICY "Students upload own docs" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'student-docs'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- 4. Policy: Students can view/read only their own documents
CREATE POLICY "Students read own docs" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'student-docs'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- 5. Policy: Staff (admin, director, secretary, academic) can view/read all documents
CREATE POLICY "Staff read all docs" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'student-docs'
    AND EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'director', 'secretary', 'academic')
    )
  );
