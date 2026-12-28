-- ====================================================================
-- LMS EVALUATION SCHEMA: Resources, Activities, and Submissions
-- ====================================================================

-- 1. Create Tables
CREATE TABLE IF NOT EXISTS public.unit_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid NOT NULL REFERENCES public.subject_units(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  resource_type text NOT NULL CHECK (resource_type IN ('document', 'video', 'link')),
  url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.unit_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid NOT NULL REFERENCES public.subject_units(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  max_score numeric(4,2) NOT NULL DEFAULT 5.00,
  due_date timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.activity_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid NOT NULL REFERENCES public.unit_activities(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content text,
  file_url text, -- To store the Supabase Storage path to the uploaded PDF/Word
  score numeric(4,2), -- The grade given by the tutor
  feedback text, -- Tutor comments
  submitted_at timestamptz NOT NULL DEFAULT now(),
  graded_at timestamptz,
  graded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  UNIQUE(activity_id, user_id)
);

-- 2. Trigger Function to automatically calculate module grade
CREATE OR REPLACE FUNCTION public.calculate_enrollment_grade()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _subject_id uuid;
  _avg_score numeric(4,2);
  _new_status public.academic_status;
BEGIN
  -- We only recalculate if the score was updated/inserted
  IF (TG_OP = 'INSERT' AND NEW.score IS NOT NULL) OR 
     (TG_OP = 'UPDATE' AND NEW.score IS DISTINCT FROM OLD.score) THEN
    
    -- Find the subject_id for this activity
    SELECT u.subject_id INTO _subject_id
    FROM public.unit_activities a
    JOIN public.subject_units u ON u.id = a.unit_id
    WHERE a.id = NEW.activity_id;

    -- Calculate the average score for this student in this subject
    -- taking into account ALL activities that belong to this subject
    -- Note: If some activities have no submission, they are not counted in the average.
    -- Usually a 0 is given if not submitted, but for simplicity we average graded submissions.
    SELECT ROUND(AVG(s.score), 2) INTO _avg_score
    FROM public.activity_submissions s
    JOIN public.unit_activities a ON a.id = s.activity_id
    JOIN public.subject_units u ON u.id = a.unit_id
    WHERE s.user_id = NEW.user_id AND u.subject_id = _subject_id AND s.score IS NOT NULL;

    -- Determine new status based on passing threshold (e.g. 3.0 out of 5.0)
    IF _avg_score >= 3.00 THEN
      _new_status := 'aprobada';
    ELSE
      _new_status := 'cursando'; -- If below 3.0, it remains in progress until they finish/re-do
    END IF;

    -- Update the enrollments table
    UPDATE public.enrollments
    SET grade = _avg_score,
        academic_status = CASE WHEN academic_status = 'aprobada' THEN 'aprobada' ELSE _new_status END,
        updated_at = now()
    WHERE user_id = NEW.user_id AND subject_id = _subject_id;
    
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_submission_graded ON public.activity_submissions;
CREATE TRIGGER on_submission_graded
  AFTER INSERT OR UPDATE OF score ON public.activity_submissions
  FOR EACH ROW EXECUTE FUNCTION public.calculate_enrollment_grade();

-- 3. Row Level Security (RLS)
ALTER TABLE public.unit_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unit_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_submissions ENABLE ROW LEVEL SECURITY;

-- Resources: Anyone can read, only admins/tutors can insert/update/delete
CREATE POLICY "resources readable by all" ON public.unit_resources FOR SELECT USING (true);
CREATE POLICY "tutors manage resources" ON public.unit_resources FOR ALL USING (
  public.has_role(auth.uid(), 'admin') OR 
  EXISTS (SELECT 1 FROM public.subject_units u JOIN public.subjects s ON s.id = u.subject_id WHERE u.id = unit_id AND s.tutor_id = auth.uid())
);

-- Activities: Anyone can read, only admins/tutors can insert/update/delete
CREATE POLICY "activities readable by all" ON public.unit_activities FOR SELECT USING (true);
CREATE POLICY "tutors manage activities" ON public.unit_activities FOR ALL USING (
  public.has_role(auth.uid(), 'admin') OR 
  EXISTS (SELECT 1 FROM public.subject_units u JOIN public.subjects s ON s.id = u.subject_id WHERE u.id = unit_id AND s.tutor_id = auth.uid())
);

-- Submissions: 
-- Students can select their own, insert their own, update their own (if not graded).
-- Tutors can view all submissions for their subjects and update them (to grade them).
CREATE POLICY "students view own submissions" ON public.activity_submissions FOR SELECT USING (
  auth.uid() = user_id OR 
  public.has_role(auth.uid(), 'admin') OR
  EXISTS (
    SELECT 1 FROM public.unit_activities a 
    JOIN public.subject_units u ON u.id = a.unit_id 
    JOIN public.subjects s ON s.id = u.subject_id 
    WHERE a.id = activity_id AND s.tutor_id = auth.uid()
  )
);

CREATE POLICY "students create own submissions" ON public.activity_submissions FOR INSERT WITH CHECK (
  auth.uid() = user_id
);

CREATE POLICY "students update own submissions" ON public.activity_submissions FOR UPDATE USING (
  auth.uid() = user_id AND score IS NULL
);

CREATE POLICY "tutors update submissions" ON public.activity_submissions FOR UPDATE USING (
  public.has_role(auth.uid(), 'admin') OR
  EXISTS (
    SELECT 1 FROM public.unit_activities a 
    JOIN public.subject_units u ON u.id = a.unit_id 
    JOIN public.subjects s ON s.id = u.subject_id 
    WHERE a.id = activity_id AND s.tutor_id = auth.uid()
  )
);

-- 4. Storage Bucket Setup
-- Note: Must be executed as superuser in Supabase dashboard usually, but we include it.
INSERT INTO storage.buckets (id, name, public) VALUES ('lms-files', 'lms-files', true)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies for lms-files
CREATE POLICY "lms-files readable by all" ON storage.objects FOR SELECT USING (bucket_id = 'lms-files');
CREATE POLICY "lms-files insertable by authenticated" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'lms-files' AND auth.role() = 'authenticated');
CREATE POLICY "lms-files updatable by owner" ON storage.objects FOR UPDATE USING (bucket_id = 'lms-files' AND auth.uid() = owner);
CREATE POLICY "lms-files deletable by owner" ON storage.objects FOR DELETE USING (bucket_id = 'lms-files' AND auth.uid() = owner);
