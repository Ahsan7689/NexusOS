import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from '../shared/Sidebar'
import TopBar from '../shared/TopBar'
import {
  faChartBar, faUsers, faTasks,
  faCalendarCheck, faMoneyBill, faFileAlt
} from '@fortawesome/free-solid-svg-icons'

const navItems = [
  { to: '/manager', end: true, icon: faChartBar, label: 'Dashboard' },
  { to: '/manager/team', icon: faUsers, label: 'My Team' },
  { to: '/manager/tasks', icon: faTasks, label: 'Tasks' },
  { to: '/manager/attendance', icon: faCalendarCheck, label: 'Attendance' },
  { to: '/manager/salaries', icon: faMoneyBill, label: 'Salaries' },
  { to: '/manager/summary', icon: faFileAlt, label: 'Daily Summary' },
]

const pageTitles = {
  '/manager': { title: 'Team Dashboard', subtitle: 'Manage your department' },
  '/manager/team': { title: 'My Team', subtitle: 'Team members & profiles' },
  '/manager/tasks': { title: 'Task Management', subtitle: 'Assign and track tasks' },
  '/manager/attendance': { title: 'Attendance', subtitle: 'Mark and review attendance' },
  '/manager/salaries': { title: 'Team Salaries', subtitle: 'Salary packages for your team' },
  '/manager/summary': { title: 'Daily Summary', subtitle: 'Submit daily report to boss' },
}

export default function ManagerLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const pageInfo = pageTitles[location.pathname] || { title: 'Manager Panel', subtitle: '' }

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
