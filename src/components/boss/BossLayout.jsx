import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from '../shared/Sidebar'
import TopBar from '../shared/TopBar'
import {
  faChartBar, faUsers, faUserTie, faTasks,
  faMoneyBill, faCalendarCheck, faFileAlt, faCog
} from '@fortawesome/free-solid-svg-icons'

const navItems = [
  { to: '/boss', end: true, icon: faChartBar, label: 'Dashboard' },
  { to: '/boss/teams', icon: faUserTie, label: 'Managers' },
  { to: '/boss/employees', icon: faUsers, label: 'Employees' },
  { to: '/boss/tasks', icon: faTasks, label: 'All Tasks' },
  { to: '/boss/salaries', icon: faMoneyBill, label: 'Salaries' },
  { to: '/boss/attendance', icon: faCalendarCheck, label: 'Attendance' },
  { to: '/boss/summaries', icon: faFileAlt, label: 'Summaries' },
  { to: '/boss/settings', icon: faCog, label: 'Settings' },
]

const pageTitles = {
  '/boss': { title: 'Overview', subtitle: 'Full agency control center' },
  '/boss/teams': { title: 'Managers', subtitle: 'Manage department managers' },
  '/boss/employees': { title: 'Employees', subtitle: 'All agency employees' },
  '/boss/tasks': { title: 'All Tasks', subtitle: 'Agency-wide task overview' },
  '/boss/salaries': { title: 'Salaries', subtitle: 'Salary packages & payroll' },
  '/boss/attendance': { title: 'Attendance', subtitle: 'Attendance tracking' },
  '/boss/summaries': { title: 'Summaries', subtitle: 'Manager daily reports' },
  '/boss/settings': { title: 'Settings', subtitle: 'Agency configuration' },
}

export default function BossLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const pageInfo = pageTitles[location.pathname] || { title: 'Dashboard', subtitle: '' }

  return (
    <div className="app-layout">
      <Sidebar navItems={navItems} collapsed={collapsed} setCollapsed={setCollapsed}
        mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <main className="app-main" style={{ marginLeft: collapsed ? 68 : 236 }}>
        <TopBar title={pageInfo.title} subtitle={pageInfo.subtitle} onMenuClick={() => setMobileOpen(true)} />
        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
