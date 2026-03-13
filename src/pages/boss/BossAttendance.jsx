import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCalendarCheck, faSearch, faFilter } from '@fortawesome/free-solid-svg-icons'
import { TablePageSkeleton } from '../../components/shared/SkeletonCard'
import { useCachedFetch } from '../../hooks/useCachedFetch'
import { supabase } from '../../lib/supabase'
import { format, startOfMonth, endOfMonth } from 'date-fns'

const STATUS_COLORS = {
  present: '#3BBA9C', absent: '#ef4444',
  half_day: '#fb923c', leave: '#a78bfa', holiday: '#60a5fa'
}

export default function BossAttendance() {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM'))
  const [filterDept, setFilterDept] = useState('')

  useEffect(() => { fetchAttendance() }, [selectedDate, filterDept])

  async function fetchAttendance() {
    const start = format(startOfMonth(new Date(selectedDate + '-01')), 'yyyy-MM-dd')
    const end = format(endOfMonth(new Date(selectedDate + '-01')), 'yyyy-MM-dd')

    let q = supabase.from('attendance').select(`
      *, employee:employee_id(full_name, department, role)
    `).gte('date', start).lte('date', end).order('date', { ascending: false })

    if (filterDept) q = q.eq('employee.department', filterDept)
    const { data } = await q
    if (data) setRecords(data.filter(r => r.employee))
    setLoading(false)
  }

  const summary = {
    present: records.filter(r => r.status === 'present').length,
    absent: records.filter(r => r.status === 'absent').length,
    half_day: records.filter(r => r.status === 'half_day').length,
    leave: records.filter(r => r.status === 'leave').length,
  }


  if (loading) return <TablePageSkeleton filterCount={3} />

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 className="page-title">Attendance Records</h1>
          <p className="page-subtitle">Agency-wide attendance overview</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <input type="month" className="input-field" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} style={{ width: 'auto' }} />
          <select className="input-field" value={filterDept} onChange={e => setFilterDept(e.target.value)} style={{ width: 'auto' }}>
            <option value="">All Departments</option>
            <option value="development">Development</option>
            <option value="marketing">Marketing</option>
            <option value="customer_support">Customer Support</option>
            <option value="design">Design</option>
            <option value="sales">Sales</option>
          </select>
        </div>
      </div>

      <div className="grid-4">
        {[
          { label: 'Present', count: summary.present, color: '#3BBA9C' },
          { label: 'Absent', count: summary.absent, color: '#ef4444' },
          { label: 'Half Days', count: summary.half_day, color: '#fb923c' },
          { label: 'On Leave', count: summary.leave, color: '#a78bfa' },
        ].map((s, i) => (
          <motion.div key={i} className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: s.color, fontFamily: 'var(--font-display)' }}>{s.count}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--gray-400)' }}>{s.label}</div>
          </motion.div>
        ))}
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Department</th>
              <th>Date</th>
              <th>Status</th>
              <th>Check In</th>
              <th>Check Out</th>
              <th>Overtime (hrs)</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray-400)' }}>Loading...</td></tr>
            ) : records.length === 0 ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray-400)' }}>No attendance records</td></tr>
            ) : records.map(rec => (
              <tr key={rec.id}>
                <td style={{ fontWeight: 600, fontSize: '0.875rem' }}>{rec.employee?.full_name}</td>
                <td style={{ fontSize: '0.8rem', color: 'var(--gray-300)', textTransform: 'capitalize' }}>
                  {rec.employee?.department?.replace('_', ' ')}
                </td>
                <td style={{ color: 'var(--gray-300)' }}>{format(new Date(rec.date), 'MMM dd, yyyy')}</td>
                <td>
                  <span className="badge" style={{ background: `${STATUS_COLORS[rec.status]}20`, color: STATUS_COLORS[rec.status] }}>
                    {rec.status.replace('_', ' ')}
                  </span>
                </td>
                <td style={{ color: 'var(--gray-400)' }}>{rec.check_in || '—'}</td>
                <td style={{ color: 'var(--gray-400)' }}>{rec.check_out || '—'}</td>
                <td style={{ color: rec.overtime_hours > 0 ? '#fb923c' : 'var(--gray-400)' }}>
                  {rec.overtime_hours || 0}
                </td>
                <td style={{ color: 'var(--gray-400)', fontSize: '0.8rem', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {rec.notes || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
