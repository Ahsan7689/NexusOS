<div align="center">

<img src="https://img.shields.io/badge/version-1.0.0-3BBA9C?style=for-the-badge" />
<img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
<img src="https://img.shields.io/badge/Supabase-Backend-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" />
<img src="https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white" />
<img src="https://img.shields.io/badge/license-MIT-fb923c?style=for-the-badge" />

<br /><br />

```
███╗   ██╗███████╗██╗  ██╗██╗   ██╗███████╗
████╗  ██║██╔════╝╚██╗██╔╝██║   ██║██╔════╝
██╔██╗ ██║█████╗   ╚███╔╝ ██║   ██║███████╗
██║╚██╗██║██╔══╝   ██╔██╗ ██║   ██║╚════██║
██║ ╚████║███████╗██╔╝ ██╗╚██████╔╝███████║
╚═╝  ╚═══╝╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚══════╝
         A G E N C Y   O S
```

### A full-stack agency management platform — built for teams who mean business.

<br />

[🚀 Features](#-features) · [🧱 Tech Stack](#-tech-stack) · [📦 Installation](#-installation) · [🗄️ Database](#️-database-setup) · [👥 Roles](#-user-roles) · [📁 Project Structure](#-project-structure) · [🚢 Deployment](#-deployment)

<br />

---

</div>

## ✨ Overview

**Nexus Agency OS** is a modern, role-based agency management system designed to bring clarity to everything from task tracking and attendance to payroll and team reporting — all in one sleek, dark-themed dashboard.

Built with **React 18**, **Supabase**, and a full animation stack, it supports three distinct user roles — **Boss**, **Manager**, and **Employee** — each with their own tailored workspace and permissions.

> Think of it as the operating system for your agency.

<br />

---

## 🚀 Features

### 🔐 Authentication & Role System
- Secure email/password login via Supabase Auth
- Three-tier role hierarchy: **Boss → Manager → Employee**
- Protected routes per role — no accidental cross-access
- Persistent sessions with auto token refresh

---

### 👔 Boss Dashboard
Full agency-wide visibility and control.

| Module | What you can do |
|---|---|
| **Overview** | Live stats — total employees, managers, tasks completed, pending work |
| **People** | Add, edit, and deactivate any employee or manager across all departments |
| **Managers** | View all department managers with their team members in expandable cards |
| **All Tasks** | See every task across all teams with status, priority, and progress |
| **Salaries** | Set monthly salary packages, view per-day/half-day breakdowns, generate PDF payslips |
| **Attendance** | Full attendance log across all departments with date filtering |
| **Summaries** | Read daily summaries submitted by managers |
| **Settings** | Manage agency-level preferences |

---

### 🧑‍💼 Manager Dashboard
Focused tools for running your team efficiently.

| Module | What you can do |
|---|---|
| **Dashboard** | Team stats, today's attendance snapshot, task status chart |
| **My Team** | View, add, and edit team members — salary and joining info included |
| **Tasks** | Create and assign tasks with priority, due date, and progress tracking |
| **Attendance** | Mark daily attendance (Present / Absent / Half Day / Leave / Holiday) |
| **Salaries** | Set salaries for team members, export payslips as PDF |
| **Daily Summary** | Submit end-of-day summaries for boss review |

---

### 👷 Employee Dashboard
A clean personal workspace.

| Module | What you can do |
|---|---|
| **Dashboard** | My tasks at a glance, 30-day attendance summary, salary package |
| **My Tasks** | View assigned tasks, update progress, leave comments |
| **Attendance** | Full personal attendance history with earned/absent breakdown |
| **Salary** | View salary package, earned amount calculation, downloadable payslips |
| **Profile** | Personal info, contact details, joining date |

---

### ⚡ Platform Features
- **Real-time updates** — Supabase Realtime subscriptions on tasks, attendance, notifications
- **PDF payslips** — auto-generated with jsPDF + autoTable
- **Smart caching** — 30s in-memory cache prevents redundant fetches
- **Skeleton loading** — content-aware shimmer skeletons on every page
- **Code splitting** — 30+ lazy-loaded chunks, charts and PDFs only load when needed
- **Fully responsive** — mobile drawer sidebar, bottom-sheet modals, collapsible tables
- **Toast notifications** — live feedback on every action

<br />

---

## 🧱 Tech Stack

<div align="center">

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite 5 |
| **Routing** | React Router v6 |
| **Backend / DB** | Supabase (PostgreSQL + Auth + Realtime) |
| **State Management** | Zustand |
| **Animations** | Framer Motion, GSAP, Lenis |
| **Charts** | Recharts |
| **PDF Generation** | jsPDF + jsPDF-AutoTable |
| **Icons** | FontAwesome 6 |
| **Date Utilities** | date-fns |
| **Notifications** | React Hot Toast |
| **Styling** | Custom CSS with CSS variables |
| **Font** | Poppins (Google Fonts) |

</div>

<br />

---

## 📦 Installation

### Prerequisites
- Node.js `>= 18`
- A [Supabase](https://supabase.com) project

### 1. Clone the repository

```bash
git clone https://github.com/your-username/nexus-agency.git
cd nexus-agency
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

```bash
cp .env.example .env
```

Open `.env` and fill in your Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

> You can find these in your Supabase project under **Settings → API**.

### 4. Set up the database

Run the full schema in your Supabase SQL editor:

```bash
# Copy the contents of supabase_schema.sql and run it in Supabase → SQL Editor
```

### 5. Start the dev server

```bash
npm run dev
```

App will be running at `http://localhost:5173`

<br />

---

## 🗄️ Database Setup

The schema (`supabase_schema.sql`) includes:

```
📦 Tables
├── profiles          — All users (boss, manager, employee)
├── salary_packages   — Monthly salary records with auto-calculated per-day/half-day
├── attendance        — Daily attendance with check-in/out and overtime
├── tasks             — Tasks with priority, status, department, and progress
├── task_comments     — Comments thread per task
├── daily_summaries   — Manager-submitted daily reports
├── notifications     — In-app notification system
└── time_slots        — Shift/time slot configurations
```

**Realtime** is enabled on: `tasks`, `notifications`, `attendance`, `daily_summaries`

**Row Level Security (RLS)** is configured on all tables.

> ⚠️ **Supabase Note:** Creating users via `supabase.auth.admin.createUser()` requires the **service role key** — use the Supabase Dashboard to create users manually, or set up a server-side function.

<br />

---

## 👥 User Roles

```
┌─────────────────────────────────────────────┐
│                    BOSS                      │
│   Full access to all data across agency     │
└──────────────────┬──────────────────────────┘
                   │ manages
     ┌─────────────┴─────────────┐
     ▼                           ▼
┌─────────────┐           ┌─────────────┐
│  MANAGER    │           │  MANAGER    │
│  Dev Team   │           │  Design     │
└──────┬──────┘           └──────┬──────┘
       │ manages                 │ manages
  ┌────┴────┐               ┌────┴────┐
  ▼         ▼               ▼         ▼
 [Emp]    [Emp]           [Emp]    [Emp]
```

| Permission | Boss | Manager | Employee |
|---|:---:|:---:|:---:|
| View all departments | ✅ | ❌ | ❌ |
| Manage all employees | ✅ | ❌ | ❌ |
| Manage own team | ✅ | ✅ | ❌ |
| Assign tasks | ✅ | ✅ | ❌ |
| Mark attendance | ✅ | ✅ | ❌ |
| Set salaries | ✅ | ✅ | ❌ |
| View own data | ✅ | ✅ | ✅ |
| Submit task progress | ✅ | ✅ | ✅ |
| Download payslips | ✅ | ✅ | ✅ |

<br />

---

## 📁 Project Structure

```
nexus-agency/
├── public/
│   ├── favicon.svg
│   └── _redirects              # Netlify SPA routing
├── src/
│   ├── components/
│   │   ├── boss/               # BossLayout
│   │   ├── manager/            # ManagerLayout
│   │   ├── employee/           # EmployeeLayout
│   │   └── shared/             # Sidebar, TopBar, Modal, StatCard,
│   │                           # LoadingScreen, SkeletonCard
│   ├── hooks/
│   │   └── useCachedFetch.js   # Smart caching hook (30s TTL)
│   ├── lib/
│   │   └── supabase.js         # Supabase client + in-memory cache
│   ├── pages/
│   │   ├── auth/               # LoginPage
│   │   ├── boss/               # Dashboard, Employees, Teams, Tasks,
│   │   │                       # Salaries, Attendance, Summaries, Settings
│   │   ├── manager/            # Dashboard, Team, Tasks,
│   │   │                       # Attendance, Salaries, Summary
│   │   └── employee/           # Dashboard, Tasks, Attendance,
│   │                           # Salary, Profile
│   ├── store/
│   │   └── authStore.js        # Zustand auth store
│   ├── styles/
│   │   └── globals.css         # Full design system + responsive breakpoints
│   ├── App.jsx                 # Routes, lazy loading, protected routes
│   └── main.jsx
├── supabase_schema.sql         # Full DB schema with RLS + realtime
├── vercel.json                 # Vercel SPA routing config
├── vite.config.js              # Code splitting config
└── .env.example
```

<br />

---

## 🚢 Deployment

### Vercel (Recommended)

```bash
npm run build
```

1. Push to GitHub
2. Import project in [Vercel](https://vercel.com)
3. Add environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
4. Deploy — `vercel.json` handles SPA routing automatically

### Netlify

Same steps — `public/_redirects` handles the SPA routing:
```
/* /index.html 200
```

### Manual

```bash
npm run build
# Upload the /dist folder to any static hosting
```

<br />

---

## 🧩 Key Architecture Decisions

**Smart caching with `useCachedFetch`**
Every page uses a custom hook that serves cached data instantly on revisit (30s TTL), fires a background re-fetch silently, and prevents skeleton flicker on navigation.

**Non-blocking auth initialization**
`getSession()` reads from localStorage (0ms, no network), then `fetchProfile()` runs in the background. The UI unblocks immediately instead of waiting for 2–3 sequential round trips.

**Code splitting by vendor chunk**
Recharts, jsPDF, GSAP, and Supabase each load in their own chunk — the PDF library only downloads when a user actually opens the salary page.

**Two-query pattern instead of nested joins**
All relational data is fetched with two flat `Promise.all` queries and joined in JavaScript — avoids PostgREST FK constraint requirements and is more resilient across different Supabase setups.

<br />

---

## 📸 Screenshots

> Coming soon — add screenshots of Boss Dashboard, Manager view, and Employee portal here.

```
[ Boss Dashboard ]     [ Manager Team ]     [ Employee Tasks ]
      📊                    👥                    ✅
```

<br />

---

## 🛠️ Scripts

```bash
npm run dev       # Start development server (localhost:5173)
npm run build     # Production build → /dist
npm run preview   # Preview production build locally
```

<br />

---

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first to discuss what you'd like to change.

1. Fork the repo
2. Create your branch: `git checkout -b feature/your-feature`
3. Commit: `git commit -m 'feat: add your feature'`
4. Push: `git push origin feature/your-feature`
5. Open a Pull Request

<br />

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

<br />

---

<div align="center">

Built with ⚡ by **[Juff Stack](https://github.com/your-username)**

*Transforming agency chaos into clarity — one dashboard at a time.*

<br />

[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![Framer](https://img.shields.io/badge/Framer_Motion-0055FF?style=flat-square&logo=framer)](https://www.framer.com/motion)

</div>