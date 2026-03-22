-- Migration: Add optional lecture link to study materials

ALTER TABLE public.pdf_materials 
ADD COLUMN IF NOT EXISTS lecture_id UUID REFERENCES public.lectures(id) ON DELETE SET NULL;

-- Automatically applies existing RLS for pdf_materials
