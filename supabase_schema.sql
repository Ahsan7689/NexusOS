-- ============================================================
-- NEXUS AGENCY - COMPLETE SUPABASE SCHEMA
-- Run this in Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- PROFILES TABLE (extends Supabase auth.users)
-- ============================================================
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('boss', 'manager', 'employee')),
  department TEXT CHECK (department IN ('development', 'marketing', 'customer_support', 'design', 'sales', 'hr')),
  avatar_url TEXT,
  phone TEXT,
  address TEXT,
  joining_date DATE DEFAULT CURRENT_DATE,
  is_active BOOLEAN DEFAULT TRUE,
  manager_id UUID REFERENCES public.profiles(id),
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- SALARY PACKAGES TABLE
-- ============================================================
CREATE TABLE public.salary_packages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  employee_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  monthly_salary NUMERIC(10,2) NOT NULL DEFAULT 0,
  per_day_salary NUMERIC(10,2) GENERATED ALWAYS AS (monthly_salary / 26) STORED,
  half_day_salary NUMERIC(10,2) GENERATED ALWAYS AS (monthly_salary / 26 / 2) STORED,
  overtime_rate NUMERIC(10,2) DEFAULT 0,
  effective_from DATE DEFAULT CURRENT_DATE,
  set_by UUID REFERENCES public.profiles(id),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ATTENDANCE TABLE
-- ============================================================
CREATE TABLE public.attendance (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  employee_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL CHECK (status IN ('present', 'absent', 'half_day', 'leave', 'holiday')),
  check_in TIME,
  check_out TIME,
  overtime_hours NUMERIC(4,2) DEFAULT 0,
  notes TEXT,
  marked_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(employee_id, date)
);

-- ============================================================
-- TASKS TABLE
-- ============================================================
CREATE TABLE public.tasks (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  department TEXT NOT NULL,
  assigned_to UUID REFERENCES public.profiles(id),
  assigned_by UUID REFERENCES public.profiles(id) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'review', 'completed', 'cancelled')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  due_date DATE,
  start_date DATE DEFAULT CURRENT_DATE,
  completion_percentage INTEGER DEFAULT 0 CHECK (completion_percentage BETWEEN 0 AND 100),
  tags TEXT[],
  attachments JSONB DEFAULT '[]',
  time_slots JSONB DEFAULT '[]',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TASK COMMENTS TABLE
-- ============================================================
CREATE TABLE public.task_comments (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE NOT NULL,
  author_id UUID REFERENCES public.profiles(id) NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- DAILY SUMMARIES TABLE (Manager reports for Boss)
-- ============================================================
CREATE TABLE public.daily_summaries (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  manager_id UUID REFERENCES public.profiles(id) NOT NULL,
  department TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  tasks_completed INTEGER DEFAULT 0,
  tasks_in_progress INTEGER DEFAULT 0,
  tasks_pending INTEGER DEFAULT 0,
  team_present INTEGER DEFAULT 0,
  team_absent INTEGER DEFAULT 0,
  highlights TEXT,
  blockers TEXT,
  next_day_plan TEXT,
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(manager_id, date)
);

-- ============================================================
-- NOTIFICATIONS TABLE
-- ============================================================
CREATE TABLE public.notifications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  recipient_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  sender_id UUID REFERENCES public.profiles(id),
  type TEXT NOT NULL CHECK (type IN ('task_assigned', 'task_updated', 'attendance_marked', 'salary_updated', 'summary_submitted', 'general')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  related_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TIME SLOTS TABLE (Available slots set by manager)
-- ============================================================
CREATE TABLE public.time_slots (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  employee_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  manager_id UUID REFERENCES public.profiles(id) NOT NULL,
  slot_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_available BOOLEAN DEFAULT TRUE,
  task_id UUID REFERENCES public.tasks(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salary_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_slots ENABLE ROW LEVEL SECURITY;

-- Helper function to get current user role
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE SQL SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_user_manager_id()
RETURNS UUID AS $$
  SELECT manager_id FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE SQL SECURITY DEFINER;

-- PROFILES POLICIES
CREATE POLICY "profiles_select" ON public.profiles FOR SELECT
  USING (
    auth.uid() = id OR
    get_user_role() = 'boss' OR
    (get_user_role() = 'manager' AND manager_id = auth.uid()) OR
    (get_user_role() = 'employee' AND id = auth.uid())
  );

CREATE POLICY "profiles_insert" ON public.profiles FOR INSERT
  WITH CHECK (get_user_role() IN ('boss', 'manager'));

CREATE POLICY "profiles_update" ON public.profiles FOR UPDATE
  USING (
    get_user_role() = 'boss' OR
    (get_user_role() = 'manager' AND manager_id = auth.uid()) OR
    auth.uid() = id
  );

CREATE POLICY "profiles_delete" ON public.profiles FOR DELETE
  USING (get_user_role() IN ('boss', 'manager'));

-- SALARY PACKAGES POLICIES
CREATE POLICY "salary_boss_all" ON public.salary_packages FOR ALL
  USING (get_user_role() = 'boss');

CREATE POLICY "salary_manager_select" ON public.salary_packages FOR SELECT
  USING (
    get_user_role() = 'manager' AND
    employee_id IN (SELECT id FROM public.profiles WHERE manager_id = auth.uid())
  );

CREATE POLICY "salary_manager_insert" ON public.salary_packages FOR INSERT
  WITH CHECK (
    get_user_role() = 'manager' AND
    employee_id IN (SELECT id FROM public.profiles WHERE manager_id = auth.uid())
  );

CREATE POLICY "salary_manager_update" ON public.salary_packages FOR UPDATE
  USING (
    get_user_role() = 'manager' AND
    employee_id IN (SELECT id FROM public.profiles WHERE manager_id = auth.uid())
  );

CREATE POLICY "salary_employee_own" ON public.salary_packages FOR SELECT
  USING (get_user_role() = 'employee' AND employee_id = auth.uid());

-- ATTENDANCE POLICIES
CREATE POLICY "attendance_boss_all" ON public.attendance FOR ALL
  USING (get_user_role() = 'boss');

CREATE POLICY "attendance_manager_all" ON public.attendance FOR ALL
  USING (
    get_user_role() = 'manager' AND
    employee_id IN (SELECT id FROM public.profiles WHERE manager_id = auth.uid())
  );

CREATE POLICY "attendance_employee_own" ON public.attendance FOR SELECT
  USING (get_user_role() = 'employee' AND employee_id = auth.uid());

-- TASKS POLICIES
CREATE POLICY "tasks_boss_all" ON public.tasks FOR ALL
  USING (get_user_role() = 'boss');

CREATE POLICY "tasks_manager_all" ON public.tasks FOR ALL
  USING (
    get_user_role() = 'manager' AND
    department IN (SELECT department FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "tasks_employee_own" ON public.tasks FOR SELECT
  USING (get_user_role() = 'employee' AND assigned_to = auth.uid());

CREATE POLICY "tasks_employee_update" ON public.tasks FOR UPDATE
  USING (get_user_role() = 'employee' AND assigned_to = auth.uid());

-- TASK COMMENTS POLICIES
CREATE POLICY "comments_select" ON public.task_comments FOR SELECT
  USING (
    get_user_role() = 'boss' OR
    author_id = auth.uid() OR
    task_id IN (SELECT id FROM public.tasks WHERE assigned_to = auth.uid() OR assigned_by = auth.uid())
  );

CREATE POLICY "comments_insert" ON public.task_comments FOR INSERT
  WITH CHECK (author_id = auth.uid());

-- DAILY SUMMARIES POLICIES
CREATE POLICY "summaries_boss_all" ON public.daily_summaries FOR ALL
  USING (get_user_role() = 'boss');

CREATE POLICY "summaries_manager_own" ON public.daily_summaries FOR ALL
  USING (get_user_role() = 'manager' AND manager_id = auth.uid());

-- NOTIFICATIONS POLICIES
CREATE POLICY "notifications_own" ON public.notifications FOR ALL
  USING (recipient_id = auth.uid());

CREATE POLICY "notifications_insert" ON public.notifications FOR INSERT
  WITH CHECK (TRUE);

-- TIME SLOTS POLICIES
CREATE POLICY "timeslots_boss_all" ON public.time_slots FOR ALL
  USING (get_user_role() = 'boss');

CREATE POLICY "timeslots_manager_own" ON public.time_slots FOR ALL
  USING (get_user_role() = 'manager' AND manager_id = auth.uid());

CREATE POLICY "timeslots_employee_own" ON public.time_slots FOR SELECT
  USING (get_user_role() = 'employee' AND employee_id = auth.uid());

-- ============================================================
-- TRIGGERS
-- ============================================================

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER salary_updated_at BEFORE UPDATE ON public.salary_packages
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tasks_updated_at BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- REALTIME SUBSCRIPTIONS
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.tasks;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.attendance;
ALTER PUBLICATION supabase_realtime ADD TABLE public.daily_summaries;

-- ============================================================
-- SEED DATA - Boss Account
-- ============================================================
-- NOTE: First create auth user via Supabase Dashboard or Auth API
-- Then insert boss profile:
-- INSERT INTO public.profiles (id, email, full_name, role)
-- VALUES ('<auth-user-id>', 'boss@nexusagency.com', 'Agency Boss', 'boss');
