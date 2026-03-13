import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faTasks, faSave, faComments } from '@fortawesome/free-solid-svg-icons'
import Modal from '../../components/shared/Modal'
import { TablePageSkeleton } from '../../components/shared/SkeletonCard'
import { useCachedFetch } from '../../hooks/useCachedFetch'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

const PRIORITY_COLORS = { low: '#60a5fa', medium: '#3BBA9C', high: '#fb923c', urgent: '#ef4444' }
const STATUS_COLORS = { pending: '#6b7280', in_progress: '#60a5fa', review: '#a78bfa', completed: '#3BBA9C', cancelled: '#ef4444' }

export default function EmployeeTasks() {
  const { profile } = useAuthStore()
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('')
  const [showUpdateModal, setShowUpdateModal] = useState(false)
  const [showCommentsModal, setShowCommentsModal] = useState(null)
  const [selected, setSelected] = useState(null)
  const [comments, setComments] = useState([])
  const [commentText, setCommentText] = useState('')
  const [updateForm, setUpdateForm] = useState({ status: '', completion_percentage: 0, notes: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (profile?.id) {
      fetchTasks()
      const ch = supabase.channel('emp_tasks')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks', filter: `assigned_to=eq.${profile.id}` }, fetchTasks)
        .subscribe()
      return () => supabase.removeChannel(ch)
    }
  }, [profile])

  async function fetchTasks() {
    const { data } = await supabase
      .from('tasks')
      .select('*, assigner:assigned_by(full_name, department)')
      .eq('assigned_to', profile.id)
      .order('created_at', { ascending: false })
    if (data) setTasks(data)
    setLoading(false)
  }

  const fetchComments = async (taskId) => {
    const { data } = await supabase.from('task_comments').select('*, author:author_id(full_name, role)').eq('task_id', taskId).order('created_at')
    if (data) setComments(data)
  }

  const openUpdate = (task) => {
    setSelected(task)
    setUpdateForm({ status: task.status, completion_percentage: task.completion_percentage || 0, notes: task.notes || '' })
    setShowUpdateModal(true)
  }

  const openComments = async (task) => {
    setShowCommentsModal(task)
    await fetchComments(task.id)
  }

  const handleUpdate = async () => {
    if (!selected) return
    setSaving(true)
    try {
      const { error } = await supabase.from('tasks').update({
        status: updateForm.status,
        completion_percentage: parseInt(updateForm.completion_percentage),
        notes: updateForm.notes || null,
      }).eq('id', selected.id)
      if (error) throw error
      toast.success('Task updated!')
      setShowUpdateModal(false)
      fetchTasks()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleComment = async () => {
    if (!commentText.trim() || !showCommentsModal) return
    const { error } = await supabase.from('task_comments').insert({
      task_id: showCommentsModal.id, author_id: profile.id, content: commentText.trim()
    })
    if (!error) { setCommentText(''); fetchComments(showCommentsModal.id) }
    else toast.error(error.message)
  }

  const filtered = tasks.filter(t => !filterStatus || t.status === filterStatus)

  const statuses = ['pending', 'in_progress', 'review', 'completed', 'cancelled']
  const counts = statuses.reduce((acc, s) => ({ ...acc, [s]: tasks.filter(t => t.status === s).length }), {})


  if (loading) return <TablePageSkeleton filterCount={3} />

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 className="page-title">My Tasks</h1>
        <p className="page-subtitle">{tasks.length} tasks assigned to you</p>
      </div>

      {/* Status filter pills */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button className={`btn ${!filterStatus ? 'btn-primary' : 'btn-ghost'}`} style={{ padding: '0.4rem 0.875rem', fontSize: '0.8rem' }} onClick={() => setFilterStatus('')}>
          All ({tasks.length})
        </button>
        {statuses.map(s => (
          <button key={s} className={`btn ${filterStatus === s ? 'btn-primary' : 'btn-ghost'}`}
            style={{ padding: '0.4rem 0.875rem', fontSize: '0.8rem', color: filterStatus === s ? undefined : STATUS_COLORS[s] }}
            onClick={() => setFilterStatus(filterStatus === s ? '' : s)}>
            {s.replace('_', ' ')} ({counts[s]})
          </button>
        ))}
      </div>

      {/* Task list */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray-400)' }}>Loading tasks...</div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray-400)' }}>
          No tasks {filterStatus ? `with status "${filterStatus.replace('_', ' ')}"` : 'assigned yet'}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {filtered.map((task, i) => (
            <motion.div key={task.id} className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              style={{ borderLeft: `3px solid ${PRIORITY_COLORS[task.priority]}`, padding: '1.125rem 1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{task.title}</span>
                    <span className="badge" style={{ background: `${PRIORITY_COLORS[task.priority]}20`, color: PRIORITY_COLORS[task.priority] }}>{task.priority}</span>
                    <span className="badge" style={{ background: `${STATUS_COLORS[task.status]}20`, color: STATUS_COLORS[task.status] }}>
                      {task.status?.replace('_', ' ')}
                    </span>
                  </div>

                  {task.description && (
                    <p style={{ fontSize: '0.82rem', color: 'var(--gray-300)', lineHeight: 1.5, marginBottom: '0.625rem' }}>
                      {task.description}
                    </p>
                  )}

                  <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', fontSize: '0.75rem', color: 'var(--gray-400)' }}>
                    <span>👤 {task.assigner?.full_name}</span>
                    {task.due_date && (
                      <span style={{ color: new Date(task.due_date) < new Date() && task.status !== 'completed' ? '#ef4444' : 'var(--gray-400)' }}>
                        📅 Due: {format(new Date(task.due_date), 'MMM dd, yyyy')}
                      </span>
                    )}
                    <span>📝 Assigned: {format(new Date(task.created_at), 'MMM dd, yyyy')}</span>
                  </div>

                  {task.notes && (
                    <div style={{ marginTop: '0.5rem', padding: '0.5rem 0.75rem', background: 'var(--surface-2)', borderRadius: 6, fontSize: '0.78rem', color: 'var(--gray-300)' }}>
                      📌 {task.notes}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem', flexShrink: 0 }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--teal)', fontFamily: 'var(--font-display)' }}>
                      {task.completion_percentage || 0}%
                    </div>
                    <div className="progress-bar" style={{ width: 90 }}>
                      <div className="progress-fill" style={{ width: `${task.completion_percentage || 0}%` }} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button className="btn btn-ghost" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }} onClick={() => openComments(task)}>
                      <FontAwesomeIcon icon={faComments} />
                    </button>
                    {task.status !== 'completed' && task.status !== 'cancelled' && (
                      <button className="btn btn-primary" style={{ padding: '0.3rem 0.75rem', fontSize: '0.75rem' }} onClick={() => openUpdate(task)}>
                        Update
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Update Modal */}
      <Modal open={showUpdateModal} onClose={() => setShowUpdateModal(false)} title="Update Task Progress" maxWidth={460}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ padding: '0.75rem', background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', fontSize: '0.875rem', fontWeight: 600 }}>
            {selected?.title}
          </div>
          <div>
            <label className="input-label">Status</label>
            <select className="input-field" value={updateForm.status} onChange={e => setUpdateForm({ ...updateForm, status: e.target.value })}>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="review">In Review</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div>
            <label className="input-label">Completion: {updateForm.completion_percentage}%</label>
            <input type="range" min={0} max={100} value={updateForm.completion_percentage}
              onChange={e => {
                const val = parseInt(e.target.value)
                setUpdateForm({ ...updateForm, completion_percentage: val, status: val === 100 ? 'completed' : updateForm.status })
              }}
              style={{ width: '100%', accentColor: 'var(--teal)' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--gray-400)', marginTop: '0.25rem' }}>
              <span>0%</span><span>50%</span><span>100%</span>
            </div>
          </div>
          <div>
            <label className="input-label">Progress Notes</label>
            <textarea className="input-field" placeholder="Add a note about your progress..." value={updateForm.notes} onChange={e => setUpdateForm({ ...updateForm, notes: e.target.value })} rows={3} style={{ resize: 'vertical' }} />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button className="btn btn-ghost" onClick={() => setShowUpdateModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
              <FontAwesomeIcon icon={faSave} />
              {saving ? 'Saving...' : 'Update Task'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Comments Modal */}
      <Modal open={!!showCommentsModal} onClose={() => setShowCommentsModal(null)} title={`Comments — ${showCommentsModal?.title}`} maxWidth={500}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {comments.length === 0 ? (
              <p style={{ color: 'var(--gray-400)', textAlign: 'center', padding: '1.5rem' }}>No comments yet. Start the conversation!</p>
            ) : comments.map(c => (
              <div key={c.id} style={{
                background: c.author_id === profile.id ? 'rgba(59,186,156,0.08)' : 'var(--surface-2)',
                borderRadius: 'var(--radius-sm)', padding: '0.75rem',
                border: `1px solid ${c.author_id === profile.id ? 'rgba(59,186,156,0.2)' : 'var(--border)'}`,
                alignSelf: c.author_id === profile.id ? 'flex-end' : 'flex-start',
                maxWidth: '85%',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', marginBottom: '0.3rem' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 600, color: c.author_id === profile.id ? 'var(--teal)' : '#60a5fa' }}>
                    {c.author?.full_name} {c.author_id === profile.id ? '(you)' : ''}
                  </span>
                  <span style={{ fontSize: '0.68rem', color: 'var(--gray-400)' }}>{format(new Date(c.created_at), 'HH:mm')}</span>
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--gray-200)' }}>{c.content}</p>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input className="input-field" placeholder="Write a comment..." value={commentText}
              onChange={e => setCommentText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleComment()}
              style={{ flex: 1 }} />
            <button className="btn btn-primary" onClick={handleComment}>Send</button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
