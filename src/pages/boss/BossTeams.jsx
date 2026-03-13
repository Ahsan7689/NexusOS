import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faUserTie, faUsers, faPlus, faEdit, faTrash, faChevronDown, faChevronUp, faPhone } from '@fortawesome/free-solid-svg-icons'
import Modal from '../../components/shared/Modal'
import { CardListSkeleton } from '../../components/shared/SkeletonCard'
import { useCachedFetch } from '../../hooks/useCachedFetch'
import { supabase, cacheClear } from '../../lib/supabase'
import toast from 'react-hot-toast'

const DEPARTMENTS = ['development','marketing','customer_support','design','sales','hr']
const DEPT_COLORS = {
  development:'#3BBA9C', marketing:'#fb923c', customer_support:'#60a5fa',
  design:'#a78bfa', sales:'#f472b6', hr:'#34d399'
}
const EMPTY_FORM = { full_name:'', email:'', password:'', department:'development', phone:'' }

export default function BossTeams() {
  const [showModal, setShowModal] = useState(false)
  const [selected,  setSelected]  = useState(null)
  const [expanded,  setExpanded]  = useState({})
  const [form,      setForm]      = useState(EMPTY_FORM)
  const [saving,    setSaving]    = useState(false)

  const { data, loading, setData } = useCachedFetch('boss-teams', async () => {
    // Two simple queries instead of nested join — avoids FK constraint issues
    const [mgrRes, empRes, salRes] = await Promise.all([
      supabase.from('profiles')
        .select('id, full_name, email, department, phone, is_active')
        .eq('role', 'manager').eq('is_active', true).order('department'),
      supabase.from('profiles')
        .select('id, full_name, email, department, is_active, manager_id')
        .eq('role', 'employee').eq('is_active', true),
      supabase.from('salary_packages')
        .select('employee_id, monthly_salary').order('created_at', { ascending: false }),
    ])

    const managers  = mgrRes.data  || []
    const employees = empRes.data  || []
    const salaries  = salRes.data  || []

    // Attach team members and salary to each manager
    return managers.map(mgr => ({
      ...mgr,
      team:   employees.filter(e => e.manager_id === mgr.id),
      salary: salaries.find(s => s.employee_id === mgr.id)?.monthly_salary ?? null,
    }))
  }, [])

  const refresh = async () => {
    cacheClear('boss-teams')
    const [mgrRes, empRes, salRes] = await Promise.all([
      supabase.from('profiles').select('id,full_name,email,department,phone,is_active').eq('role','manager').eq('is_active',true).order('department'),
      supabase.from('profiles').select('id,full_name,email,department,is_active,manager_id').eq('role','employee').eq('is_active',true),
      supabase.from('salary_packages').select('employee_id,monthly_salary').order('created_at',{ascending:false}),
    ])
    const mgrs = mgrRes.data || []
    const emps = empRes.data || []
    const sals = salRes.data || []
    setData(mgrs.map(m => ({ ...m, team: emps.filter(e=>e.manager_id===m.id), salary: sals.find(s=>s.employee_id===m.id)?.monthly_salary??null })))
  }

  const openCreate = () => { setSelected(null); setForm(EMPTY_FORM); setShowModal(true) }
  const openEdit   = (mgr) => {
    setSelected(mgr)
    setForm({ full_name:mgr.full_name, email:mgr.email, password:'', department:mgr.department, phone:mgr.phone||'' })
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
          role:'manager', department:form.department, phone:form.phone||null,
        })
        if (error) throw error
        toast.success('Manager created!')
      } else {
        const { error } = await supabase.from('profiles')
          .update({ full_name:form.full_name, department:form.department, phone:form.phone||null })
          .eq('id', selected.id)
        if (error) throw error
        toast.success('Manager updated!')
      }
      setShowModal(false); refresh()
    } catch (err) { toast.error(err.message) }
    finally { setSaving(false) }
  }

  const handleDeactivate = async (mgr) => {
    if (!confirm(`Deactivate ${mgr.full_name}?`)) return
    const { error } = await supabase.from('profiles').update({ is_active:false }).eq('id', mgr.id)
    if (!error) { toast.success('Manager deactivated'); refresh() }
    else toast.error(error.message)
  }

  const toggleExpand = (id) => setExpanded(p => ({ ...p, [id]: !p[id] }))

  if (loading || !data) return <CardListSkeleton count={6} />

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'1.25rem' }}>
      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-end', flexWrap:'wrap', gap:'0.75rem' }}>
        <div>
          <h1 className="page-title">Department Managers</h1>
          <p className="page-subtitle">
            {data.length} managers · {data.reduce((s,m)=>s+(m.team?.length||0),0)} team members total
          </p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}><FontAwesomeIcon icon={faPlus}/> Add Manager</button>
      </div>

      {data.length === 0 ? (
        <div className="card" style={{ textAlign:'center', padding:'3rem', color:'var(--gray-400)' }}>
          <FontAwesomeIcon icon={faUserTie} style={{ fontSize:'2rem', marginBottom:'0.75rem', opacity:0.35, display:'block' }}/>
          <p style={{ margin:0 }}>No managers yet. Add one to get started.</p>
        </div>
      ) : (
        <div className="grid-3">
          {data.map((mgr, i) => {
            const deptColor = DEPT_COLORS[mgr.department] || 'var(--teal)'
            const isOpen    = !!expanded[mgr.id]
            return (
              <motion.div key={mgr.id} className="card"
                initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:i*0.06 }}
                style={{ padding:0, overflow:'hidden', borderTop:`3px solid ${deptColor}` }}>

                {/* Card body */}
                <div style={{ padding:'1rem 1.1rem 0.9rem' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'0.8rem' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:'0.7rem' }}>
                      <div style={{ width:42, height:42, borderRadius:'50%', flexShrink:0, background:`${deptColor}20`, border:`2px solid ${deptColor}`, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:'1rem', color:deptColor }}>
                        {mgr.full_name?.charAt(0)?.toUpperCase()}
                      </div>
                      <div style={{ minWidth:0 }}>
                        <div style={{ fontWeight:700, fontSize:'0.9rem', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{mgr.full_name}</div>
                        <div style={{ fontSize:'0.72rem', color:'var(--gray-400)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{mgr.email}</div>
                      </div>
                    </div>
                    <div style={{ display:'flex', gap:'0.3rem', flexShrink:0 }}>
                      <button className="btn btn-ghost" style={{ padding:'0.22rem 0.45rem', fontSize:'0.72rem' }} onClick={()=>openEdit(mgr)}><FontAwesomeIcon icon={faEdit}/></button>
                      <button className="btn btn-danger" style={{ padding:'0.22rem 0.45rem', fontSize:'0.72rem' }} onClick={()=>handleDeactivate(mgr)}><FontAwesomeIcon icon={faTrash}/></button>
                    </div>
                  </div>

                  <span style={{ display:'inline-flex', padding:'0.15rem 0.6rem', borderRadius:100, background:`${deptColor}18`, color:deptColor, fontSize:'0.68rem', fontWeight:600, textTransform:'capitalize', marginBottom:'0.8rem' }}>
                    {mgr.department?.replace(/_/g,' ')} Dept
                  </span>

                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.55rem' }}>
                    <div style={{ background:'var(--surface-2)', borderRadius:'var(--radius-sm)', padding:'0.55rem 0.7rem' }}>
                      <div style={{ fontSize:'1.2rem', fontWeight:800, color:deptColor }}>{mgr.team?.length || 0}</div>
                      <div style={{ fontSize:'0.67rem', color:'var(--gray-400)' }}>Team Members</div>
                    </div>
                    <div style={{ background:'var(--surface-2)', borderRadius:'var(--radius-sm)', padding:'0.55rem 0.7rem' }}>
                      <div style={{ fontSize:'0.82rem', fontWeight:700, color: mgr.salary ? 'var(--teal)' : 'var(--gray-500)' }}>
                        {mgr.salary ? `PKR ${(mgr.salary/1000).toFixed(0)}k` : 'Not set'}
                      </div>
                      <div style={{ fontSize:'0.67rem', color:'var(--gray-400)' }}>Monthly</div>
                    </div>
                  </div>

                  {mgr.phone && (
                    <div style={{ marginTop:'0.6rem', fontSize:'0.74rem', color:'var(--gray-400)', display:'flex', alignItems:'center', gap:'0.35rem' }}>
                      <FontAwesomeIcon icon={faPhone} style={{ fontSize:'0.6rem' }}/> {mgr.phone}
                    </div>
                  )}
                </div>

                {/* Team accordion */}
                {mgr.team?.length > 0 ? (
                  <>
                    <button onClick={()=>toggleExpand(mgr.id)} style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0.55rem 1.1rem', background:'var(--surface-2)', border:'none', borderTop:'1px solid var(--border)', cursor:'pointer', color:'var(--gray-300)', fontSize:'0.77rem', fontWeight:500 }}>
                      <span style={{ display:'flex', alignItems:'center', gap:'0.4rem' }}>
                        <FontAwesomeIcon icon={faUsers} style={{ fontSize:'0.7rem', color:deptColor }}/>
                        Team ({mgr.team.length})
                      </span>
                      <FontAwesomeIcon icon={isOpen ? faChevronUp : faChevronDown} style={{ fontSize:'0.62rem' }}/>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div key="team" initial={{ height:0, opacity:0 }} animate={{ height:'auto', opacity:1 }} exit={{ height:0, opacity:0 }} transition={{ duration:0.18 }} style={{ overflow:'hidden', borderTop:'1px solid var(--border)' }}>
                          <div style={{ padding:'0.5rem 0.875rem 0.75rem', display:'flex', flexDirection:'column', gap:'0.35rem' }}>
                            {mgr.team.map(member => (
                              <div key={member.id} style={{ display:'flex', alignItems:'center', gap:'0.55rem', padding:'0.4rem 0.6rem', background:'var(--surface-2)', borderRadius:'var(--radius-sm)' }}>
                                <div style={{ width:26, height:26, borderRadius:'50%', flexShrink:0, background:`${deptColor}18`, border:`1.5px solid ${deptColor}`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.65rem', fontWeight:700, color:deptColor }}>
                                  {member.full_name?.charAt(0)?.toUpperCase()}
                                </div>
                                <div style={{ flex:1, minWidth:0 }}>
                                  <div style={{ fontSize:'0.78rem', fontWeight:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{member.full_name}</div>
                                  <div style={{ fontSize:'0.65rem', color:'var(--gray-400)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{member.email}</div>
                                </div>
                                <span style={{ fontSize:'0.6rem', fontWeight:600, padding:'0.1rem 0.4rem', borderRadius:20, background:'rgba(34,197,94,0.12)', color:'#22c55e', flexShrink:0 }}>Active</span>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </>
                ) : (
                  <div style={{ padding:'0.5rem 1.1rem', borderTop:'1px solid var(--border)', fontSize:'0.74rem', color:'var(--gray-500)', display:'flex', alignItems:'center', gap:'0.4rem' }}>
                    <FontAwesomeIcon icon={faUsers} style={{ fontSize:'0.68rem' }}/> No team members assigned
                  </div>
                )}
              </motion.div>
            )
          })}
        </div>
      )}

      {/* Modal */}
      <Modal open={showModal} onClose={()=>setShowModal(false)} title={selected?'Edit Manager':'Add Manager'}>
        <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
          <div className="grid-2">
            <div><label className="input-label">Full Name *</label><input className="input-field" value={form.full_name} onChange={e=>setForm({...form,full_name:e.target.value})} placeholder="Jane Smith"/></div>
            <div><label className="input-label">Email *</label><input className="input-field" type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="jane@agency.com" disabled={!!selected}/></div>
          </div>
          {!selected && <div><label className="input-label">Password</label><input className="input-field" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="Default: changeme123"/></div>}
          <div className="grid-2">
            <div><label className="input-label">Department *</label>
              <select className="input-field" value={form.department} onChange={e=>setForm({...form,department:e.target.value})}>
                {DEPARTMENTS.map(d=><option key={d} value={d}>{d.replace(/_/g,' ')}</option>)}
              </select>
            </div>
            <div><label className="input-label">Phone</label><input className="input-field" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="+92 300 0000000"/></div>
          </div>
          <div style={{ display:'flex', gap:'0.75rem', justifyContent:'flex-end' }}>
            <button className="btn btn-ghost" onClick={()=>setShowModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving?'Saving...':selected?'Update':'Create Manager'}</button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
