// EmployeeAttendance.jsx
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { TablePageSkeleton } from '../../components/shared/SkeletonCard'
import { useCachedFetch } from '../../hooks/useCachedFetch'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import { format, startOfMonth, endOfMonth } from 'date-fns'

const STATUS_COLORS = { present: '#3BBA9C', absent: '#ef4444', half_day: '#fb923c', leave: '#a78bfa', holiday: '#60a5fa' }

export default function EmployeeAttendance() {
  const { profile } = useAuthStore()
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'))

  useEffect(() => { if (profile?.id) fetchAttendance() }, [profile, selectedMonth])

  async function fetchAttendance() {
    const start = format(startOfMonth(new Date(selectedMonth + '-01')), 'yyyy-MM-dd')
    const end = format(endOfMonth(new Date(selectedMonth + '-01')), 'yyyy-MM-dd')
    const { data } = await supabase.from('attendance').select('*').eq('employee_id', profile.id)
      .gte('date', start).lte('date', end).order('date', { ascending: false })
    if (data) setRecords(data)
    setLoading(false)
  }

  const summary = {
    present: records.filter(r => r.status === 'present').length,
    absent: records.filter(r => r.status === 'absent').length,
    half: records.filter(r => r.status === 'half_day').length,
    leave: records.filter(r => r.status === 'leave').length,
    ot: records.reduce((s, r) => s + (r.overtime_hours || 0), 0).toFixed(1),
  }


  if (loading) return <TablePageSkeleton filterCount={3} />

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 className="page-title">Attendance Records</h1>
          <p className="page-subtitle">Your monthly attendance history</p>
        </div>
        <input type="month" className="input-field" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} style={{ width: 'auto' }} />
      </div>

      <div className="grid-4">
        {[
          { label: 'Present', val: summary.present, color: '#3BBA9C' },
          { label: 'Absent', val: summary.absent, color: '#ef4444' },
          { label: 'Half Days', val: summary.half, color: '#fb923c' },
          { label: 'Overtime (hrs)', val: summary.ot, color: '#60a5fa' },
        ].map((s, i) => (
          <motion.div key={i} className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: s.color, fontFamily: 'var(--font-display)' }}>{s.val}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--gray-400)' }}>{s.label}</div>
          </motion.div>
        ))}
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Status</th>
              <th>Check In</th>
              <th>Check Out</th>
              <th>Overtime</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray-400)' }}>Loading...</td></tr>
            ) : records.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray-400)' }}>No records for this month</td></tr>
            ) : records.map(r => (
              <tr key={r.id}>
                <td style={{ fontWeight: 500 }}>{format(new Date(r.date), 'EEE, MMM dd, yyyy')}</td>
                <td>
                  <span className="badge" style={{ background: `${STATUS_COLORS[r.status]}20`, color: STATUS_COLORS[r.status] }}>
                    {r.status.replace('_', ' ')}
                  </span>
                </td>
                <td style={{ color: 'var(--gray-300)' }}>{r.check_in || '—'}</td>
                <td style={{ color: 'var(--gray-300)' }}>{r.check_out || '—'}</td>
                <td style={{ color: r.overtime_hours > 0 ? '#fb923c' : 'var(--gray-400)', fontWeight: r.overtime_hours > 0 ? 600 : 400 }}>
                  {r.overtime_hours > 0 ? `${r.overtime_hours} hrs` : '—'}
                </td>
                <td style={{ color: 'var(--gray-400)', fontSize: '0.8rem' }}>{r.notes || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
