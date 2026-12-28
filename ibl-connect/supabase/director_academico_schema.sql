-- Tablas para el módulo del Director Académico: Horarios, PEI y Autoevaluación

-- 1. Horarios de Clases (class_schedules)
CREATE TABLE IF NOT EXISTS public.class_schedules (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE,
    program_id UUID REFERENCES public.programs(id) ON DELETE CASCADE,
    day_of_week VARCHAR(20) NOT NULL, -- Lunes, Martes, Miercoles...
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    meeting_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar RLS para class_schedules
ALTER TABLE public.class_schedules ENABLE ROW LEVEL SECURITY;

-- Políticas para class_schedules
CREATE POLICY "Schedules are viewable by everyone" ON public.class_schedules FOR SELECT USING (true);
CREATE POLICY "Schedules can be inserted by admins and academic" ON public.class_schedules FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'academic'));
CREATE POLICY "Schedules can be updated by admins and academic" ON public.class_schedules FOR UPDATE USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'academic'));
CREATE POLICY "Schedules can be deleted by admins and academic" ON public.class_schedules FOR DELETE USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'academic'));


-- 2. Documentos PEI (pei_documents)
CREATE TABLE IF NOT EXISTS public.pei_documents (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    version VARCHAR(50),
    file_url TEXT NOT NULL,
    uploaded_by UUID REFERENCES auth.users(id),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar RLS para pei_documents
ALTER TABLE public.pei_documents ENABLE ROW LEVEL SECURITY;

-- Políticas para pei_documents
CREATE POLICY "PEI docs are viewable by everyone" ON public.pei_documents FOR SELECT USING (true);
CREATE POLICY "PEI docs can be managed by admins and academic" ON public.pei_documents FOR ALL USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'academic'));


-- 3. Autoevaluación Institucional
-- Encabezado de la evaluación
CREATE TABLE IF NOT EXISTS public.institutional_evaluations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Formulario de respuestas (simplificado para guardar JSON de respuestas)
CREATE TABLE IF NOT EXISTS public.evaluation_responses (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    evaluation_id UUID REFERENCES public.institutional_evaluations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    responses JSONB NOT NULL,
    comments TEXT,
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(evaluation_id, user_id)
);

-- Habilitar RLS
ALTER TABLE public.institutional_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluation_responses ENABLE ROW LEVEL SECURITY;

-- Políticas para institutional_evaluations
CREATE POLICY "Evaluations are viewable by everyone" ON public.institutional_evaluations FOR SELECT USING (true);
CREATE POLICY "Evaluations can be managed by admins and academic" ON public.institutional_evaluations FOR ALL USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'academic'));

-- Políticas para evaluation_responses
CREATE POLICY "Users can insert their own responses" ON public.evaluation_responses FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can view their own responses" ON public.evaluation_responses FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins and academic can view all responses" ON public.evaluation_responses FOR SELECT USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'academic'));

-- Storage Bucket para el PEI
-- NOTA: Si el bucket no existe, debes crearlo manualmente en Storage "pei_docs" y ponerlo público.
