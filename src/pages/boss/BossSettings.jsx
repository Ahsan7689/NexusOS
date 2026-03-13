import { useState } from 'react'
import { motion } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faSave, faUser, faLock, faBuilding } from '@fortawesome/free-solid-svg-icons'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'

export default function BossSettings() {
  const { profile, updateProfile } = useAuthStore()
  const [form, setForm] = useState({ full_name: profile?.full_name || '', phone: profile?.phone || '', address: profile?.address || '' })
  const [passForm, setPassForm] = useState({ current: '', newPass: '', confirm: '' })
  const [saving, setSaving] = useState(false)
  const [savingPass, setSavingPass] = useState(false)

  const handleProfileSave = async () => {
    setSaving(true)
    const { error } = await supabase.from('profiles').update({ full_name: form.full_name, phone: form.phone, address: form.address }).eq('id', profile.id)
    if (!error) { toast.success('Profile updated!'); updateProfile(form) }
    else toast.error(error.message)
    setSaving(false)
  }

  const handlePasswordChange = async () => {
    if (!passForm.newPass || passForm.newPass !== passForm.confirm) return toast.error('Passwords do not match')
    if (passForm.newPass.length < 6) return toast.error('Password too short')
    setSavingPass(true)
    const { error } = await supabase.auth.updateUser({ password: passForm.newPass })
    if (!error) { toast.success('Password changed!'); setPassForm({ current: '', newPass: '', confirm: '' }) }
    else toast.error(error.message)
    setSavingPass(false)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: 640 }}>
      <div>
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Manage your boss account</p>
      </div>

      {/* Profile */}
      <motion.div className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
          <FontAwesomeIcon icon={faUser} style={{ color: 'var(--teal)' }} />
          <h3 style={{ fontFamily: 'var(--font-display)' }}>Profile Information</h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label className="input-label">Full Name</label>
            <input className="input-field" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div>
            <label className="input-label">Email (cannot be changed)</label>
            <input className="input-field" value={profile?.email} disabled style={{ opacity: 0.6 }} />
          </div>
          <div>
            <label className="input-label">Phone</label>
            <input className="input-field" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+92 300 0000000" />
          </div>
          <div>
            <label className="input-label">Address</label>
            <textarea className="input-field" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} rows={2} style={{ resize: 'vertical' }} />
          </div>
          <button className="btn btn-primary" style={{ alignSelf: 'flex-start' }} onClick={handleProfileSave} disabled={saving}>
            <FontAwesomeIcon icon={faSave} />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </motion.div>

      {/* Password */}
      <motion.div className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
          <FontAwesomeIcon icon={faLock} style={{ color: '#fb923c' }} />
          <h3 style={{ fontFamily: 'var(--font-display)' }}>Change Password</h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label className="input-label">New Password</label>
            <input className="input-field" type="password" value={passForm.newPass} onChange={e => setPassForm({ ...passForm, newPass: e.target.value })} placeholder="Min. 6 characters" />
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

      {/* Role info */}
      <motion.div className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        style={{ borderLeft: '3px solid #ef4444' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <FontAwesomeIcon icon={faBuilding} style={{ color: '#ef4444' }} />
          <h3 style={{ fontFamily: 'var(--font-display)' }}>Boss Account</h3>
        </div>
        <p style={{ fontSize: '0.875rem', color: 'var(--gray-300)', lineHeight: 1.6 }}>
          You have full administrative access to the entire agency system. You can manage all managers, employees, tasks, salaries, and attendance records.
        </p>
        <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', color: 'var(--gray-400)' }}>
          Account ID: <span style={{ color: 'var(--teal)', fontFamily: 'monospace' }}>{profile?.id?.slice(0, 16)}...</span>
        </div>
      </motion.div>
    </div>
  )
}
