-- Migration 002: Add Material Folders

CREATE TABLE IF NOT EXISTS public.material_folders (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#4f46e5',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

ALTER TABLE public.material_folders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their folders" 
ON public.material_folders 
FOR ALL USING (auth.uid() = user_id);

ALTER TABLE public.pdf_materials 
ADD COLUMN IF NOT EXISTS folder_id UUID REFERENCES public.material_folders(id) ON DELETE SET NULL;
