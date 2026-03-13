import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from '../shared/Sidebar'
import TopBar from '../shared/TopBar'
import {
  faHome, faTasks, faCalendarCheck,
  faMoneyBill, faUser
} from '@fortawesome/free-solid-svg-icons'

const navItems = [
  { to: '/employee', end: true, icon: faHome, label: 'Dashboard' },
  { to: '/employee/tasks', icon: faTasks, label: 'My Tasks' },
  { to: '/employee/attendance', icon: faCalendarCheck, label: 'Attendance' },
  { to: '/employee/salary', icon: faMoneyBill, label: 'My Salary' },
  { to: '/employee/profile', icon: faUser, label: 'Profile' },
]

const pageTitles = {
  '/employee': { title: 'My Dashboard', subtitle: 'Your personal workspace' },
  '/employee/tasks': { title: 'My Tasks', subtitle: 'Tasks assigned to you' },
  '/employee/attendance': { title: 'Attendance', subtitle: 'Your attendance records' },
  '/employee/salary': { title: 'My Salary', subtitle: 'Earnings & payslips' },
  '/employee/profile': { title: 'My Profile', subtitle: 'Personal information' },
}

export default function EmployeeLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const pageInfo = pageTitles[location.pathname] || { title: 'Employee Panel', subtitle: '' }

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
