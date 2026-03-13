import { motion } from 'framer-motion'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import StatCard from '../../components/shared/StatCard'
import { DashboardSkeleton } from '../../components/shared/SkeletonCard'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import { useCachedFetch } from '../../hooks/useCachedFetch'
import { format, subDays } from 'date-fns'
import { faUsers, faUserTie, faCheckCircle, faClock } from '@fortawesome/free-solid-svg-icons'

const COLORS = ['#3BBA9C','#60a5fa','#fb923c','#a78bfa','#f43f5e']
const S_CLR  = { pending:'#6b7280', in_progress:'#60a5fa', review:'#a78bfa', completed:'#3BBA9C', cancelled:'#ef4444' }

async function fetchBossDash() {
  const [empRes, taskRes, recentRes] = await Promise.all([
    supabase.from('profiles').select('role,department,is_active').eq('is_active', true),
    supabase.from('tasks').select('id,status,department,created_at'),
    supabase.from('tasks').select('id,title,status,department,completion_percentage,assigned_to(full_name)')
      .order('created_at', { ascending: false }).limit(8),
  ])
  const emps  = empRes.data  || []
  const tasks = taskRes.data || []

  const trend = Array.from({ length: 7 }, (_, i) => {
    const d = subDays(new Date(), 6 - i)
    const ds = format(d, 'yyyy-MM-dd')
    const dt = tasks.filter(t => t.created_at?.startsWith(ds))
    return { date: format(d,'MMM dd'), completed: dt.filter(t=>t.status==='completed').length, pending: dt.filter(t=>t.status==='pending').length }
  })

  const deptMap = {}
  tasks.forEach(t => { if (t.department) deptMap[t.department] = (deptMap[t.department]||0)+1 })

  return {
    stats: {
      employees: emps.filter(e=>e.role==='employee').length,
      managers:  emps.filter(e=>e.role==='manager').length,
      completed: tasks.filter(t=>t.status==='completed').length,
      pending:   tasks.filter(t=>t.status==='pending').length,
    },
    trend,
    deptData:    Object.entries(deptMap).map(([name,value])=>({ name: name.replace('_',' '), value })),
    recentTasks: recentRes.data || [],
  }
}

export default function BossDashboard() {
  const { profile } = useAuthStore()
  const { data, loading } = useCachedFetch('boss-dashboard', fetchBossDash, [])

  if (loading || !data) return <DashboardSkeleton />

  const { stats, trend, deptData, recentTasks } = data

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'1.25rem' }}>
      <div className="page-header">
        <h1 className="page-title">Agency Overview</h1>
        <p className="page-subtitle">Welcome back, {profile?.full_name?.split(' ')[0]} 👋</p>
      </div>

      <div className="grid-4">
        <StatCard icon={faUsers}       label="Employees"    value={stats.employees} delay={0} />
        <StatCard icon={faUserTie}     label="Managers"     value={stats.managers}  color="#fb923c" delay={0.05} />
        <StatCard icon={faCheckCircle} label="Tasks Done"   value={stats.completed} color="#22c55e" delay={0.1} />
        <StatCard icon={faClock}       label="Pending"      value={stats.pending}   color="#f59e0b" delay={0.15} />
      </div>

      <div className="dash-two-col">
        <motion.div className="card" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:0.1}}>
          <h3 style={{fontSize:'0.95rem',fontWeight:700,marginBottom:'1rem'}}>Task Activity (7 days)</h3>
          <ResponsiveContainer width="100%" height={210}>
            <AreaChart data={trend}>
              <defs>
                <linearGradient id="tG" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3BBA9C" stopOpacity={0.3}/><stop offset="95%" stopColor="#3BBA9C" stopOpacity={0}/></linearGradient>
                <linearGradient id="bG" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#60a5fa" stopOpacity={0.3}/><stop offset="95%" stopColor="#60a5fa" stopOpacity={0}/></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" tick={{fontSize:11,fill:'#718096'}} />
              <YAxis tick={{fontSize:11,fill:'#718096'}} allowDecimals={false} />
              <Tooltip contentStyle={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:8,fontSize:12}} />
              <Area type="monotone" dataKey="completed" stroke="#3BBA9C" fill="url(#tG)" strokeWidth={2} name="Completed" />
              <Area type="monotone" dataKey="pending"   stroke="#60a5fa" fill="url(#bG)" strokeWidth={2} name="Pending" />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div className="card" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:0.15}}>
          <h3 style={{fontSize:'0.95rem',fontWeight:700,marginBottom:'1rem'}}>Tasks by Department</h3>
          {deptData.length === 0
            ? <div style={{height:210,display:'flex',alignItems:'center',justifyContent:'center',color:'var(--gray-400)',fontSize:'0.85rem'}}>No data yet</div>
            : <ResponsiveContainer width="100%" height={210}>
                <PieChart>
                  <Pie data={deptData} cx="50%" cy="45%" innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="value">
                    {deptData.map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                  </Pie>
                  <Tooltip contentStyle={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:8,fontSize:12}} />
                  <Legend iconSize={8} wrapperStyle={{fontSize:11,paddingTop:6}} />
                </PieChart>
              </ResponsiveContainer>
          }
        </motion.div>
      </div>

      <motion.div className="card" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:0.2}}>
        <h3 style={{fontSize:'0.95rem',fontWeight:700,marginBottom:'1rem'}}>Recent Tasks</h3>
        <div className="table-wrapper">
          <table>
            <thead><tr><th>Task</th><th>Assigned To</th><th>Department</th><th>Status</th><th>Progress</th></tr></thead>
            <tbody>
              {recentTasks.map(t => (
                <tr key={t.id}>
                  <td style={{fontWeight:500,maxWidth:180,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{t.title}</td>
                  <td style={{color:'var(--gray-300)'}}>{t.assigned_to?.full_name||'—'}</td>
                  <td><span className="badge badge-blue" style={{textTransform:'capitalize'}}>{t.department?.replace('_',' ')}</span></td>
                  <td><span className="badge" style={{background:`${S_CLR[t.status]}20`,color:S_CLR[t.status]}}>{t.status?.replace('_',' ')}</span></td>
                  <td>
                    <div style={{display:'flex',alignItems:'center',gap:'0.5rem',minWidth:80}}>
                      <div className="progress-bar" style={{flex:1}}><div className="progress-fill" style={{width:`${t.completion_percentage||0}%`}}/></div>
                      <span style={{fontSize:'0.72rem',color:'var(--teal)',fontWeight:600}}>{t.completion_percentage||0}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  )
}
