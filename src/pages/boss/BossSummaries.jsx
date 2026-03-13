// BossSummaries.jsx
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { supabase } from '../../lib/supabase'
import { format } from 'date-fns'

export default function BossSummaries() {
  const [summaries, setSummaries] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    fetchSummaries()
    const ch = supabase.channel('summaries_boss')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'daily_summaries' }, fetchSummaries)
      .subscribe()
    return () => supabase.removeChannel(ch)
  }, [])

  async function fetchSummaries() {
    const { data } = await supabase.from('daily_summaries')
      .select('*, manager:manager_id(full_name, department)')
      .order('date', { ascending: false })
    if (data) setSummaries(data)
    setLoading(false)
  }

  const deptColor = {
    development: '#3BBA9C', marketing: '#fb923c', customer_support: '#60a5fa',
    design: '#a78bfa', sales: '#f472b6', hr: '#34d399'
  }

  return (
    <div style={{ display: 'flex', gap: '1.5rem' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div>
          <h1 className="page-title">Manager Summaries</h1>
          <p className="page-subtitle">Daily work reports from all departments</p>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray-400)' }}>Loading...</div>
        ) : summaries.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray-400)' }}>
            No summaries submitted yet
          </div>
        ) : summaries.map((sum, i) => (
          <motion.div key={sum.id} className="card" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
            onClick={() => setSelected(sum)}
            style={{
              cursor: 'pointer',
              borderLeft: `3px solid ${deptColor[sum.manager?.department] || 'var(--teal)'}`,
              background: selected?.id === sum.id ? 'var(--surface-3)' : 'var(--surface)',
            }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{sum.manager?.full_name}</div>
                <div style={{ fontSize: '0.78rem', color: deptColor[sum.manager?.department] || 'var(--teal)', textTransform: 'capitalize', marginTop: 2 }}>
                  {sum.manager?.department?.replace('_', ' ')}
                </div>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--gray-400)' }}>
                {format(new Date(sum.date), 'MMM dd, yyyy')}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '0.875rem' }}>
              {[
                { label: 'Completed', val: sum.tasks_completed, color: '#3BBA9C' },
                { label: 'In Progress', val: sum.tasks_in_progress, color: '#60a5fa' },
                { label: 'Pending', val: sum.tasks_pending, color: '#6b7280' },
                { label: 'Present', val: sum.team_present, color: '#22c55e' },
                { label: 'Absent', val: sum.team_absent, color: '#ef4444' },
              ].map(stat => (
                <div key={stat.label} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: stat.color }}>{stat.val}</div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--gray-400)' }}>{stat.label}</div>
                </div>
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Detail panel */}
      {selected && (
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
          style={{ width: 340, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="card">
            <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.25rem' }}>{selected.manager?.full_name}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--gray-400)', marginBottom: '1rem' }}>
              {format(new Date(selected.date), 'EEEE, MMMM dd, yyyy')}
            </div>
            {[
              { label: 'Highlights', val: selected.highlights },
              { label: 'Blockers', val: selected.blockers },
              { label: "Tomorrow's Plan", val: selected.next_day_plan },
            ].map(s => s.val && (
              <div key={s.label} style={{ marginBottom: '1rem' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--teal)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.4rem' }}>{s.label}</div>
                <p style={{ fontSize: '0.85rem', color: 'var(--gray-300)', lineHeight: 1.6 }}>{s.val}</p>
              </div>
            ))}
            <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem' }} onClick={() => setSelected(null)}>
              Close
            </button>
          </div>
        </motion.div>
      )}
    </div>
  )
}
