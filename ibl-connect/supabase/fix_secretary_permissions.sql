-- Allow secretary to manage subjects
DROP POLICY IF EXISTS "admins manage subjects" ON public.subjects;
CREATE POLICY "admins manage subjects" ON public.subjects FOR ALL USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'secretary')) WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'secretary'));

-- Allow secretary to manage user roles (so they can assign the tutor role)
DROP POLICY IF EXISTS "admins manage roles" ON public.user_roles;
CREATE POLICY "admins manage roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'secretary')) WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'secretary'));

-- Allow secretary to manage profiles
DROP POLICY IF EXISTS "admins insert profiles" ON public.profiles;
CREATE POLICY "admins insert profiles" ON public.profiles FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'secretary') OR auth.uid() = user_id);
