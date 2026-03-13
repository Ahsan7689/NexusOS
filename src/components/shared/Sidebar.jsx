import { useEffect } from 'react'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faBolt, faChevronLeft, faChevronRight, faSignOutAlt, faTimes
} from '@fortawesome/free-solid-svg-icons'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

export default function Sidebar({ navItems, collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const { profile, logout } = useAuthStore()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => { setMobileOpen?.(false) }, [location.pathname])

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') setMobileOpen?.(false) }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
    toast.success('Signed out successfully')
  }

  const roleColors = { boss: '#ef4444', manager: '#fb923c', employee: 'var(--teal)' }

  const SidebarContent = ({ isDrawer = false }) => (
    <div style={{
      height: '100%', display: 'flex', flexDirection: 'column',
      background: 'var(--surface)',
      borderRight: isDrawer ? 'none' : '1px solid var(--border)',
    }}>
      {/* Logo */}
      <div style={{
        padding: '1rem 1.125rem',
        borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', gap: '0.75rem',
        minHeight: 60,
        justifyContent: (collapsed && !isDrawer) ? 'center' : 'flex-start',
      }}>
        <div style={{
          width: 34, height: 34, flexShrink: 0,
          background: 'linear-gradient(135deg, var(--teal), var(--teal-dark))',
          borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: 'var(--shadow-teal)',
        }}>
          <FontAwesomeIcon icon={faBolt} style={{ color: 'var(--navy-dark)', fontSize: '0.85rem' }} />
        </div>
        <AnimatePresence>
          {(!collapsed || isDrawer) && (
            <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.2 }} style={{ flex: 1 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '0.95rem', lineHeight: 1 }}>Nexus</div>
              <div style={{ fontSize: '0.62rem', color: 'var(--teal)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Agency</div>
            </motion.div>
          )}
        </AnimatePresence>
        {isDrawer && (
          <button onClick={() => setMobileOpen(false)} style={{
            background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)',
            borderRadius: 7, width: 30, height: 30,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'var(--gray-300)', flexShrink: 0,
          }}>
            <FontAwesomeIcon icon={faTimes} style={{ fontSize: '0.75rem' }} />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '0.5rem', overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {navItems.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end}
            style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: '0.75rem',
              padding: '0.6rem 0.8rem', borderRadius: 'var(--radius-sm)',
              color: isActive ? 'var(--teal)' : 'var(--gray-300)',
              background: isActive ? 'rgba(59,186,156,0.1)' : 'transparent',
              border: isActive ? '1px solid rgba(59,186,156,0.2)' : '1px solid transparent',
              transition: 'var(--transition)', whiteSpace: 'nowrap', overflow: 'hidden',
              textDecoration: 'none', position: 'relative',
              justifyContent: (collapsed && !isDrawer) ? 'center' : 'flex-start',
            })}>
            {({ isActive }) => (
              <>
                <FontAwesomeIcon icon={item.icon} style={{ fontSize: '0.88rem', flexShrink: 0, color: isActive ? 'var(--teal)' : 'var(--gray-400)' }} />
                <AnimatePresence>
                  {(!collapsed || isDrawer) && (
                    <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      style={{ fontSize: '0.85rem', fontWeight: isActive ? 600 : 400 }}>
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
                {item.badge > 0 && (
                  <span style={{
                    position: 'absolute', right: (collapsed && !isDrawer) ? 4 : 10,
                    top: '50%', transform: 'translateY(-50%)',
                    background: 'var(--teal)', color: 'var(--navy-dark)',
                    borderRadius: 100, fontSize: '0.6rem', fontWeight: 700,
                    padding: '1px 5px', minWidth: 16, textAlign: 'center',
                  }}>{item.badge}</span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div style={{ borderTop: '1px solid var(--border)', padding: '0.5rem' }}>
        {!isDrawer && (
          <button onClick={() => setCollapsed(!collapsed)} style={{
            width: '100%', display: 'flex', alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'flex-end',
            padding: '0.375rem 0.8rem', background: 'none', color: 'var(--gray-400)',
            borderRadius: 'var(--radius-sm)', marginBottom: '0.375rem', transition: 'var(--transition)',
          }}>
            <FontAwesomeIcon icon={collapsed ? faChevronRight : faChevronLeft} style={{ fontSize: '0.7rem' }} />
          </button>
        )}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '0.6rem',
          padding: '0.6rem 0.75rem', borderRadius: 'var(--radius-sm)',
          background: 'var(--surface-2)', overflow: 'hidden',
          justifyContent: (collapsed && !isDrawer) ? 'center' : 'flex-start',
        }}>
          <div style={{
            width: 28, height: 28, flexShrink: 0,
            background: `${roleColors[profile?.role] || 'var(--teal)'}22`,
            border: `2px solid ${roleColors[profile?.role] || 'var(--teal)'}`,
            borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.68rem', fontWeight: 700, color: roleColors[profile?.role] || 'var(--teal)',
          }}>
            {profile?.full_name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <AnimatePresence>
            {(!collapsed || isDrawer) && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ flex: 1, overflow: 'hidden' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{profile?.full_name}</div>
                <div style={{ fontSize: '0.62rem', color: roleColors[profile?.role] || 'var(--teal)', textTransform: 'capitalize' }}>{profile?.role}</div>
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {(!collapsed || isDrawer) && (
              <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={handleLogout} style={{ background: 'none', color: 'var(--gray-400)', padding: '0.2rem', flexShrink: 0 }} title="Sign out">
                <FontAwesomeIcon icon={faSignOutAlt} style={{ fontSize: '0.76rem' }} />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <motion.aside className="desktop-sidebar"
        animate={{ width: collapsed ? 68 : 236 }}
        transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
        style={{ height: '100vh', position: 'fixed', left: 0, top: 0, zIndex: 100, overflow: 'hidden' }}>
        <SidebarContent isDrawer={false} />
      </motion.aside>

      {/* Mobile backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div className="mobile-backdrop"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
            style={{ position: 'fixed', inset: 0, background: 'rgba(14,16,32,0.8)', backdropFilter: 'blur(4px)', zIndex: 200 }} />
        )}
      </AnimatePresence>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div className="mobile-drawer"
            initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
            transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
            style={{ position: 'fixed', left: 0, top: 0, width: 256, height: '100vh', zIndex: 300, overflow: 'hidden', boxShadow: '4px 0 32px rgba(0,0,0,0.5)' }}>
            <SidebarContent isDrawer={true} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
