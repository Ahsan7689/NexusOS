import { motion } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faUsers, faTasks, faCheckCircle, faClock, faArrowRight } from '@fortawesome/free-solid-svg-icons'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import StatCard from '../../components/shared/StatCard'
import { DashboardSkeleton } from '../../components/shared/SkeletonCard'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import { useCachedFetch } from '../../hooks/useCachedFetch'
import { format } from 'date-fns'
import { Link } from 'react-router-dom'

const S_CLR  = { pending:'#6b7280', in_progress:'#60a5fa', review:'#a78bfa', completed:'#3BBA9C', cancelled:'#ef4444' }
const AT_CLR = { present:'#3BBA9C', absent:'#ef4444', half_day:'#fb923c', leave:'#a78bfa', holiday:'#60a5fa' }

export default function ManagerDashboard() {
  const { profile } = useAuthStore()

  const { data, loading } = useCachedFetch(
    `mgr-dash-${profile?.id}`,
    async () => {
      const today = format(new Date(), 'yyyy-MM-dd')
      const [teamRes, taskRes, attRes] = await Promise.all([
        supabase.from('profiles').select('id,full_name').eq('manager_id', profile.id).eq('is_active', true),
        supabase.from('tasks').select('id,title,status').eq('assigned_by', profile.id).order('created_at',{ascending:false}).limit(20),
        supabase.from('attendance').select('employee_id,status').eq('date', today),
      ])
      const team = teamRes.data || []
      const tasks = taskRes.data || []
      return { team, tasks, todayAtt: (attRes.data||[]).filter(a=>team.map(m=>m.id).includes(a.employee_id)) }
    },
    [profile?.id]
  )

  if (loading || !data) return <DashboardSkeleton />

  const { team, tasks, todayAtt } = data
  const chartData = [
    { name:'Pending',     count:tasks.filter(t=>t.status==='pending').length,     fill:'#6b7280' },
    { name:'In Progress', count:tasks.filter(t=>t.status==='in_progress').length, fill:'#60a5fa' },
    { name:'Review',      count:tasks.filter(t=>t.status==='review').length,      fill:'#a78bfa' },
    { name:'Done',        count:tasks.filter(t=>t.status==='completed').length,   fill:'#3BBA9C' },
  ]

  return (
    <div style={{display:'flex',flexDirection:'column',gap:'1.25rem'}}>
      <div className="page-header">
        <h1 className="page-title">Team Dashboard</h1>
        <p className="page-subtitle">Welcome, {profile?.full_name?.split(' ')[0]} · {profile?.department?.replace('_',' ')}</p>
      </div>

      <div className="grid-4">
        <StatCard icon={faUsers}       label="Team Size"   value={team.length}  delay={0} />
        <StatCard icon={faTasks}       label="Total Tasks" value={tasks.length} color="#60a5fa" delay={0.05} />
        <StatCard icon={faCheckCircle} label="Completed"   value={tasks.filter(t=>t.status==='completed').length} color="#22c55e" delay={0.1} />
        <StatCard icon={faClock}       label="Pending"     value={tasks.filter(t=>t.status==='pending').length}   color="#f59e0b" delay={0.15} />
      </div>

      <div className="dash-two-col">
        <motion.div className="card" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:0.1}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1rem'}}>
            <h3 style={{fontSize:'0.95rem',fontWeight:700}}>Task Overview</h3>
            <Link to="/manager/tasks" style={{fontSize:'0.75rem',color:'var(--teal)',display:'flex',alignItems:'center',gap:'0.3rem'}}>
              Manage <FontAwesomeIcon icon={faArrowRight} style={{fontSize:'0.65rem'}}/>
            </Link>
          </div>
          <ResponsiveContainer width="100%" height={175}>
            <BarChart data={chartData} barSize={24}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)"/>
              <XAxis dataKey="name" tick={{fontSize:11,fill:'#718096'}}/>
              <YAxis tick={{fontSize:11,fill:'#718096'}} allowDecimals={false}/>
              <Tooltip contentStyle={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:8,fontSize:12}}/>
              <Bar dataKey="count" radius={[4,4,0,0]}>{chartData.map((e,i)=><Cell key={i} fill={e.fill}/>)}</Bar>
            </BarChart>
          </ResponsiveContainer>
          <div style={{marginTop:'0.75rem',display:'flex',flexDirection:'column',gap:'0.35rem'}}>
            {tasks.slice(0,4).map(t=>(
              <div key={t.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0.45rem 0.7rem',background:'var(--surface-2)',borderRadius:'var(--radius-sm)',gap:'0.5rem'}}>
                <span style={{fontSize:'0.82rem',fontWeight:500,flex:1,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{t.title}</span>
                <span className="badge" style={{background:`${S_CLR[t.status]}20`,color:S_CLR[t.status],flexShrink:0}}>{t.status?.replace('_',' ')}</span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div className="card" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:0.15}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1rem'}}>
            <h3 style={{fontSize:'0.95rem',fontWeight:700}}>Today's Attendance</h3>
            <Link to="/manager/attendance" style={{fontSize:'0.75rem',color:'var(--teal)'}}>Mark</Link>
          </div>
          <div className="att-quick-grid" style={{marginBottom:'1rem'}}>
            {[{label:'Present',val:todayAtt.filter(a=>a.status==='present').length,color:'#3BBA9C'},
              {label:'Absent', val:todayAtt.filter(a=>a.status==='absent').length, color:'#ef4444'}].map(s=>(
              <div key={s.label} style={{background:'var(--surface-2)',borderRadius:'var(--radius-sm)',padding:'0.75rem',textAlign:'center'}}>
                <div style={{fontSize:'1.5rem',fontWeight:800,color:s.color}}>{s.val}</div>
                <div style={{fontSize:'0.72rem',color:'var(--gray-400)'}}>{s.label}</div>
              </div>
            ))}
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:'0.35rem'}}>
            {team.length===0
              ? <p style={{color:'var(--gray-400)',fontSize:'0.82rem',textAlign:'center',padding:'1rem'}}>No team members yet</p>
              : team.map(m=>{
                  const a = todayAtt.find(x=>x.employee_id===m.id)
                  return (
                    <div key={m.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0.45rem 0.7rem',background:'var(--surface-2)',borderRadius:'var(--radius-sm)',gap:'0.5rem'}}>
                      <span style={{fontSize:'0.82rem',fontWeight:500,flex:1,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{m.full_name}</span>
                      {a ? <span className="badge" style={{background:`${AT_CLR[a.status]}20`,color:AT_CLR[a.status],flexShrink:0}}>{a.status.replace('_',' ')}</span>
                         : <span className="badge badge-gray" style={{flexShrink:0}}>—</span>}
                    </div>
                  )
                })}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
