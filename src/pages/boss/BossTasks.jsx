import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faTasks, faSearch, faFilter, faCheckCircle, faClock, faExclamation } from '@fortawesome/free-solid-svg-icons'
import { TablePageSkeleton } from '../../components/shared/SkeletonCard'
import { useCachedFetch } from '../../hooks/useCachedFetch'
import { supabase } from '../../lib/supabase'
import { format } from 'date-fns'

const PRIORITY_COLORS = { low: '#60a5fa', medium: '#3BBA9C', high: '#fb923c', urgent: '#ef4444' }
const STATUS_COLORS = { pending: '#6b7280', in_progress: '#60a5fa', review: '#a78bfa', completed: '#3BBA9C', cancelled: '#ef4444' }

export default function BossTasks() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterPriority, setFilterPriority] = useState('')
  const [filterDept, setFilterDept] = useState('')

  useEffect(() => {
    fetchTasks()
    const channel = supabase.channel('boss_tasks')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, fetchTasks)
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [])

  async function fetchTasks() {
    const { data } = await supabase
      .from('tasks')
      .select(`
        *,
        assignee:assigned_to(full_name, department),
        assigner:assigned_by(full_name)
      `)
      .order('created_at', { ascending: false })
    if (data) setTasks(data)
    setLoading(false)
  }

  const filtered = tasks.filter(t => {
    const ms = t.title?.toLowerCase().includes(search.toLowerCase()) || t.assignee?.full_name?.toLowerCase().includes(search.toLowerCase())
    const mst = !filterStatus || t.status === filterStatus
    const mp = !filterPriority || t.priority === filterPriority
    const md = !filterDept || t.department === filterDept
    return ms && mst && mp && md
  })

  const statusCounts = {
    pending: tasks.filter(t => t.status === 'pending').length,
    in_progress: tasks.filter(t => t.status === 'in_progress').length,
    completed: tasks.filter(t => t.status === 'completed').length,
    review: tasks.filter(t => t.status === 'review').length,
  }


  if (loading) return <TablePageSkeleton filterCount={3} />

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 className="page-title">All Tasks</h1>
        <p className="page-subtitle">Agency-wide task overview in real-time</p>
      </div>

      {/* Status summary */}
      <div className="grid-4">
        {[
          { label: 'Pending', count: statusCounts.pending, color: '#6b7280' },
          { label: 'In Progress', count: statusCounts.in_progress, color: '#60a5fa' },
          { label: 'In Review', count: statusCounts.review, color: '#a78bfa' },
          { label: 'Completed', count: statusCounts.completed, color: '#3BBA9C' },
        ].map((s, i) => (
          <motion.div key={i} className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
            onClick={() => setFilterStatus(filterStatus === s.label.toLowerCase().replace(' ', '_') ? '' : s.label.toLowerCase().replace(' ', '_'))}
            style={{ cursor: 'pointer', borderColor: filterStatus === s.label.toLowerCase().replace(' ', '_') ? s.color : 'var(--border)' }}>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: s.color, fontFamily: 'var(--font-display)' }}>{s.count}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--gray-400)' }}>{s.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <FontAwesomeIcon icon={faSearch} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)', fontSize: '0.8rem' }} />
          <input className="input-field" placeholder="Search tasks..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '2.25rem' }} />
        </div>
        <select className="input-field" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ width: 'auto' }}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="review">Review</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select className="input-field" value={filterPriority} onChange={e => setFilterPriority(e.target.value)} style={{ width: 'auto' }}>
          <option value="">All Priority</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
        <select className="input-field" value={filterDept} onChange={e => setFilterDept(e.target.value)} style={{ width: 'auto' }}>
          <option value="">All Depts</option>
          <option value="development">Development</option>
          <option value="marketing">Marketing</option>
          <option value="customer_support">Customer Support</option>
          <option value="design">Design</option>
          <option value="sales">Sales</option>
        </select>
      </div>

      {/* Task board */}
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Task</th>
              <th>Department</th>
              <th>Assigned To</th>
              <th>Assigned By</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Progress</th>
              <th>Due Date</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray-400)' }}>Loading tasks...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray-400)' }}>No tasks found</td></tr>
            ) : filtered.map(task => (
              <tr key={task.id}>
                <td>
                  <div style={{ fontWeight: 600, fontSize: '0.875rem', maxWidth: 220 }}>{task.title}</div>
                  {task.description && (
                    <div style={{ fontSize: '0.72rem', color: 'var(--gray-400)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 220 }}>
                      {task.description}
                    </div>
                  )}
                </td>
                <td>
                  <span style={{ fontSize: '0.8rem', textTransform: 'capitalize', color: 'var(--gray-300)' }}>
                    {task.department?.replace('_', ' ')}
                  </span>
                </td>
                <td style={{ fontSize: '0.875rem' }}>{task.assignee?.full_name || '—'}</td>
                <td style={{ fontSize: '0.8rem', color: 'var(--gray-400)' }}>{task.assigner?.full_name || '—'}</td>
                <td>
                  <span className="badge" style={{ background: `${PRIORITY_COLORS[task.priority]}20`, color: PRIORITY_COLORS[task.priority] }}>
                    {task.priority}
                  </span>
                </td>
                <td>
                  <span className="badge" style={{ background: `${STATUS_COLORS[task.status]}20`, color: STATUS_COLORS[task.status] }}>
                    {task.status?.replace('_', ' ')}
                  </span>
                </td>
                <td style={{ minWidth: 100 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div className="progress-bar" style={{ flex: 1 }}>
                      <div className="progress-fill" style={{ width: `${task.completion_percentage || 0}%` }} />
                    </div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--gray-400)', width: 28 }}>{task.completion_percentage || 0}%</span>
                  </div>
                </td>
                <td style={{ fontSize: '0.8rem', color: task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed' ? '#ef4444' : 'var(--gray-400)' }}>
                  {task.due_date ? format(new Date(task.due_date), 'MMM dd, yyyy') : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
