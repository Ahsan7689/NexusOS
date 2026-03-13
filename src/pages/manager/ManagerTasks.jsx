import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faPlus, faEdit, faTrash, faSearch, faTasks,
  faFilter, faSave, faComments
} from '@fortawesome/free-solid-svg-icons'
import Modal from '../../components/shared/Modal'
import { TablePageSkeleton } from '../../components/shared/SkeletonCard'
import { useCachedFetch } from '../../hooks/useCachedFetch'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

const PRIORITIES = ['low', 'medium', 'high', 'urgent']
const STATUSES = ['pending', 'in_progress', 'review', 'completed', 'cancelled']
const PRIORITY_COLORS = { low: '#60a5fa', medium: '#3BBA9C', high: '#fb923c', urgent: '#ef4444' }
const STATUS_COLORS = { pending: '#6b7280', in_progress: '#60a5fa', review: '#a78bfa', completed: '#3BBA9C', cancelled: '#ef4444' }

export default function ManagerTasks() {
  const { profile } = useAuthStore()
  const [tasks, setTasks] = useState([])
  const [team, setTeam] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterPriority, setFilterPriority] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [showComments, setShowComments] = useState(null)
  const [selected, setSelected] = useState(null)
  const [comments, setComments] = useState([])
  const [commentText, setCommentText] = useState('')
  const [form, setForm] = useState({
    title: '', description: '', assigned_to: '', priority: 'medium',
    status: 'pending', due_date: '', completion_percentage: 0, notes: ''
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (profile?.id) {
      fetchTasks()
      fetchTeam()
      // Realtime
      const ch = supabase.channel('manager_tasks')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, fetchTasks)
        .subscribe()
      return () => supabase.removeChannel(ch)
    }
  }, [profile])

  async function fetchTasks() {
    const { data } = await supabase
      .from('tasks')
      .select('*, assignee:assigned_to(full_name)')
      .eq('assigned_by', profile.id)
      .order('created_at', { ascending: false })
    if (data) setTasks(data)
    setLoading(false)
  }

  async function fetchTeam() {
    const { data } = await supabase.from('profiles').select('id, full_name').eq('manager_id', profile.id).eq('is_active', true)
    if (data) setTeam(data)
  }

  const fetchComments = async (taskId) => {
    const { data } = await supabase.from('task_comments').select('*, author:author_id(full_name, role)').eq('task_id', taskId).order('created_at')
    if (data) setComments(data)
  }

  const openCreate = () => {
    setSelected(null)
    setForm({ title: '', description: '', assigned_to: '', priority: 'medium', status: 'pending', due_date: '', completion_percentage: 0, notes: '' })
    setShowModal(true)
  }

  const openEdit = (task) => {
    setSelected(task)
    setForm({
      title: task.title, description: task.description || '', assigned_to: task.assigned_to || '',
      priority: task.priority, status: task.status, due_date: task.due_date || '',
      completion_percentage: task.completion_percentage || 0, notes: task.notes || ''
    })
    setShowModal(true)
  }

  const openComments = async (task) => {
    setShowComments(task)
    await fetchComments(task.id)
  }

  const handleSave = async () => {
    if (!form.title) return toast.error('Task title is required')
    setSaving(true)
    try {
      const payload = {
        title: form.title, description: form.description || null,
        assigned_to: form.assigned_to || null, assigned_by: profile.id,
        department: profile.department, priority: form.priority, status: form.status,
        due_date: form.due_date || null, completion_percentage: parseInt(form.completion_percentage),
        notes: form.notes || null,
      }
      if (selected) {
        const { error } = await supabase.from('tasks').update(payload).eq('id', selected.id)
        if (error) throw error
        // Notify assignee
        if (form.assigned_to) {
          await supabase.from('notifications').insert({
            recipient_id: form.assigned_to, sender_id: profile.id,
            type: 'task_updated', title: 'Task Updated',
            message: `Task "${form.title}" has been updated`, related_id: selected.id,
          })
        }
        toast.success('Task updated!')
      } else {
        const { data, error } = await supabase.from('tasks').insert(payload).select().single()
        if (error) throw error
        if (form.assigned_to) {
          await supabase.from('notifications').insert({
            recipient_id: form.assigned_to, sender_id: profile.id,
            type: 'task_assigned', title: 'New Task Assigned',
            message: `You have been assigned: "${form.title}"`, related_id: data.id,
          })
        }
        toast.success('Task created!')
      }
      setShowModal(false)
      fetchTasks()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (task) => {
    if (!confirm(`Delete task "${task.title}"?`)) return
    const { error } = await supabase.from('tasks').delete().eq('id', task.id)
    if (!error) { toast.success('Task deleted'); fetchTasks() }
    else toast.error(error.message)
  }

  const handleComment = async () => {
    if (!commentText.trim() || !showComments) return
    const { error } = await supabase.from('task_comments').insert({
      task_id: showComments.id, author_id: profile.id, content: commentText.trim()
    })
    if (!error) { setCommentText(''); fetchComments(showComments.id) }
  }

  const filtered = tasks.filter(t => {
    const ms = t.title?.toLowerCase().includes(search.toLowerCase())
    const mst = !filterStatus || t.status === filterStatus
    const mp = !filterPriority || t.priority === filterPriority
    return ms && mst && mp
  })


  if (loading) return <TablePageSkeleton filterCount={3} />

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 className="page-title">Task Management</h1>
          <p className="page-subtitle">{tasks.length} tasks in {profile?.department?.replace('_', ' ')}</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <FontAwesomeIcon icon={faPlus} /> Assign Task
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <FontAwesomeIcon icon={faSearch} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)', fontSize: '0.8rem' }} />
          <input className="input-field" placeholder="Search tasks..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '2.25rem' }} />
        </div>
        <select className="input-field" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ width: 'auto' }}>
          <option value="">All Status</option>
          {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="input-field" value={filterPriority} onChange={e => setFilterPriority(e.target.value)} style={{ width: 'auto' }}>
          <option value="">All Priority</option>
          {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      {/* Task cards - Kanban-like list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray-400)' }}>Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray-400)' }}>
            No tasks found. Click "Assign Task" to create one.
          </div>
        ) : filtered.map((task, i) => (
          <motion.div key={task.id} className="card" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
            style={{ borderLeft: `3px solid ${PRIORITY_COLORS[task.priority] || 'var(--teal)'}`, padding: '1rem 1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem' }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{task.title}</span>
                  <span className="badge" style={{ background: `${PRIORITY_COLORS[task.priority]}20`, color: PRIORITY_COLORS[task.priority] }}>{task.priority}</span>
                  <span className="badge" style={{ background: `${STATUS_COLORS[task.status]}20`, color: STATUS_COLORS[task.status] }}>{task.status?.replace('_', ' ')}</span>
                </div>
                {task.description && <p style={{ fontSize: '0.8rem', color: 'var(--gray-400)', marginTop: '0.25rem' }}>{task.description}</p>}
                <div style={{ display: 'flex', gap: '1.25rem', marginTop: '0.625rem', flexWrap: 'wrap' }}>
                  {task.assignee && <span style={{ fontSize: '0.75rem', color: 'var(--gray-300)' }}>👤 {task.assignee.full_name}</span>}
                  {task.due_date && <span style={{ fontSize: '0.75rem', color: new Date(task.due_date) < new Date() && task.status !== 'completed' ? '#ef4444' : 'var(--gray-400)' }}>📅 {format(new Date(task.due_date), 'MMM dd')}</span>}
                  <span style={{ fontSize: '0.75rem', color: 'var(--gray-400)' }}>🕐 {format(new Date(task.created_at), 'MMM dd')}</span>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button className="btn btn-ghost" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }} onClick={() => openComments(task)} title="Comments">
                    <FontAwesomeIcon icon={faComments} />
                  </button>
                  <button className="btn btn-ghost" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }} onClick={() => openEdit(task)}>
                    <FontAwesomeIcon icon={faEdit} />
                  </button>
                  <button className="btn btn-danger" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }} onClick={() => handleDelete(task)}>
                    <FontAwesomeIcon icon={faTrash} />
                  </button>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--teal)', fontWeight: 600 }}>{task.completion_percentage || 0}%</div>
                  <div className="progress-bar" style={{ width: 80 }}>
                    <div className="progress-fill" style={{ width: `${task.completion_percentage || 0}%` }} />
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Create/Edit Modal */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title={selected ? 'Edit Task' : 'Assign New Task'} maxWidth={620}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label className="input-label">Task Title *</label>
            <input className="input-field" placeholder="Brief, clear task name" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className="input-label">Description</label>
            <textarea className="input-field" placeholder="Detailed task description..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={3} style={{ resize: 'vertical' }} />
          </div>
          <div className="grid-2">
            <div>
              <label className="input-label">Assign To</label>
              <select className="input-field" value={form.assigned_to} onChange={e => setForm({ ...form, assigned_to: e.target.value })}>
                <option value="">Unassigned</option>
                {team.map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">Due Date</label>
              <input className="input-field" type="date" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} />
            </div>
          </div>
          <div className="grid-2">
            <div>
              <label className="input-label">Priority</label>
              <select className="input-field" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
                {PRIORITIES.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">Status</label>
              <select className="input-field" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="input-label">Completion: {form.completion_percentage}%</label>
            <input type="range" min={0} max={100} value={form.completion_percentage}
              onChange={e => setForm({ ...form, completion_percentage: parseInt(e.target.value) })}
              style={{ width: '100%', accentColor: 'var(--teal)' }} />
          </div>
          <div>
            <label className="input-label">Notes</label>
            <textarea className="input-field" placeholder="Additional notes..." value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} style={{ resize: 'vertical' }} />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              <FontAwesomeIcon icon={faSave} />
              {saving ? 'Saving...' : selected ? 'Update Task' : 'Create Task'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Comments Modal */}
      <Modal open={!!showComments} onClose={() => setShowComments(null)} title={`Comments — ${showComments?.title}`} maxWidth={500}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {comments.length === 0 ? (
              <p style={{ color: 'var(--gray-400)', textAlign: 'center', padding: '1rem' }}>No comments yet</p>
            ) : comments.map(c => (
              <div key={c.id} style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', padding: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--teal)' }}>{c.author?.full_name}</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--gray-400)' }}>{format(new Date(c.created_at), 'MMM dd, HH:mm')}</span>
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--gray-200)' }}>{c.content}</p>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input className="input-field" placeholder="Add a comment..." value={commentText} onChange={e => setCommentText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleComment()} style={{ flex: 1 }} />
            <button className="btn btn-primary" onClick={handleComment}>Send</button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
