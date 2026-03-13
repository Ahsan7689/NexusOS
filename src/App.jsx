import { useEffect, lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Lenis from 'lenis'
import { useAuthStore } from './store/authStore'
import LoadingScreen from './components/shared/LoadingScreen'

// ── Lazy-loaded layouts (code split per role) ──
const BossLayout     = lazy(() => import('./components/boss/BossLayout'))
const ManagerLayout  = lazy(() => import('./components/manager/ManagerLayout'))
const EmployeeLayout = lazy(() => import('./components/employee/EmployeeLayout'))

// ── Lazy-loaded pages ──
const LoginPage        = lazy(() => import('./pages/auth/LoginPage'))

const BossDashboard  = lazy(() => import('./pages/boss/BossDashboard'))
const BossTeams      = lazy(() => import('./pages/boss/BossTeams'))
const BossEmployees  = lazy(() => import('./pages/boss/BossEmployees'))
const BossTasks      = lazy(() => import('./pages/boss/BossTasks'))
const BossSalaries   = lazy(() => import('./pages/boss/BossSalaries'))
const BossAttendance = lazy(() => import('./pages/boss/BossAttendance'))
const BossSummaries  = lazy(() => import('./pages/boss/BossSummaries'))
const BossSettings   = lazy(() => import('./pages/boss/BossSettings'))

const ManagerDashboard = lazy(() => import('./pages/manager/ManagerDashboard'))
const ManagerTeam      = lazy(() => import('./pages/manager/ManagerTeam'))
const ManagerTasks     = lazy(() => import('./pages/manager/ManagerTasks'))
const ManagerAttendance= lazy(() => import('./pages/manager/ManagerAttendance'))
const ManagerSalaries  = lazy(() => import('./pages/manager/ManagerSalaries'))
const ManagerSummary   = lazy(() => import('./pages/manager/ManagerSummary'))

const EmployeeDashboard = lazy(() => import('./pages/employee/EmployeeDashboard'))
const EmployeeTasks     = lazy(() => import('./pages/employee/EmployeeTasks'))
const EmployeeAttendance= lazy(() => import('./pages/employee/EmployeeAttendance'))
const EmployeeSalary    = lazy(() => import('./pages/employee/EmployeeSalary'))
const EmployeeProfile   = lazy(() => import('./pages/employee/EmployeeProfile'))

// ── Skeleton page fallback (shown while lazy chunk loads) ──
function PageSkeleton() {
  return (
    <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Title bar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <div className="skeleton" style={{ height: 28, width: 220, borderRadius: 8 }} />
        <div className="skeleton" style={{ height: 16, width: 160, borderRadius: 6 }} />
      </div>
      {/* Stat cards */}
      <div className="grid-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div className="skeleton" style={{ height: 36, width: 36, borderRadius: 8 }} />
            <div className="skeleton" style={{ height: 32, width: '60%', borderRadius: 6 }} />
            <div className="skeleton" style={{ height: 14, width: '40%', borderRadius: 4 }} />
          </div>
        ))}
      </div>
      {/* Content rows */}
      <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: '1.25rem' }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', minHeight: 280 }}>
          <div className="skeleton" style={{ height: 20, width: 160, borderRadius: 6 }} />
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 44, borderRadius: 8 }} />
          ))}
        </div>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', minHeight: 280 }}>
          <div className="skeleton" style={{ height: 20, width: 140, borderRadius: 6 }} />
          {[...Array(4)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 56, borderRadius: 8 }} />
          ))}
        </div>
      </div>
    </div>
  )
}

function ProtectedRoute({ children, allowedRoles }) {
  const { user, profile, loading } = useAuthStore()
  if (loading) return <LoadingScreen />
  if (!user || !profile) return <Navigate to="/login" replace />
  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    const redirect = profile.role === 'boss' ? '/boss' : profile.role === 'manager' ? '/manager' : '/employee'
    return <Navigate to={redirect} replace />
  }
  return children
}

function RoleRedirect() {
  const { profile, loading } = useAuthStore()
  if (loading) return <LoadingScreen />
  if (!profile) return <Navigate to="/login" replace />
  if (profile.role === 'boss') return <Navigate to="/boss" replace />
  if (profile.role === 'manager') return <Navigate to="/manager" replace />
  return <Navigate to="/employee" replace />
}

export default function App() {
  const { initialize } = useAuthStore()

  useEffect(() => {
    initialize()

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smooth: true,
    })
    function raf(time) { lenis.raf(time); requestAnimationFrame(raf) }
    requestAnimationFrame(raf)
    return () => lenis.destroy()
  }, [])

  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#3a3d5c',
            color: '#fff',
            border: '1px solid rgba(59,186,156,0.3)',
            fontFamily: "'Poppins', sans-serif",
          },
          success: { iconTheme: { primary: '#3BBA9C', secondary: '#fff' } },
          error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
        }}
      />
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<RoleRedirect />} />

          {/* Boss */}
          <Route path="/boss" element={<ProtectedRoute allowedRoles={['boss']}><BossLayout /></ProtectedRoute>}>
            <Route index element={<Suspense fallback={<PageSkeleton />}><BossDashboard /></Suspense>} />
            <Route path="teams"      element={<Suspense fallback={<PageSkeleton />}><BossTeams /></Suspense>} />
            <Route path="employees"  element={<Suspense fallback={<PageSkeleton />}><BossEmployees /></Suspense>} />
            <Route path="tasks"      element={<Suspense fallback={<PageSkeleton />}><BossTasks /></Suspense>} />
            <Route path="salaries"   element={<Suspense fallback={<PageSkeleton />}><BossSalaries /></Suspense>} />
            <Route path="attendance" element={<Suspense fallback={<PageSkeleton />}><BossAttendance /></Suspense>} />
            <Route path="summaries"  element={<Suspense fallback={<PageSkeleton />}><BossSummaries /></Suspense>} />
            <Route path="settings"   element={<Suspense fallback={<PageSkeleton />}><BossSettings /></Suspense>} />
          </Route>

          {/* Manager */}
          <Route path="/manager" element={<ProtectedRoute allowedRoles={['manager']}><ManagerLayout /></ProtectedRoute>}>
            <Route index element={<Suspense fallback={<PageSkeleton />}><ManagerDashboard /></Suspense>} />
            <Route path="team"       element={<Suspense fallback={<PageSkeleton />}><ManagerTeam /></Suspense>} />
            <Route path="tasks"      element={<Suspense fallback={<PageSkeleton />}><ManagerTasks /></Suspense>} />
            <Route path="attendance" element={<Suspense fallback={<PageSkeleton />}><ManagerAttendance /></Suspense>} />
            <Route path="salaries"   element={<Suspense fallback={<PageSkeleton />}><ManagerSalaries /></Suspense>} />
            <Route path="summary"    element={<Suspense fallback={<PageSkeleton />}><ManagerSummary /></Suspense>} />
          </Route>

          {/* Employee */}
          <Route path="/employee" element={<ProtectedRoute allowedRoles={['employee']}><EmployeeLayout /></ProtectedRoute>}>
            <Route index element={<Suspense fallback={<PageSkeleton />}><EmployeeDashboard /></Suspense>} />
            <Route path="tasks"      element={<Suspense fallback={<PageSkeleton />}><EmployeeTasks /></Suspense>} />
            <Route path="attendance" element={<Suspense fallback={<PageSkeleton />}><EmployeeAttendance /></Suspense>} />
            <Route path="salary"     element={<Suspense fallback={<PageSkeleton />}><EmployeeSalary /></Suspense>} />
            <Route path="profile"    element={<Suspense fallback={<PageSkeleton />}><EmployeeProfile /></Suspense>} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
