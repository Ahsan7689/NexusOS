import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faBell, faTimes, faBars } from '@fortawesome/free-solid-svg-icons'
import { useAuthStore } from '../../store/authStore'
import { supabase } from '../../lib/supabase'
import { format } from 'date-fns'

export default function TopBar({ title, subtitle, onMenuClick }) {
  const { profile } = useAuthStore()
  const [notifications, setNotifications] = useState([])
  const [showNotifs, setShowNotifs] = useState(false)

  useEffect(() => {
    fetchNotifications()
    const channel = supabase.channel('notifications_topbar')
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'notifications',
        filter: `recipient_id=eq.${profile?.id}`
      }, (payload) => { setNotifications(prev => [payload.new, ...prev]) })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [profile?.id])

  const fetchNotifications = async () => {
    if (!profile?.id) return
    const { data } = await supabase.from('notifications').select('*')
      .eq('recipient_id', profile.id).order('created_at', { ascending: false }).limit(20)
    if (data) setNotifications(data)
  }

  const markAllRead = async () => {
    await supabase.from('notifications').update({ is_read: true }).eq('recipient_id', profile.id)
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
  }

  const unreadCount = notifications.filter(n => !n.is_read).length

  return (
    <div style={{
      height: 60,
      background: 'var(--surface)',
      borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center',
      padding: '0 1rem',
      gap: '0.75rem',
      position: 'sticky', top: 0, zIndex: 50,
    }}>
      {/* Hamburger — mobile only */}
      <button
        className="mobile-menu-btn"
        onClick={onMenuClick}
        style={{
          display: 'none',
          width: 36, height: 36,
          background: 'var(--surface-2)',
          border: '1px solid var(--border)',
          borderRadius: 8,
          alignItems: 'center', justifyContent: 'center',
          color: 'var(--gray-300)', flexShrink: 0,
        }}
      >
        <FontAwesomeIcon icon={faBars} style={{ fontSize: '0.9rem' }} />
      </button>

      {/* Title */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <h2 style={{
          fontSize: '1rem', fontWeight: 700,
          fontFamily: 'var(--font-display)', lineHeight: 1,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>
          {title}
        </h2>
        {subtitle && (
          <p className="topbar-subtitle" style={{ fontSize: '0.72rem', color: 'var(--gray-400)', marginTop: 1 }}>{subtitle}</p>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
        {/* Date — hidden on small screens */}
        <div className="topbar-date" style={{
          padding: '0.3rem 0.7rem',
          background: 'var(--surface-2)',
          borderRadius: 'var(--radius-sm)',
          fontSize: '0.72rem',
          color: 'var(--gray-300)',
          border: '1px solid var(--border)',
          whiteSpace: 'nowrap',
        }}>
          {format(new Date(), 'EEE, dd MMM yyyy')}
        </div>

        {/* Notifications */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setShowNotifs(!showNotifs)}
            style={{
              width: 36, height: 36,
              background: showNotifs ? 'rgba(59,186,156,0.1)' : 'var(--surface-2)',
              border: `1px solid ${showNotifs ? 'var(--teal)' : 'var(--border)'}`,
              borderRadius: 'var(--radius-sm)',
              color: showNotifs ? 'var(--teal)' : 'var(--gray-300)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'var(--transition)', position: 'relative',
            }}
          >
            <FontAwesomeIcon icon={faBell} style={{ fontSize: '0.82rem' }} />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute', top: -4, right: -4,
                background: '#ef4444', color: '#fff', borderRadius: '50%',
                width: 15, height: 15, fontSize: '0.6rem', fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {showNotifs && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                style={{
                  position: 'fixed',
                  right: 12, top: 68,
                  width: 'min(320px, calc(100vw - 24px))',
                  background: 'var(--surface)', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-lg)',
                  overflow: 'hidden', zIndex: 200,
                }}
              >
                <div style={{
                  padding: '0.8rem 1rem', borderBottom: '1px solid var(--border)',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                }}>
                  <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                    Notifications {unreadCount > 0 && <span style={{ color: 'var(--teal)' }}>({unreadCount})</span>}
                  </span>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {unreadCount > 0 && (
                      <button onClick={markAllRead} style={{ background: 'none', color: 'var(--teal)', fontSize: '0.72rem', padding: '0.15rem 0.4rem', borderRadius: 4 }}>
                        Mark all read
                      </button>
                    )}
                    <button onClick={() => setShowNotifs(false)} style={{ background: 'none', color: 'var(--gray-400)' }}>
                      <FontAwesomeIcon icon={faTimes} style={{ fontSize: '0.75rem' }} />
                    </button>
                  </div>
                </div>
                <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                  {notifications.length === 0 ? (
                    <div style={{ padding: '1.75rem', textAlign: 'center', color: 'var(--gray-400)', fontSize: '0.85rem' }}>No notifications</div>
                  ) : notifications.map(n => (
                    <div key={n.id} style={{
                      padding: '0.8rem 1rem', borderBottom: '1px solid var(--border)',
                      background: n.is_read ? 'transparent' : 'rgba(59,186,156,0.03)',
                      display: 'flex', gap: '0.625rem', alignItems: 'flex-start',
                    }}>
                      {!n.is_read && <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--teal)', marginTop: 5, flexShrink: 0 }} />}
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.78rem', fontWeight: 600, marginBottom: 2 }}>{n.title}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--gray-400)' }}>{n.message}</div>
                        <div style={{ fontSize: '0.68rem', color: 'var(--gray-500)', marginTop: 3 }}>
                          {format(new Date(n.created_at), 'MMM dd, HH:mm')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
