# Student Academic Planner - Implementation Plan

## Goal Description
Build a modern, full-stack MVP web application called "Student Academic Planner". This is a midterm college project to help university students manage courses, tasks, exams, deadlines, lectures, and study PDFs. The application will use Next.js, React, TypeScript, Tailwind CSS, and Supabase for authentication, database, and storage.

## User Review Required
> [!IMPORTANT]
> **Supabase Setup**: Since we are using Supabase, you will need to create a project in Supabase (https://supabase.com) and provide me with the **Project URL** and **Anon Public Key**. We will also need to execute some SQL to set up the database tables. Should I provide you with a `.sql` file to run in your Supabase SQL Editor, or do you have a local Supabase instance? Please confirm.

## Proposed Architecture

### Tech Stack
- **Frontend Framework**: Next.js (App Router)
- **Styling**: Tailwind CSS
- **Components**: Radix UI primitives or similar accessible, unstyled components for rapid UI development (e.g., `lucide-react` for icons, Recharts for charts).
- **Backend/BAAS**: Supabase (PostgreSQL, Auth, Storage)
- **Language**: TypeScript

### Database Schema (Supabase)
We will create the following tables with Row-Level Security (RLS) enabled so each student can only access their own data:

1. `profiles`: `id` (references auth.users), `full_name`, `updated_at`.
2. `courses`: `id`, `user_id`, `name`, `instructor`, `code`, `credits`, `total_lectures`, `color`.
3. `tasks`: `id`, `user_id`, `course_id`, `title`, `description`, `due_date`, `due_time`, `priority`, `status`, `estimated_time`.
4. `events`: `id`, `user_id`, `course_id`, `type`, `title`, `event_date`, `event_time`, `notes`, `status`.
5. `lectures`: `id`, `user_id`, `course_id`, `title`, `number`, `summary`, `status` (not_started/studied/revised), `study_date`, `needs_revision`.
6. `lecture_analysis`: `id`, `lecture_id`, `difficulty_level`, `study_hours`, `understanding` (poor/fair/good/excellent).
7. `pdf_materials`: `id`, `user_id`, `course_id`, `title`, `file_url`, `study_status`, `last_studied_date`, `pages_studied`, `notes`.
8. `notifications`: `id`, `user_id`, `title`, `message`, `type`, `is_read`, `created_at`.

### Core Application Structure
```text
/src
  /app
    /(auth)           // Login & Register pages
    /(dashboard)      // Protected routes (Dashboard, Courses, Tasks, etc.)
    /layout.tsx       // Root layout
  /components
    /ui               // Reusable UI components (buttons, cards, inputs)
    /layout           // Sidebar, Header
    /courses          // Course-specific components
    ...
  /lib
    supabase.ts       // Supabase client initialization
    utils.ts          // Utility functions
  /types              // Global TypeScript definitions
```

## Proposed Changes
We will proceed in phases:
1. **Setup**: Initialize Next.js app and configure Tailwind and Supabase client.
2. **Auth & Layout**: Complete authentication flows and the main app shell (sidebar, topbar).
3. **Features CRUD**: Build the pages for Courses, Tasks, Events, Lectures.
4. **Storage & Enhancements**: Add the PDF upload functionality using Supabase Storage and build the Statistics and Notification systems.
5. **Review**: Ensure responsive design, empty states, and loading states are present.

## Verification Plan
### Automated & Manual Verification
- Verify Next.js app compiles successfully without TS errors.
- Test Supabase Auth manually: Register a new user, log in, sign out.
- Ensure protected routes redirect unauthenticated users to `/login`.
- Perform manual CRUD tests for Courses, Tasks, and Lectures.
- Upload a dummy PDF and verify it appears in Supabase Storage and is linked to the correct course.
- Emulate mobile viewport to ensure responsiveness.
