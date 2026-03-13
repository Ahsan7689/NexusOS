import { useState } from 'react'
import { motion } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faEdit, faTrash, faUserPlus, faPhone, faCalendar, faMoneyBill, faUsers } from '@fortawesome/free-solid-svg-icons'
import Modal from '../../components/shared/Modal'
import { CardListSkeleton } from '../../components/shared/SkeletonCard'
import { useCachedFetch } from '../../hooks/useCachedFetch'
import { supabase, cacheClear } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

const EMPTY_FORM = {
  full_name:'', email:'', password:'', phone:'', address:'',
  joining_date: format(new Date(), 'yyyy-MM-dd')
}

export default function ManagerTeam() {
  const { profile } = useAuthStore()

  const [showModal, setShowModal] = useState(false)
  const [selected,  setSelected]  = useState(null)
  const [form,      setForm]      = useState(EMPTY_FORM)
  const [saving,    setSaving]    = useState(false)

  const { data, loading, setData } = useCachedFetch(
    `mgr-team-${profile?.id}`,
    async () => {
      // Simple query — no nested joins
      const [teamRes, salRes] = await Promise.all([
        supabase.from('profiles')
          .select('id, full_name, email, phone, address, joining_date, is_active, department')
          .eq('manager_id', profile.id)
          .order('joining_date', { ascending: true }),
        supabase.from('salary_packages')
          .select('employee_id, monthly_salary')
          .order('created_at', { ascending: false }),
      ])
      const members  = teamRes.data || []
      const salaries = salRes.data  || []
      return members.map(m => ({
        ...m,
        salary: salaries.find(s => s.employee_id === m.id)?.monthly_salary ?? null,
      }))
    },
    [profile?.id]
  )

  const refresh = async () => {
    cacheClear(`mgr-team-${profile?.id}`)
    const [teamRes, salRes] = await Promise.all([
      supabase.from('profiles').select('id,full_name,email,phone,address,joining_date,is_active,department').eq('manager_id',profile.id).order('joining_date',{ascending:true}),
      supabase.from('salary_packages').select('employee_id,monthly_salary').order('created_at',{ascending:false}),
    ])
    const members  = teamRes.data || []
    const salaries = salRes.data  || []
    setData(members.map(m => ({ ...m, salary: salaries.find(s=>s.employee_id===m.id)?.monthly_salary??null })))
  }

  const openCreate = () => { setSelected(null); setForm(EMPTY_FORM); setShowModal(true) }
  const openEdit   = (m) => {
    setSelected(m)
    setForm({ full_name:m.full_name, email:m.email, password:'', phone:m.phone||'', address:m.address||'', joining_date:m.joining_date||format(new Date(),'yyyy-MM-dd') })
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.full_name || !form.email) return toast.error('Name and email required')
    setSaving(true)
    try {
      if (!selected) {
        const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
          email:form.email, password:form.password||'changeme123', email_confirm:true
        })
        if (authErr) throw authErr
        const { error } = await supabase.from('profiles').insert({
          id:authData.user.id, email:form.email, full_name:form.full_name,
          role:'employee', department:profile.department,
          manager_id:profile.id, phone:form.phone||null,
          address:form.address||null, joining_date:form.joining_date,
        })
        if (error) throw error
        toast.success('Team member added!')
      } else {
        const { error } = await supabase.from('profiles')
          .update({ full_name:form.full_name, phone:form.phone||null, address:form.address||null, joining_date:form.joining_date })
          .eq('id', selected.id)
        if (error) throw error
        toast.success('Member updated!')
      }
      setShowModal(false); refresh()
    } catch (err) { toast.error(err.message) }
    finally { setSaving(false) }
  }

  const handleDeactivate = async (m) => {
    if (!confirm(`Remove ${m.full_name} from team?`)) return
    const { error } = await supabase.from('profiles').update({ is_active:false }).eq('id', m.id)
    if (!error) { toast.success('Member removed'); refresh() }
    else toast.error(error.message)
  }

  // ── all hooks above ──
  if (loading || !data) return <CardListSkeleton count={6} />

  const activeCount = data.filter(m => m.is_active).length

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'1.25rem' }}>

      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-end', flexWrap:'wrap', gap:'0.75rem' }}>
        <div>
          <h1 className="page-title">My Team</h1>
          <p className="page-subtitle">
            {activeCount} active · {data.length - activeCount} inactive · {profile?.department?.replace(/_/g,' ')} dept
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <FontAwesomeIcon icon={faUserPlus}/> Add Member
        </button>
      </div>

      {/* Empty */}
      {data.length === 0 ? (
        <div className="card" style={{ textAlign:'center', padding:'3rem', color:'var(--gray-400)' }}>
          <FontAwesomeIcon icon={faUsers} style={{ fontSize:'2rem', marginBottom:'0.75rem', opacity:0.35, display:'block' }}/>
          <p style={{ margin:0 }}>No team members yet. Add your first member!</p>
        </div>
      ) : (
        <div className="grid-3">
          {data.map((m, i) => (
            <motion.div key={m.id} className="card"
              initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay:i*0.06 }}
              style={{ opacity:m.is_active?1:0.55, borderTop:`3px solid ${m.is_active?'var(--teal)':'#6b7280'}` }}>

              {/* Avatar + actions */}
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'0.875rem' }}>
                <div style={{ display:'flex', alignItems:'center', gap:'0.7rem' }}>
                  <div style={{ width:42, height:42, borderRadius:'50%', flexShrink:0, background:'rgba(59,186,156,0.15)', border:'2px solid var(--teal)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:'1rem', color:'var(--teal)' }}>
                    {m.full_name?.charAt(0)?.toUpperCase()}
                  </div>
                  <div style={{ minWidth:0 }}>
                    <div style={{ fontWeight:700, fontSize:'0.9rem', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{m.full_name}</div>
                    <div style={{ fontSize:'0.72rem', color:'var(--gray-400)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{m.email}</div>
                  </div>
                </div>
                <div style={{ display:'flex', gap:'0.3rem', flexShrink:0 }}>
                  <button className="btn btn-ghost" style={{ padding:'0.22rem 0.45rem', fontSize:'0.72rem' }} onClick={()=>openEdit(m)}><FontAwesomeIcon icon={faEdit}/></button>
                  {m.is_active && <button className="btn btn-danger" style={{ padding:'0.22rem 0.45rem', fontSize:'0.72rem' }} onClick={()=>handleDeactivate(m)}><FontAwesomeIcon icon={faTrash}/></button>}
                </div>
              </div>

              {/* Status */}
              <span className="badge" style={{ background:m.is_active?'rgba(34,197,94,0.1)':'rgba(107,114,128,0.15)', color:m.is_active?'#22c55e':'#6b7280', marginBottom:'0.875rem', display:'inline-block' }}>
                {m.is_active ? 'Active' : 'Inactive'}
              </span>

              {/* Info grid */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.55rem' }}>
                <div style={{ background:'var(--surface-2)', borderRadius:'var(--radius-sm)', padding:'0.55rem 0.7rem' }}>
                  <div style={{ fontSize:'0.82rem', fontWeight:700, color:m.salary?'var(--teal)':'var(--gray-500)' }}>
                    {m.salary ? `PKR ${(m.salary/1000).toFixed(0)}k` : 'Not set'}
                  </div>
                  <div style={{ fontSize:'0.67rem', color:'var(--gray-400)', display:'flex', alignItems:'center', gap:'0.3rem' }}>
                    <FontAwesomeIcon icon={faMoneyBill} style={{ fontSize:'0.6rem' }}/> Monthly
                  </div>
                </div>
                <div style={{ background:'var(--surface-2)', borderRadius:'var(--radius-sm)', padding:'0.55rem 0.7rem' }}>
                  <div style={{ fontSize:'0.82rem', fontWeight:700 }}>
                    {m.joining_date ? format(new Date(m.joining_date), 'MMM yyyy') : '—'}
                  </div>
                  <div style={{ fontSize:'0.67rem', color:'var(--gray-400)', display:'flex', alignItems:'center', gap:'0.3rem' }}>
                    <FontAwesomeIcon icon={faCalendar} style={{ fontSize:'0.6rem' }}/> Joined
                  </div>
                </div>
              </div>

              {m.phone && (
                <div style={{ marginTop:'0.6rem', fontSize:'0.74rem', color:'var(--gray-400)', display:'flex', alignItems:'center', gap:'0.35rem' }}>
                  <FontAwesomeIcon icon={faPhone} style={{ fontSize:'0.6rem' }}/> {m.phone}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal open={showModal} onClose={()=>setShowModal(false)} title={selected?'Edit Member':'Add Team Member'}>
        <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
          <div className="grid-2">
            <div><label className="input-label">Full Name *</label><input className="input-field" value={form.full_name} onChange={e=>setForm({...form,full_name:e.target.value})} placeholder="Jane Smith"/></div>
            <div><label className="input-label">Email *</label><input className="input-field" type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} disabled={!!selected}/></div>
          </div>
          {!selected && <div><label className="input-label">Password</label><input className="input-field" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="Default: changeme123"/></div>}
          <div className="grid-2">
            <div><label className="input-label">Phone</label><input className="input-field" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="+92 300 0000000"/></div>
            <div><label className="input-label">Joining Date</label><input className="input-field" type="date" value={form.joining_date} onChange={e=>setForm({...form,joining_date:e.target.value})}/></div>
          </div>
          <div><label className="input-label">Address</label><textarea className="input-field" value={form.address} onChange={e=>setForm({...form,address:e.target.value})} rows={2} style={{ resize:'vertical' }}/></div>
          <div style={{ display:'flex', gap:'0.75rem', justifyContent:'flex-end' }}>
            <button className="btn btn-ghost" onClick={()=>setShowModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving?'Saving...':selected?'Update':'Add Member'}</button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
