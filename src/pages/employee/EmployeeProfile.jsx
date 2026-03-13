import { useState } from 'react'
import { motion } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faUser, faLock, faSave, faEnvelope, faPhone, faMapMarker, faBriefcase, faCalendar } from '@fortawesome/free-solid-svg-icons'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

export default function EmployeeProfile() {
  const { profile, updateProfile } = useAuthStore()
  const [form, setForm] = useState({ full_name: profile?.full_name || '', phone: profile?.phone || '', address: profile?.address || '' })
  const [passForm, setPassForm] = useState({ newPass: '', confirm: '' })
  const [saving, setSaving] = useState(false)
  const [savingPass, setSavingPass] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    const { error } = await supabase.from('profiles').update({ full_name: form.full_name, phone: form.phone, address: form.address }).eq('id', profile.id)
    if (!error) { toast.success('Profile updated!'); updateProfile(form) }
    else toast.error(error.message)
    setSaving(false)
  }

  const handlePasswordChange = async () => {
    if (!passForm.newPass || passForm.newPass !== passForm.confirm) return toast.error('Passwords do not match')
    if (passForm.newPass.length < 6) return toast.error('Minimum 6 characters')
    setSavingPass(true)
    const { error } = await supabase.auth.updateUser({ password: passForm.newPass })
    if (!error) { toast.success('Password updated!'); setPassForm({ newPass: '', confirm: '' }) }
    else toast.error(error.message)
    setSavingPass(false)
  }

  const roleColor = { boss: '#ef4444', manager: '#fb923c', employee: 'var(--teal)' }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: 680 }}>
      <div>
        <h1 className="page-title">My Profile</h1>
        <p className="page-subtitle">View and update your personal information</p>
      </div>

      {/* Profile card */}
      <motion.div className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        style={{ display: 'flex', alignItems: 'flex-start', gap: '1.5rem' }}>
        <div style={{
          width: 80, height: 80, borderRadius: '50%', flexShrink: 0,
          background: `${roleColor[profile?.role]}22`,
          border: `3px solid ${roleColor[profile?.role]}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '2rem', fontWeight: 800, color: roleColor[profile?.role],
          fontFamily: 'var(--font-display)',
        }}>
          {profile?.full_name?.charAt(0)?.toUpperCase()}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, fontFamily: 'var(--font-display)' }}>{profile?.full_name}</div>
          <div style={{ fontSize: '0.875rem', color: 'var(--gray-400)', marginTop: '0.2rem' }}>{profile?.email}</div>
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.625rem', flexWrap: 'wrap' }}>
            <span className="badge badge-teal" style={{ textTransform: 'capitalize' }}>{profile?.role}</span>
            {profile?.department && (
              <span className="badge badge-blue" style={{ textTransform: 'capitalize' }}>{profile.department.replace('_', ' ')}</span>
            )}
            <span className="badge" style={{ background: profile?.is_active ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)', color: profile?.is_active ? '#22c55e' : '#ef4444' }}>
              {profile?.is_active ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>
      </motion.div>

      {/* Info cards (read-only) */}
      <motion.div className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '1rem' }}>Account Information</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.875rem' }}>
          {[
            { icon: faEnvelope, label: 'Email', val: profile?.email },
            { icon: faBriefcase, label: 'Department', val: profile?.department?.replace('_', ' ') || '—' },
            { icon: faCalendar, label: 'Joining Date', val: profile?.joining_date ? format(new Date(profile.joining_date), 'MMMM dd, yyyy') : '—' },
            { icon: faUser, label: 'Role', val: profile?.role },
          ].map(item => (
            <div key={item.label} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', padding: '0.75rem', background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)' }}>
              <FontAwesomeIcon icon={item.icon} style={{ color: 'var(--teal)', marginTop: 2, fontSize: '0.85rem' }} />
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{item.label}</div>
                <div style={{ fontSize: '0.875rem', fontWeight: 500, textTransform: 'capitalize', marginTop: '0.15rem' }}>{item.val}</div>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Editable fields */}
      <motion.div className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
          <FontAwesomeIcon icon={faUser} style={{ color: 'var(--teal)' }} />
          <h3 style={{ fontFamily: 'var(--font-display)' }}>Edit Profile</h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label className="input-label">Full Name</label>
            <input className="input-field" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div>
            <label className="input-label">Phone Number</label>
            <input className="input-field" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+92 300 0000000" />
          </div>
          <div>
            <label className="input-label">Address</label>
            <textarea className="input-field" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} rows={2} style={{ resize: 'vertical' }} placeholder="Your full address..." />
          </div>
          <button className="btn btn-primary" style={{ alignSelf: 'flex-start' }} onClick={handleSave} disabled={saving}>
            <FontAwesomeIcon icon={faSave} />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </motion.div>

      {/* Password */}
      <motion.div className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
          <FontAwesomeIcon icon={faLock} style={{ color: '#fb923c' }} />
          <h3 style={{ fontFamily: 'var(--font-display)' }}>Change Password</h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label className="input-label">New Password</label>
            <input className="input-field" type="password" value={passForm.newPass} onChange={e => setPassForm({ ...passForm, newPass: e.target.value })} placeholder="Minimum 6 characters" />
          </div>
          <div>
            <label className="input-label">Confirm Password</label>
            <input className="input-field" type="password" value={passForm.confirm} onChange={e => setPassForm({ ...passForm, confirm: e.target.value })} placeholder="Repeat new password" />
          </div>
          <button className="btn btn-primary" style={{ alignSelf: 'flex-start' }} onClick={handlePasswordChange} disabled={savingPass}>
            {savingPass ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </motion.div>
    </div>
  )
}
