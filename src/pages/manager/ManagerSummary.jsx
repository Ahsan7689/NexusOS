import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFileAlt, faSave, faCheck, faHistory } from '@fortawesome/free-solid-svg-icons'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'
import { format, startOfMonth } from 'date-fns'

export default function ManagerSummary() {
  const { profile } = useAuthStore()
  const [form, setForm] = useState({
    tasks_completed: 0, tasks_in_progress: 0, tasks_pending: 0,
    team_present: 0, team_absent: 0,
    highlights: '', blockers: '', next_day_plan: '',
  })
  const [history, setHistory] = useState([])
  const [saving, setSaving] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [autoStats, setAutoStats] = useState(null)

  useEffect(() => { if (profile?.id) { fetchHistory(); autoFillStats() } }, [profile])

  async function autoFillStats() {
    const today = format(new Date(), 'yyyy-MM-dd')
    const [tasksRes, attRes, teamRes] = await Promise.all([
      supabase.from('tasks').select('status').eq('assigned_by', profile.id),
      supabase.from('attendance').select('status, employee_id').eq('date', today),
      supabase.from('profiles').select('id').eq('manager_id', profile.id).eq('is_active', true),
    ])

    const tasks = tasksRes.data || []
    const teamIds = teamRes.data?.map(t => t.id) || []
    const todayAtt = (attRes.data || []).filter(a => teamIds.includes(a.employee_id))

    const stats = {
      tasks_completed: tasks.filter(t => t.status === 'completed').length,
      tasks_in_progress: tasks.filter(t => t.status === 'in_progress').length,
      tasks_pending: tasks.filter(t => t.status === 'pending').length,
      team_present: todayAtt.filter(a => a.status === 'present' || a.status === 'half_day').length,
      team_absent: todayAtt.filter(a => a.status === 'absent').length,
    }
    setAutoStats(stats)
    setForm(prev => ({ ...prev, ...stats }))
  }

  async function fetchHistory() {
    const { data } = await supabase
      .from('daily_summaries')
      .select('*')
      .eq('manager_id', profile.id)
      .order('date', { ascending: false })
      .limit(10)
    if (data) setHistory(data)

    // Check if already submitted today
    const today = format(new Date(), 'yyyy-MM-dd')
    const todaySummary = data?.find(s => s.date === today)
    if (todaySummary) {
      setSubmitted(true)
      setForm({
        tasks_completed: todaySummary.tasks_completed,
        tasks_in_progress: todaySummary.tasks_in_progress,
        tasks_pending: todaySummary.tasks_pending,
        team_present: todaySummary.team_present,
        team_absent: todaySummary.team_absent,
        highlights: todaySummary.highlights || '',
        blockers: todaySummary.blockers || '',
        next_day_plan: todaySummary.next_day_plan || '',
      })
    }
  }

  const handleSubmit = async () => {
    if (!form.highlights) return toast.error('Please add highlights')
    setSaving(true)
    try {
      const today = format(new Date(), 'yyyy-MM-dd')
      const payload = {
        manager_id: profile.id,
        department: profile.department,
        date: today,
        ...form,
      }
      const { error } = await supabase.from('daily_summaries').upsert(payload, { onConflict: 'manager_id,date' })
      if (error) throw error

      // Notify boss
      const { data: boss } = await supabase.from('profiles').select('id').eq('role', 'boss').single()
      if (boss) {
        await supabase.from('notifications').insert({
          recipient_id: boss.id, sender_id: profile.id,
          type: 'summary_submitted', title: 'Daily Summary Submitted',
          message: `${profile.full_name} (${profile.department?.replace('_', ' ')}) submitted today's summary`,
        })
      }

      setSubmitted(true)
      fetchHistory()
      toast.success('Summary submitted to Boss!')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="summary-layout">
      {/* Form */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <h1 className="page-title">Daily Summary</h1>
            <p className="page-subtitle">{format(new Date(), 'EEEE, MMMM dd, yyyy')}</p>
          </div>
          {submitted && (
            <span style={{
              padding: '0.4rem 1rem', background: 'rgba(34,197,94,0.1)',
              border: '1px solid rgba(34,197,94,0.3)', borderRadius: 100,
              fontSize: '0.8rem', color: '#22c55e', display: 'flex', alignItems: 'center', gap: '0.4rem'
            }}>
              <FontAwesomeIcon icon={faCheck} /> Submitted Today
            </span>
          )}
        </div>

        {/* Stats */}
        <motion.div className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '1rem' }}>
            Task Statistics
            {autoStats && <span style={{ fontSize: '0.72rem', color: 'var(--teal)', marginLeft: '0.5rem' }}>Auto-filled</span>}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
            {[
              { label: 'Completed', key: 'tasks_completed', color: '#3BBA9C' },
              { label: 'In Progress', key: 'tasks_in_progress', color: '#60a5fa' },
              { label: 'Pending', key: 'tasks_pending', color: '#6b7280' },
            ].map(stat => (
              <div key={stat.key}>
                <label className="input-label">{stat.label}</label>
                <input className="input-field" type="number" min="0"
                  value={form[stat.key]} onChange={e => setForm({ ...form, [stat.key]: parseInt(e.target.value) || 0 })}
                  style={{ fontSize: '1.25rem', fontWeight: 700, color: stat.color, textAlign: 'center' }}
                />
              </div>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
            {[
              { label: 'Team Present', key: 'team_present', color: '#22c55e' },
              { label: 'Team Absent', key: 'team_absent', color: '#ef4444' },
            ].map(stat => (
              <div key={stat.key}>
                <label className="input-label">{stat.label}</label>
                <input className="input-field" type="number" min="0"
                  value={form[stat.key]} onChange={e => setForm({ ...form, [stat.key]: parseInt(e.target.value) || 0 })}
                  style={{ color: stat.color, fontWeight: 600 }}
                />
              </div>
            ))}
          </div>
        </motion.div>

        {/* Qualitative fields */}
        <motion.div className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '1rem' }}>Summary Details</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label className="input-label">Today's Highlights *</label>
              <textarea className="input-field" placeholder="What did the team accomplish today? Key achievements, milestones reached..."
                value={form.highlights} onChange={e => setForm({ ...form, highlights: e.target.value })} rows={3} style={{ resize: 'vertical' }} />
            </div>
            <div>
              <label className="input-label">Blockers / Issues</label>
              <textarea className="input-field" placeholder="Any roadblocks, delays, or issues that need attention..."
                value={form.blockers} onChange={e => setForm({ ...form, blockers: e.target.value })} rows={3} style={{ resize: 'vertical' }} />
            </div>
            <div>
              <label className="input-label">Tomorrow's Plan</label>
              <textarea className="input-field" placeholder="What is the team focused on tomorrow? Goals and priorities..."
                value={form.next_day_plan} onChange={e => setForm({ ...form, next_day_plan: e.target.value })} rows={3} style={{ resize: 'vertical' }} />
            </div>
          </div>
        </motion.div>

        <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}
          style={{ alignSelf: 'flex-start', padding: '0.75rem 2rem' }}>
          <FontAwesomeIcon icon={faSave} />
          {saving ? 'Submitting...' : submitted ? 'Update Summary' : 'Submit to Boss'}
        </button>
      </div>

      {/* History panel */}
      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}
        style={{ width: 300, flexShrink: 0 }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <FontAwesomeIcon icon={faHistory} style={{ color: 'var(--teal)' }} />
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700 }}>Past Summaries</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {history.length === 0 ? (
              <p style={{ color: 'var(--gray-400)', fontSize: '0.875rem' }}>No summaries yet</p>
            ) : history.map(sum => (
              <div key={sum.id} style={{
                padding: '0.75rem', background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border)', cursor: 'default',
              }}>
                <div style={{ fontWeight: 600, fontSize: '0.825rem' }}>{format(new Date(sum.date), 'EEEE, MMM dd')}</div>
                <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.4rem' }}>
                  <span style={{ fontSize: '0.7rem', color: '#3BBA9C' }}>✓ {sum.tasks_completed}</span>
                  <span style={{ fontSize: '0.7rem', color: '#60a5fa' }}>⟳ {sum.tasks_in_progress}</span>
                  <span style={{ fontSize: '0.7rem', color: '#22c55e' }}>👥 {sum.team_present}</span>
                </div>
                {sum.highlights && (
                  <p style={{ fontSize: '0.72rem', color: 'var(--gray-400)', marginTop: '0.4rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {sum.highlights}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  )
}
