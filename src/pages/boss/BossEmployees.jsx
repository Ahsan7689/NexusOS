import { useState } from 'react'
import { motion } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faEdit, faTrash, faSearch, faUserPlus } from '@fortawesome/free-solid-svg-icons'
import Modal from '../../components/shared/Modal'
import { TablePageSkeleton } from '../../components/shared/SkeletonCard'
import { useCachedFetch } from '../../hooks/useCachedFetch'
import { supabase, cacheClear } from '../../lib/supabase'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

const DEPARTMENTS = ['development','marketing','customer_support','design','sales','hr']
const DEPT_COLORS = { development:'#3BBA9C', marketing:'#fb923c', customer_support:'#60a5fa', design:'#a78bfa', sales:'#f472b6', hr:'#34d399' }
const ROLE_COLOR  = { boss:'#ef4444', manager:'#fb923c', employee:'var(--teal)' }

const EMPTY_FORM = { full_name:'', email:'', password:'', role:'employee', department:'', phone:'', address:'', manager_id:'', joining_date: format(new Date(),'yyyy-MM-dd') }

export default function BossEmployees() {
  const [search,     setSearch]     = useState('')
  const [filterDept, setFilterDept] = useState('')
  const [filterRole, setFilterRole] = useState('')
  const [showModal,  setShowModal]  = useState(false)
  const [showDel,    setShowDel]    = useState(false)
  const [selected,   setSelected]   = useState(null)
  const [form,       setForm]       = useState(EMPTY_FORM)
  const [saving,     setSaving]     = useState(false)
  const [deleting,   setDeleting]   = useState(false)

  const { data, loading, setData } = useCachedFetch('boss-employees', async () => {
    const [empRes, mgrRes] = await Promise.all([
      supabase.from('profiles').select('*, manager:manager_id(full_name,department)').order('created_at',{ascending:false}),
      supabase.from('profiles').select('id,full_name,department').eq('role','manager'),
    ])
    return { employees: empRes.data || [], managers: mgrRes.data || [] }
  }, [])

  const refresh = async () => {
    cacheClear('boss-employees')
    const [empRes, mgrRes] = await Promise.all([
      supabase.from('profiles').select('*, manager:manager_id(full_name,department)').order('created_at',{ascending:false}),
      supabase.from('profiles').select('id,full_name,department').eq('role','manager'),
    ])
    setData({ employees: empRes.data || [], managers: mgrRes.data || [] })
  }

  const openCreate = () => { setSelected(null); setForm(EMPTY_FORM); setShowModal(true) }
  const openEdit   = (emp) => {
    setSelected(emp)
    setForm({ full_name:emp.full_name, email:emp.email, password:'', role:emp.role, department:emp.department||'', phone:emp.phone||'', address:emp.address||'', manager_id:emp.manager_id||'', joining_date:emp.joining_date||'' })
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.full_name || !form.email) return toast.error('Name and email required')
    setSaving(true)
    try {
      if (!selected) {
        const { data: authData, error: authErr } = await supabase.auth.admin.createUser({ email:form.email, password:form.password||'changeme123', email_confirm:true })
        if (authErr) throw authErr
        const { error: profErr } = await supabase.from('profiles').insert({ id:authData.user.id, email:form.email, full_name:form.full_name, role:form.role, department:form.department||null, phone:form.phone||null, address:form.address||null, manager_id:form.manager_id||null, joining_date:form.joining_date })
        if (profErr) throw profErr
        toast.success('Employee created!')
      } else {
        const { error } = await supabase.from('profiles').update({ full_name:form.full_name, role:form.role, department:form.department||null, phone:form.phone||null, address:form.address||null, manager_id:form.manager_id||null, joining_date:form.joining_date }).eq('id', selected.id)
        if (error) throw error
        toast.success('Profile updated!')
      }
      setShowModal(false)
      refresh()
    } catch (err) { toast.error(err.message) }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    if (!selected) return
    setDeleting(true)
    try {
      const { error } = await supabase.from('profiles').update({ is_active:false }).eq('id', selected.id)
      if (error) throw error
      toast.success('Employee deactivated')
      setShowDel(false)
      refresh()
    } catch (err) { toast.error(err.message) }
    finally { setDeleting(false) }
  }

  if (loading || !data) return <TablePageSkeleton filterCount={3} />

  const { employees, managers } = data
  const filtered = employees.filter(e => {
    const q = search.toLowerCase()
    return (!q || e.full_name?.toLowerCase().includes(q) || e.email?.toLowerCase().includes(q))
        && (!filterDept || e.department === filterDept)
        && (!filterRole || e.role === filterRole)
  })

  return (
    <div style={{display:'flex',flexDirection:'column',gap:'1.25rem'}}>
      {/* Header */}
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-end',flexWrap:'wrap',gap:'0.75rem'}}>
        <div>
          <h1 className="page-title">All People</h1>
          <p className="page-subtitle">{employees.length} members across all departments</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <FontAwesomeIcon icon={faUserPlus}/> Add Member
        </button>
      </div>

      {/* Filters */}
      <div style={{display:'flex',gap:'0.75rem',flexWrap:'wrap'}}>
        <div style={{position:'relative',flex:1,minWidth:180}}>
          <FontAwesomeIcon icon={faSearch} style={{position:'absolute',left:'0.75rem',top:'50%',transform:'translateY(-50%)',color:'var(--gray-400)',fontSize:'0.8rem',pointerEvents:'none'}}/>
          <input className="input-field" placeholder="Search name or email..." value={search} onChange={e=>setSearch(e.target.value)} style={{paddingLeft:'2.25rem'}}/>
        </div>
        <select className="input-field" value={filterDept} onChange={e=>setFilterDept(e.target.value)} style={{width:'auto'}}>
          <option value="">All Departments</option>
          {DEPARTMENTS.map(d=><option key={d} value={d}>{d.replace('_',' ')}</option>)}
        </select>
        <select className="input-field" value={filterRole} onChange={e=>setFilterRole(e.target.value)} style={{width:'auto'}}>
          <option value="">All Roles</option>
          <option value="boss">Boss</option>
          <option value="manager">Manager</option>
          <option value="employee">Employee</option>
        </select>
      </div>

      {/* Table */}
      <div className="table-wrapper">
        <table>
          <thead><tr><th>Member</th><th>Role</th><th>Department</th><th>Manager</th><th>Joined</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {filtered.length === 0
              ? <tr><td colSpan={7} style={{textAlign:'center',padding:'2.5rem',color:'var(--gray-400)'}}>No members found</td></tr>
              : filtered.map(emp=>(
                <motion.tr key={emp.id} initial={{opacity:0}} animate={{opacity:1}}>
                  <td>
                    <div style={{display:'flex',alignItems:'center',gap:'0.7rem'}}>
                      <div style={{width:34,height:34,borderRadius:'50%',background:`${ROLE_COLOR[emp.role]||'var(--teal)'}22`,border:`2px solid ${ROLE_COLOR[emp.role]||'var(--teal)'}`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:'0.78rem',fontWeight:700,color:ROLE_COLOR[emp.role]||'var(--teal)',flexShrink:0}}>
                        {emp.full_name?.charAt(0)?.toUpperCase()}
                      </div>
                      <div>
                        <div style={{fontWeight:600,fontSize:'0.85rem'}}>{emp.full_name}</div>
                        <div style={{fontSize:'0.72rem',color:'var(--gray-400)'}}>{emp.email}</div>
                      </div>
                    </div>
                  </td>
                  <td><span className="badge" style={{background:`${ROLE_COLOR[emp.role]}22`,color:ROLE_COLOR[emp.role]}}>{emp.role}</span></td>
                  <td><span style={{fontSize:'0.8rem',color:DEPT_COLORS[emp.department]||'var(--gray-400)',textTransform:'capitalize'}}>{emp.department?.replace('_',' ')||'—'}</span></td>
                  <td style={{color:'var(--gray-300)',fontSize:'0.8rem'}}>{emp.manager?.full_name||'—'}</td>
                  <td style={{color:'var(--gray-400)',fontSize:'0.8rem'}}>{emp.joining_date?format(new Date(emp.joining_date),'MMM dd, yyyy'):'—'}</td>
                  <td><span className="badge" style={{background:emp.is_active?'rgba(34,197,94,0.1)':'rgba(239,68,68,0.1)',color:emp.is_active?'#22c55e':'#ef4444'}}>{emp.is_active?'Active':'Inactive'}</span></td>
                  <td>
                    <div style={{display:'flex',gap:'0.4rem'}}>
                      <button className="btn btn-ghost" style={{padding:'0.3rem 0.6rem',fontSize:'0.75rem'}} onClick={()=>openEdit(emp)}><FontAwesomeIcon icon={faEdit}/></button>
                      <button className="btn btn-danger" style={{padding:'0.3rem 0.6rem',fontSize:'0.75rem'}} onClick={()=>{setSelected(emp);setShowDel(true)}}><FontAwesomeIcon icon={faTrash}/></button>
                    </div>
                  </td>
                </motion.tr>
              ))}
          </tbody>
        </table>
      </div>

      {/* Create/Edit Modal */}
      <Modal open={showModal} onClose={()=>setShowModal(false)} title={selected?'Edit Profile':'Add New Member'}>
        <div style={{display:'flex',flexDirection:'column',gap:'1rem'}}>
          <div className="grid-2">
            <div><label className="input-label">Full Name *</label><input className="input-field" placeholder="John Doe" value={form.full_name} onChange={e=>setForm({...form,full_name:e.target.value})}/></div>
            <div><label className="input-label">Email *</label><input className="input-field" type="email" placeholder="john@agency.com" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} disabled={!!selected}/></div>
          </div>
          {!selected && <div><label className="input-label">Temporary Password</label><input className="input-field" type="password" placeholder="Default: changeme123" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></div>}
          <div className="grid-2">
            <div><label className="input-label">Role</label>
              <select className="input-field" value={form.role} onChange={e=>setForm({...form,role:e.target.value})}>
                <option value="employee">Employee</option><option value="manager">Manager</option><option value="boss">Boss</option>
              </select>
            </div>
            <div><label className="input-label">Department</label>
              <select className="input-field" value={form.department} onChange={e=>setForm({...form,department:e.target.value})}>
                <option value="">Select Department</option>
                {DEPARTMENTS.map(d=><option key={d} value={d}>{d.replace('_',' ')}</option>)}
              </select>
            </div>
          </div>
          {form.role==='employee' && (
            <div><label className="input-label">Assign to Manager</label>
              <select className="input-field" value={form.manager_id} onChange={e=>setForm({...form,manager_id:e.target.value})}>
                <option value="">Select Manager</option>
                {managers.map(m=><option key={m.id} value={m.id}>{m.full_name} ({m.department?.replace('_',' ')})</option>)}
              </select>
            </div>
          )}
          <div className="grid-2">
            <div><label className="input-label">Phone</label><input className="input-field" placeholder="+92 300 0000000" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></div>
            <div><label className="input-label">Joining Date</label><input className="input-field" type="date" value={form.joining_date} onChange={e=>setForm({...form,joining_date:e.target.value})}/></div>
          </div>
          <div><label className="input-label">Address</label><textarea className="input-field" placeholder="Full address..." value={form.address} onChange={e=>setForm({...form,address:e.target.value})} rows={2} style={{resize:'vertical'}}/></div>
          <div style={{display:'flex',gap:'0.75rem',justifyContent:'flex-end',marginTop:'0.25rem'}}>
            <button className="btn btn-ghost" onClick={()=>setShowModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving?'Saving...':selected?'Update Profile':'Create Account'}</button>
          </div>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal open={showDel} onClose={()=>setShowDel(false)} title="Deactivate Member" maxWidth={400}>
        <p style={{color:'var(--gray-300)',marginBottom:'1.5rem',lineHeight:1.6}}>Deactivate <strong style={{color:'var(--white)'}}>{selected?.full_name}</strong>? They'll lose system access.</p>
        <div style={{display:'flex',gap:'0.75rem',justifyContent:'flex-end'}}>
          <button className="btn btn-ghost" onClick={()=>setShowDel(false)}>Cancel</button>
          <button className="btn btn-danger" onClick={handleDelete} disabled={deleting}>{deleting?'Deactivating...':'Deactivate'}</button>
        </div>
      </Modal>
    </div>
  )
}
