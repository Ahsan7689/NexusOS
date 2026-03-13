import { motion } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faTasks, faCheckCircle, faClock, faMoneyBill, faCalendarCheck, faArrowRight } from '@fortawesome/free-solid-svg-icons'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import { useCachedFetch } from '../../hooks/useCachedFetch'
import { format } from 'date-fns'
import { Link } from 'react-router-dom'
import StatCard from '../../components/shared/StatCard'
import { DashboardSkeleton } from '../../components/shared/SkeletonCard'

const P_CLR = { low:'#60a5fa', medium:'#3BBA9C', high:'#fb923c', urgent:'#ef4444' }
const S_CLR = { pending:'#6b7280', in_progress:'#60a5fa', review:'#a78bfa', completed:'#3BBA9C', cancelled:'#ef4444' }
const A_CLR = { present:'#22c55e', absent:'#ef4444', half_day:'#fb923c', leave:'#a78bfa', holiday:'#60a5fa' }

export default function EmployeeDashboard() {
  const { profile } = useAuthStore()

  const { data, loading } = useCachedFetch(
    `emp-dash-${profile?.id}`,
    async () => {
      const today = format(new Date(), 'yyyy-MM-dd')
      const [tasksRes, attRes, todayRes, salRes] = await Promise.all([
        supabase.from('tasks').select('id,title,status,priority,completion_percentage,due_date').eq('assigned_to', profile.id).order('created_at',{ascending:false}).limit(10),
        supabase.from('attendance').select('status').eq('employee_id', profile.id).order('date',{ascending:false}).limit(30),
        supabase.from('attendance').select('*').eq('employee_id', profile.id).eq('date', today).maybeSingle(),
        supabase.from('salary_packages').select('monthly_salary').eq('employee_id', profile.id).order('created_at',{ascending:false}).limit(1).maybeSingle(),
      ])
      return {
        tasks:     tasksRes.data || [],
        att:       attRes.data   || [],
        todayAtt:  todayRes.data ?? null,
        salary:    salRes.data   ?? null,
      }
    },
    [profile?.id]
  )

  if (loading || !data) return <DashboardSkeleton />

  const { tasks, att, todayAtt, salary } = data
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening'

  return (
    <div style={{display:'flex',flexDirection:'column',gap:'1.25rem'}}>
      <div className="page-header">
        <h1 className="page-title">Good {greeting}, {profile?.full_name?.split(' ')[0]}! 👋</h1>
        <p className="page-subtitle">{format(new Date(), 'EEEE, MMMM dd, yyyy')}</p>
      </div>

      {/* Attendance banner */}
      <motion.div initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}} style={{
        padding:'0.875rem 1.125rem',
        background: todayAtt ? `${A_CLR[todayAtt.status]||'var(--teal)'}12` : 'rgba(251,146,60,0.08)',
        border:`1px solid ${todayAtt ? `${A_CLR[todayAtt.status]}30` : 'rgba(251,146,60,0.25)'}`,
        borderRadius:'var(--radius-md)', display:'flex', alignItems:'center', gap:'0.75rem',
      }}>
        <FontAwesomeIcon icon={faCalendarCheck} style={{color: todayAtt ? A_CLR[todayAtt.status] : '#fb923c', fontSize:'1rem', flexShrink:0}}/>
        <div>
          <div style={{fontWeight:600,fontSize:'0.88rem'}}>
            {todayAtt ? `Today: ${todayAtt.status.replace('_',' ').toUpperCase()}` : "Today's attendance not marked yet"}
          </div>
          {todayAtt?.check_in && (
            <div style={{fontSize:'0.75rem',color:'var(--gray-400)'}}>
              In: {todayAtt.check_in}{todayAtt.check_out && ` · Out: ${todayAtt.check_out}`}
              {todayAtt.overtime_hours > 0 && ` · OT: ${todayAtt.overtime_hours}h`}
            </div>
          )}
        </div>
      </motion.div>

      <div className="grid-4">
        <StatCard icon={faTasks}       label="Total Tasks" value={tasks.length}                              delay={0} />
        <StatCard icon={faCheckCircle} label="Completed"   value={tasks.filter(t=>t.status==='completed').length} color="#22c55e" delay={0.05} />
        <StatCard icon={faClock}       label="Pending"     value={tasks.filter(t=>t.status==='pending').length}   color="#f59e0b" delay={0.1} />
        <StatCard icon={faMoneyBill}   label="Monthly"     value={salary ? `PKR ${Math.round(salary.monthly_salary/1000)}k` : '—'} color={salary?'var(--teal)':'#6b7280'} delay={0.15}/>
      </div>

      <div className="dash-two-col">
        <motion.div className="card" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:0.1}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1rem'}}>
            <h3 style={{fontSize:'0.95rem',fontWeight:700}}>My Tasks</h3>
            <Link to="/employee/tasks" style={{fontSize:'0.75rem',color:'var(--teal)',display:'flex',alignItems:'center',gap:'0.3rem'}}>
              View all <FontAwesomeIcon icon={faArrowRight} style={{fontSize:'0.65rem'}}/>
            </Link>
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:'0.4rem'}}>
            {tasks.slice(0,6).map(t=>(
              <div key={t.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0.55rem 0.8rem',background:'var(--surface-2)',borderRadius:'var(--radius-sm)',border:'1px solid var(--border)',gap:'0.5rem'}}>
                <div style={{display:'flex',alignItems:'center',gap:'0.5rem',flex:1,minWidth:0}}>
                  <div style={{width:3,height:22,background:P_CLR[t.priority]||'var(--gray-400)',borderRadius:2,flexShrink:0}}/>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:'0.82rem',fontWeight:600,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{t.title}</div>
                    {t.due_date && <div style={{fontSize:'0.68rem',color:new Date(t.due_date)<new Date()&&t.status!=='completed'?'#ef4444':'var(--gray-400)'}}>Due {format(new Date(t.due_date),'MMM dd')}</div>}
                  </div>
                </div>
                <span className="badge" style={{background:`${S_CLR[t.status]}20`,color:S_CLR[t.status],flexShrink:0}}>{t.status?.replace('_',' ')}</span>
              </div>
            ))}
            {tasks.length===0 && <p style={{color:'var(--gray-400)',textAlign:'center',padding:'1.5rem',fontSize:'0.85rem'}}>No tasks assigned yet</p>}
          </div>
        </motion.div>

        <motion.div className="card" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:0.15}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1rem'}}>
            <h3 style={{fontSize:'0.95rem',fontWeight:700}}>Attendance (30d)</h3>
            <Link to="/employee/attendance" style={{fontSize:'0.75rem',color:'var(--teal)'}}>Details</Link>
          </div>
          <div className="grid-2" style={{marginBottom:'1rem'}}>
            {[
              {label:'Present',  val:att.filter(a=>a.status==='present').length,  color:'#3BBA9C'},
              {label:'Half Days',val:att.filter(a=>a.status==='half_day').length, color:'#fb923c'},
              {label:'Absent',   val:att.filter(a=>a.status==='absent').length,   color:'#ef4444'},
              {label:'On Leave', val:att.filter(a=>a.status==='leave').length,    color:'#a78bfa'},
            ].map(s=>(
              <div key={s.label} style={{background:'var(--surface-2)',borderRadius:8,padding:'0.6rem 0.75rem'}}>
                <div style={{fontSize:'1.2rem',fontWeight:800,color:s.color}}>{s.val}</div>
                <div style={{fontSize:'0.68rem',color:'var(--gray-400)'}}>{s.label}</div>
              </div>
            ))}
          </div>
          {salary && (
            <div style={{background:'rgba(59,186,156,0.08)',borderRadius:'var(--radius-sm)',padding:'0.875rem',border:'1px solid rgba(59,186,156,0.15)'}}>
              <div style={{fontSize:'0.65rem',color:'var(--gray-400)',textTransform:'uppercase',letterSpacing:'0.05em',marginBottom:'0.35rem'}}>Salary Package</div>
              <div style={{fontSize:'1.15rem',fontWeight:800,color:'var(--teal)',fontFamily:'var(--font-display)'}}>PKR {salary.monthly_salary?.toLocaleString()}</div>
              <div style={{fontSize:'0.72rem',color:'var(--gray-400)',marginTop:'0.2rem'}}>Per day: PKR {(salary.monthly_salary/26).toFixed(0)}</div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
