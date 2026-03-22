-- ====== Extensions ======
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ====== Enums ======
CREATE TYPE task_priority AS ENUM ('low', 'medium', 'high');
CREATE TYPE task_status AS ENUM ('pending', 'in_progress', 'completed');
CREATE TYPE event_type AS ENUM ('exam', 'quiz', 'assignment', 'project', 'presentation');
CREATE TYPE lecture_status AS ENUM ('not_started', 'studied', 'revised');
CREATE TYPE understanding_level AS ENUM ('poor', 'fair', 'good', 'excellent');
CREATE TYPE study_status AS ENUM ('not_started', 'partially_studied', 'studied');

-- ====== Tables ======

-- profiles schema
CREATE TABLE profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL PRIMARY KEY,
  full_name TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- courses
CREATE TABLE courses (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  instructor TEXT,
  code TEXT,
  credits NUMERIC,
  total_lectures INTEGER,
  color TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- tasks
CREATE TABLE tasks (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  due_date DATE,
  due_time TIME,
  priority task_priority DEFAULT 'medium',
  status task_status DEFAULT 'pending',
  estimated_time INTEGER, -- minutes
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- events
CREATE TABLE events (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  type event_type NOT NULL,
  title TEXT NOT NULL,
  event_date DATE NOT NULL,
  event_time TIME,
  notes TEXT,
  status task_status DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- lectures
CREATE TABLE lectures (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  number INTEGER,
  summary TEXT,
  status lecture_status DEFAULT 'not_started',
  study_date DATE,
  needs_revision BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- lecture_analysis
CREATE TABLE lecture_analysis (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  lecture_id UUID REFERENCES lectures(id) ON DELETE CASCADE NOT NULL UNIQUE,
  difficulty_level INTEGER CHECK (difficulty_level BETWEEN 1 AND 5),
  study_hours NUMERIC,
  understanding understanding_level,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- pdf_materials
CREATE TABLE pdf_materials (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  file_url TEXT NOT NULL,
  study_status study_status DEFAULT 'not_started',
  last_studied_date DATE,
  pages_studied INTEGER DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- notifications
CREATE TABLE notifications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  type TEXT,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now())
);

-- ====== Row-Level Security (RLS) ======
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE lectures ENABLE ROW LEVEL SECURITY;
ALTER TABLE lecture_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE pdf_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- For all other tables
CREATE POLICY "Users can manage their courses" ON courses FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage their tasks" ON tasks FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage their events" ON events FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage their lectures" ON lectures FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their lecture analysis" ON lecture_analysis FOR ALL USING (
  EXISTS (
    SELECT 1 FROM lectures WHERE lectures.id = lecture_analysis.lecture_id AND lectures.user_id = auth.uid()
  )
);

CREATE POLICY "Users can manage their pdf_materials" ON pdf_materials FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage their notifications" ON notifications FOR ALL USING (auth.uid() = user_id);

-- ====== Automatic Profile Creation Trigger ======
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (new.id, new.raw_user_meta_data->>'full_name');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ====== Storage ======
INSERT INTO storage.buckets (id, name, public) VALUES ('study_pdfs', 'study_pdfs', true);
CREATE POLICY "Users can manage their own PDFs" ON storage.objects FOR ALL USING (bucket_id = 'study_pdfs' AND auth.uid() = owner);
