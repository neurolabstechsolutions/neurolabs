-- SQL Script to create Forum and Study Groups functionality

-- 1. Table: subject_messages (General Subject Chat)
CREATE TABLE IF NOT EXISTS public.subject_messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Table: study_groups
CREATE TABLE IF NOT EXISTS public.study_groups (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Table: study_group_members
CREATE TABLE IF NOT EXISTS public.study_group_members (
    group_id UUID NOT NULL REFERENCES public.study_groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (group_id, user_id)
);

-- 4. Table: group_messages (Study Group Chat)
CREATE TABLE IF NOT EXISTS public.group_messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES public.study_groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ENABLE REALTIME
-- To enable realtime for these tables, run the following in Supabase SQL editor:
-- ALTER PUBLICATION supabase_realtime ADD TABLE subject_messages, group_messages;

-- Enable RLS
ALTER TABLE public.subject_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- subject_messages: Anyone authenticated can read/write for now (in a real app, check enrollment)
CREATE POLICY "Enable read access for authenticated users to subject_messages" ON public.subject_messages
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Enable insert for authenticated users to subject_messages" ON public.subject_messages
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- study_groups
CREATE POLICY "Enable read access for authenticated users to study_groups" ON public.study_groups
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Enable insert for authenticated users to study_groups" ON public.study_groups
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);

-- study_group_members
CREATE POLICY "Enable read access for authenticated users to study_group_members" ON public.study_group_members
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Enable insert for authenticated users to study_group_members" ON public.study_group_members
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- group_messages
CREATE POLICY "Enable read access for authenticated users to group_messages" ON public.group_messages
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Enable insert for authenticated users to group_messages" ON public.group_messages
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
