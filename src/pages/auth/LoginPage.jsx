import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faEye, faEyeSlash, faBolt, faEnvelope, faLock } from '@fortawesome/free-solid-svg-icons'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'
import gsap from 'gsap'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const orb1 = useRef(), orb2 = useRef(), orb3 = useRef()
  const { login } = useAuthStore()
  const navigate = useNavigate()

  useEffect(() => {
    const isMobile = window.innerWidth <= 768
    if (!isMobile) {
      gsap.to(orb1.current, { x: 60, y: -40, duration: 6, repeat: -1, yoyo: true, ease: 'sine.inOut' })
      gsap.to(orb2.current, { x: -50, y: 60, duration: 8, repeat: -1, yoyo: true, ease: 'sine.inOut' })
      gsap.to(orb3.current, { x: 40, y: 30, duration: 7, repeat: -1, yoyo: true, ease: 'sine.inOut' })
    }
  }, [])

  const handleLogin = async (e) => {
    e?.preventDefault()
    if (!email || !password) return toast.error('Please fill in all fields')
    setLoading(true)
    const result = await login(email, password)
    setLoading(false)
    if (result?.error) {
      toast.error(typeof result.error === 'string' ? result.error : 'Invalid credentials')
      return
    }
    toast.success('Welcome back!')
    navigate('/')
  }

  const demos = [
    { label: 'Boss', email: 'boss@nexusagency.com', color: '#ef4444' },
    { label: 'Manager', email: 'dev.manager@nexusagency.com', color: '#fb923c' },
    { label: 'Employee', email: 'ali.hassan@nexusagency.com', color: '#3BBA9C' },
  ]

  return (
    <div style={{
      minHeight: '100vh', display: 'flex',
      background: 'var(--navy-dark)',
      position: 'relative', overflow: 'hidden',
    }}>
      {/* Orbs */}
      <div ref={orb1} style={{ position: 'absolute', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(59,186,156,0.12) 0%, transparent 70%)', top: '-10%', right: '15%', pointerEvents: 'none' }} />
      <div ref={orb2} style={{ position: 'absolute', width: 250, height: 250, borderRadius: '50%', background: 'radial-gradient(circle, rgba(96,165,250,0.1) 0%, transparent 70%)', bottom: '10%', left: '10%', pointerEvents: 'none' }} />
      <div ref={orb3} style={{ position: 'absolute', width: 180, height: 180, borderRadius: '50%', background: 'radial-gradient(circle, rgba(167,139,250,0.1) 0%, transparent 70%)', top: '50%', right: '5%', pointerEvents: 'none' }} />

      {/* Left panel — hidden on mobile */}
      <div className="login-left-panel" style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        justifyContent: 'center', alignItems: 'flex-start',
        padding: '3rem 4rem',
        borderRight: '1px solid var(--border)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', marginBottom: '2.5rem' }}>
          <div style={{ width: 44, height: 44, background: 'linear-gradient(135deg,var(--teal),var(--teal-dark))', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'var(--shadow-teal)' }}>
            <FontAwesomeIcon icon={faBolt} style={{ color: 'var(--navy-dark)', fontSize: '1.1rem' }} />
          </div>
          <div>
            <div style={{ fontSize: '1.3rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>Nexus Agency</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--teal)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Management System</div>
          </div>
        </div>
        <h1 style={{ fontSize: '2.25rem', fontWeight: 800, lineHeight: 1.2, marginBottom: '1rem', fontFamily: 'var(--font-display)' }}>
          Manage your<br /><span style={{ color: 'var(--teal)' }}>agency smarter</span>
        </h1>
        <p style={{ color: 'var(--gray-300)', fontSize: '0.95rem', lineHeight: 1.7, maxWidth: 380, marginBottom: '2.5rem' }}>
          Tasks, attendance, salaries, and daily reports — all in one place for your whole team.
        </p>
        {[
          { icon: '✅', text: 'Real-time task management' },
          { icon: '📊', text: 'Salary & payslip generation' },
          { icon: '📅', text: 'Attendance tracking with OT' },
          { icon: '📋', text: 'Daily manager summaries' },
        ].map(f => (
          <div key={f.text} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '1rem' }}>{f.icon}</span>
            <span style={{ fontSize: '0.88rem', color: 'var(--gray-200)' }}>{f.text}</span>
          </div>
        ))}
      </div>

      {/* Right panel — login form */}
      <div style={{
        width: '100%', maxWidth: 460,
        display: 'flex', flexDirection: 'column',
        justifyContent: 'center', padding: '2rem 2.5rem',
      }}>
        {/* Mobile logo */}
        <div className="login-mobile-logo" style={{
          display: 'none', alignItems: 'center', gap: '0.75rem',
          marginBottom: '1.75rem',
        }}>
          <div style={{ width: 38, height: 38, background: 'linear-gradient(135deg,var(--teal),var(--teal-dark))', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FontAwesomeIcon icon={faBolt} style={{ color: 'var(--navy-dark)', fontSize: '0.95rem' }} />
          </div>
          <div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>Nexus Agency</div>
            <div style={{ fontSize: '0.65rem', color: 'var(--teal)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Management System</div>
          </div>
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.35rem', fontFamily: 'var(--font-display)' }}>Sign in</h2>
          <p style={{ color: 'var(--gray-400)', fontSize: '0.85rem', marginBottom: '1.75rem' }}>Welcome back! Enter your credentials below.</p>

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label className="input-label">Email</label>
              <div style={{ position: 'relative' }}>
                <FontAwesomeIcon icon={faEnvelope} style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)', fontSize: '0.8rem', pointerEvents: 'none' }} />
                <input className="input-field" type="email" placeholder="you@nexusagency.com"
                  value={email} onChange={e => setEmail(e.target.value)}
                  style={{ paddingLeft: '2.5rem' }} autoComplete="email" />
              </div>
            </div>
            <div>
              <label className="input-label">Password</label>
              <div style={{ position: 'relative' }}>
                <FontAwesomeIcon icon={faLock} style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)', fontSize: '0.8rem', pointerEvents: 'none' }} />
                <input className="input-field" type={showPass ? 'text' : 'password'} placeholder="••••••••"
                  value={password} onChange={e => setPassword(e.target.value)}
                  style={{ paddingLeft: '2.5rem', paddingRight: '2.75rem' }} autoComplete="current-password" />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  style={{ position: 'absolute', right: '0.9rem', top: '50%', transform: 'translateY(-50%)', background: 'none', color: 'var(--gray-400)', padding: 0 }}>
                  <FontAwesomeIcon icon={showPass ? faEyeSlash : faEye} style={{ fontSize: '0.8rem' }} />
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading}
              style={{ width: '100%', justifyContent: 'center', padding: '0.75rem', marginTop: '0.25rem', fontSize: '0.9rem' }}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Demo credentials */}
          <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--surface-2)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
            <p style={{ fontSize: '0.72rem', color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.625rem', fontWeight: 600 }}>
              Demo Credentials (password: role + "123")
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {demos.map(d => (
                <button key={d.label} type="button"
                  onClick={() => { setEmail(d.email); setPassword(d.label.toLowerCase() + '123') }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.625rem',
                    padding: '0.45rem 0.7rem', background: 'var(--surface)',
                    border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)',
                    transition: 'var(--transition)', textAlign: 'left',
                  }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: d.color, flexShrink: 0 }} />
                  <span style={{ fontSize: '0.78rem', color: 'var(--gray-300)', fontWeight: 500 }}>{d.label}</span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--gray-500)', flex: 1 }}>{d.email}</span>
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Responsive login styles */}
      <style>{`
        @media (max-width: 768px) {
          .login-left-panel { display: none !important; }
          .login-mobile-logo { display: flex !important; }
        }
        @media (max-width: 480px) {
          .login-right-panel { padding: 1.5rem !important; }
        }
      `}</style>
    </div>
  )
}
