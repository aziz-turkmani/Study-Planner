# Student Academic Planner

A modern, full-stack MVP web application built for college midterm projects. This app helps university students manage their courses, tasks, exams, deadlines, lectures, and study PDFs.

## Tech Stack
- Next.js (App Router)
- React
- TypeScript
- Tailwind CSS
- Supabase (PostgreSQL, Auth, Storage)

## Setup Instructions

### 1. Prerequisites
You must have **Node.js** installed on your machine. You can download it from [nodejs.org](https://nodejs.org/).

### 2. Install Dependencies
Open your terminal in this directory and run:
`npm install`

*(Note: If you run into any permission issues or missing dependency warnings, try `npm install --force`)*

### 3. Supabase Environment Setup
Copy the environment template to create a local `.env.local` file:
`copy .env.template .env.local`

Open `.env.local` and add your Supabase Project URL and Anon Public Key:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your.anon.key.here
```

### 4. Database Configuration
1. Go to your [Supabase Dashboard](https://supabase.com).
2. Open the **SQL Editor**.
3. Copy the entire contents of the `supabase_schema.sql` file provided in the root directory.
4. Run the script. This will configure all tables, Row Level Security (RLS) policies, enums, triggers for automatic profile creation, and the storage bucket (`study_pdfs`) for PDF uploads.

### 5. Run the Application
Start the Next.js development server:
`npm run dev`

Open your browser and navigate to [http://localhost:3000](http://localhost:3000).
You can now register a student account, log in, and use the portal!

## Features Included in the MVP
- **Authentication**: Using Supabase Auth
- **Dashboard**: High-level statistics and upcoming deadlines
- **Courses**: Manage semester courses
- **Tasks**: Priority-based task tracking
- **Exams**: Track exams with days-remaining countdown
- **Lectures**: Track lecture revision status
- **Materials**: Upload PDFs directly to Supabase storage and track reading progress
- **Statistics**: Visualize completion metrics
- **Notifications & Settings**: Dummy notifications seed to make the presentation look complete

## Important Delivery Note
Due to Node.js missing from the initial environment, the `node_modules` are not installed yet, and a package manager needs to run `npm install` first. Ensure everything is hydrated via npm before presenting.
