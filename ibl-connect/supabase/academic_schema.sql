-- ====================================================================
-- ESQUEMA ACADÉMICO PARA IBL-CONNECT
-- ====================================================================

-- 1. CREACIÓN DE TABLAS

CREATE TABLE public.campuses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.programs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id UUID REFERENCES public.programs(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    order_index INTEGER NOT NULL, -- El orden secuencial (1, 2, 3...)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.student_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, -- Vinculado al auth.users de Supabase
    campus_id UUID REFERENCES public.campuses(id),
    program_id UUID REFERENCES public.programs(id),
    enrollment_date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.student_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES public.student_profiles(id) ON DELETE CASCADE,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE,
    status TEXT CHECK (status IN ('locked', 'active', 'completed')) DEFAULT 'locked',
    grade NUMERIC(4,2), -- Calificación (ej. 10.00 o 5.00)
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(student_id, subject_id) -- Un estudiante solo puede tener un registro por materia
);

-- ====================================================================
-- 2. HABILITAR SEGURIDAD (RLS)
-- ====================================================================
ALTER TABLE public.campuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read campuses" ON public.campuses FOR SELECT TO authenticated USING (true);
CREATE POLICY "Public read programs" ON public.programs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Public read subjects" ON public.subjects FOR SELECT TO authenticated USING (true);
CREATE POLICY "Students can view own profile" ON public.student_profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Students can view own progress" ON public.student_progress FOR SELECT TO authenticated USING (auth.uid() = student_id);

-- ====================================================================
-- 3. INSERCIÓN DE DATOS SEMILLA (SEDES Y PROGRAMAS)
-- ====================================================================
-- Nota: Puedes cambiar los nombres de las sedes aquí si es necesario.
INSERT INTO public.campuses (name) VALUES 
('Sede Principal (Centro)'), 
('Sede Norte'), 
('Sede Sur');

-- Inserción de los 3 programas
DO $$
DECLARE
    prog_basica UUID;
    prog_ministerial UUID;
    prog_vocacional UUID;
BEGIN
    INSERT INTO public.programs (name) VALUES ('CONOCIMIENTOS ACADÉMICOS EN TEOLOGÍA BÁSICA') RETURNING id INTO prog_basica;
    INSERT INTO public.programs (name) VALUES ('CONOCIMIENTOS ACADÉMICOS EN TEOLOGÍA MINISTERIAL') RETURNING id INTO prog_ministerial;
    INSERT INTO public.programs (name) VALUES ('CONOCIMIENTOS ACADÉMICOS EN PROFUNDIZACIÓN TEOLOGICA VOCACIONAL') RETURNING id INTO prog_vocacional;

    -- ====================================================================
    -- MATERIAS: TEOLOGÍA BÁSICA
    -- ====================================================================
    INSERT INTO public.subjects (program_id, name, order_index) VALUES
    (prog_basica, 'Bibliología y métodos de estudio', 1),
    (prog_basica, 'Pentateuco y Geografía Bíblica', 2),
    (prog_basica, 'Libros históricos', 3),
    (prog_basica, 'Libros poéticos', 4),
    (prog_basica, 'Profetas Mayores / Menores', 5),
    (prog_basica, 'Evangelios sinópticos', 6),
    (prog_basica, 'Hechos apostólicos', 7),
    (prog_basica, 'Epístolas paulinas', 8),
    (prog_basica, 'Tecnología en la enseñanza bíblica', 9),
    (prog_basica, 'Epístolas generales', 10),
    (prog_basica, 'Pedagogía general', 11),
    (prog_basica, 'Evangelismo Personal', 12),
    (prog_basica, 'Doctrinas Básicas', 13),
    (prog_basica, 'Hermenéutica', 14),
    (prog_basica, 'Dispensaciones', 15),
    (prog_basica, 'Tipología', 16),
    (prog_basica, 'Historia de la Iglesia', 17),
    (prog_basica, 'Español', 18);

    -- ====================================================================
    -- MATERIAS: TEOLOGÍA MINISTERIAL
    -- ====================================================================
    INSERT INTO public.subjects (program_id, name, order_index) VALUES
    (prog_ministerial, 'Metodología', 1),
    (prog_ministerial, 'Teología Sistemática I', 2),
    (prog_ministerial, 'Romanos', 3),
    (prog_ministerial, 'Hebreos', 4),
    (prog_ministerial, 'Psicología Pastoral', 5),
    (prog_ministerial, 'Ética Ministerial', 6),
    (prog_ministerial, 'Antropología y Sociología II', 7),
    (prog_ministerial, 'Idioma hebreo', 8),
    (prog_ministerial, 'Escatología', 9),
    (prog_ministerial, 'Reglas Parlamentarias', 10),
    (prog_ministerial, 'Idioma Griego', 11),
    (prog_ministerial, 'Administración de la Iglesia', 12),
    (prog_ministerial, 'Teología Pastoral', 13),
    (prog_ministerial, 'Religiones Vivas', 14),
    (prog_ministerial, 'Escritos Apocalípticos-Daniel', 15),
    (prog_ministerial, 'Religiones - Sectas y Herejías', 16),
    (prog_ministerial, 'Teología Sistemática II', 17),
    (prog_ministerial, 'La Sociología basada en -Obra Social', 18),
    (prog_ministerial, 'Apologética', 19),
    (prog_ministerial, 'Homilética', 20),
    (prog_ministerial, 'Ley Religiosa en Colombia', 21),
    (prog_ministerial, 'Neumatología', 22),
    (prog_ministerial, 'Liderazgo I', 23),
    (prog_ministerial, 'Oratoria', 24);

    -- ====================================================================
    -- MATERIAS: PROFUNDIZACIÓN TEOLOGICA VOCACIONAL
    -- ====================================================================
    INSERT INTO public.subjects (program_id, name, order_index) VALUES
    (prog_vocacional, 'Trabajo Pastoral', 1),
    (prog_vocacional, 'Liderazgo II', 2),
    (prog_vocacional, 'Música y Adoración', 3),
    (prog_vocacional, 'Consejería Cristiana', 4),
    (prog_vocacional, 'Tecnología en la enseñanza bíblica II', 5),
    (prog_vocacional, 'Proyecto de Investigación', 6);
END $$;
