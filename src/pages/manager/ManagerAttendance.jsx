import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCalendarCheck, faSave, faFilePdf } from '@fortawesome/free-solid-svg-icons'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'
import { format, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

const STATUSES = ['present', 'absent', 'half_day', 'leave', 'holiday']
const STATUS_COLORS = {
  present: '#3BBA9C', absent: '#ef4444',
  half_day: '#fb923c', leave: '#a78bfa', holiday: '#60a5fa'
}

export default function ManagerAttendance() {
  const { profile } = useAuthStore()
  const [team, setTeam] = useState([])
  const [attendance, setAttendance] = useState({})
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'))
  const [view, setView] = useState('daily') // 'daily' | 'monthly'
  const [saving, setSaving] = useState(false)
  const [monthlyRecords, setMonthlyRecords] = useState([])

  useEffect(() => { if (profile?.id) fetchTeam() }, [profile])
  useEffect(() => { if (team.length && view === 'daily') fetchDailyAttendance() }, [selectedDate, team])
  useEffect(() => { if (team.length && view === 'monthly') fetchMonthlyAttendance() }, [selectedMonth, team, view])

  async function fetchTeam() {
    const { data } = await supabase.from('profiles').select('id, full_name').eq('manager_id', profile.id).eq('is_active', true)
    if (data) setTeam(data)
  }

  async function fetchDailyAttendance() {
    const ids = team.map(m => m.id)
    if (!ids.length) return
    const { data } = await supabase.from('attendance').select('*').eq('date', selectedDate).in('employee_id', ids)
    const map = {}
    data?.forEach(a => { map[a.employee_id] = a })
    // Pre-fill missing
    team.forEach(m => {
      if (!map[m.id]) map[m.id] = { employee_id: m.id, date: selectedDate, status: null, check_in: '', check_out: '', overtime_hours: 0, notes: '' }
    })
    setAttendance(map)
  }

  async function fetchMonthlyAttendance() {
    const start = format(startOfMonth(new Date(selectedMonth + '-01')), 'yyyy-MM-dd')
    const end = format(endOfMonth(new Date(selectedMonth + '-01')), 'yyyy-MM-dd')
    const ids = team.map(m => m.id)
    const { data } = await supabase.from('attendance').select('*').in('employee_id', ids).gte('date', start).lte('date', end)
    setMonthlyRecords(data || [])
  }

  const updateField = (empId, field, value) => {
    setAttendance(prev => ({ ...prev, [empId]: { ...prev[empId], [field]: value } }))
  }

  const saveAttendance = async () => {
    setSaving(true)
    try {
      const records = Object.values(attendance).filter(a => a.status)
      for (const rec of records) {
        const payload = {
          employee_id: rec.employee_id, date: selectedDate, status: rec.status,
          check_in: rec.check_in || null, check_out: rec.check_out || null,
          overtime_hours: parseFloat(rec.overtime_hours) || 0, notes: rec.notes || null,
          marked_by: profile.id,
        }
        await supabase.from('attendance').upsert(payload, { onConflict: 'employee_id,date' })
      }
      toast.success('Attendance saved!')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const exportMonthlyPDF = () => {
    const doc = new jsPDF()
    const monthStart = startOfMonth(new Date(selectedMonth + '-01'))

    doc.setFillColor(46, 48, 71)
    doc.rect(0, 0, 210, 35, 'F')
    doc.setTextColor(59, 186, 156)
    doc.setFontSize(18)
    doc.setFont('helvetica', 'bold')
    doc.text('NEXUS AGENCY', 14, 15)
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(11)
    doc.text(`Attendance Report — ${format(monthStart, 'MMMM yyyy')}`, 14, 27)

    team.forEach((member, i) => {
      const memberRec = monthlyRecords.filter(r => r.employee_id === member.id)
      const present = memberRec.filter(r => r.status === 'present').length
      const half = memberRec.filter(r => r.status === 'half_day').length
      const absent = memberRec.filter(r => r.status === 'absent').length
      const ot = memberRec.reduce((s, r) => s + (r.overtime_hours || 0), 0)

      const startY = i === 0 ? 45 : doc.lastAutoTable.finalY + 10
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(11)
      doc.setTextColor(46, 48, 71)
      doc.text(member.full_name, 14, startY)

      autoTable(doc, {
        startY: startY + 4,
        head: [['Date', 'Status', 'Check In', 'Check Out', 'Overtime']],
        body: memberRec.map(r => [
          format(new Date(r.date), 'MMM dd, yyyy'),
          r.status.replace('_', ' '),
          r.check_in || '—',
          r.check_out || '—',
          `${r.overtime_hours || 0} hrs`,
        ]),
        foot: [[`Summary`, `P:${present} H:${half} A:${absent}`, '', '', `OT: ${ot.toFixed(1)} hrs`]],
        headStyles: { fillColor: [46, 48, 71], textColor: 255, fontSize: 9 },
        footStyles: { fillColor: [59, 186, 156], textColor: [0, 0, 0], fontStyle: 'bold', fontSize: 9 },
        styles: { fontSize: 9 },
      })
    })

    doc.save(`Attendance_${profile.department}_${selectedMonth}.pdf`)
    toast.success('PDF exported!')
  }

  const getMemberSummary = (memberId) => {
    const recs = monthlyRecords.filter(r => r.employee_id === memberId)
    return {
      present: recs.filter(r => r.status === 'present').length,
      absent: recs.filter(r => r.status === 'absent').length,
      half: recs.filter(r => r.status === 'half_day').length,
      ot: recs.reduce((s, r) => s + (r.overtime_hours || 0), 0).toFixed(1),
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 className="page-title">Attendance</h1>
          <p className="page-subtitle">Mark and review team attendance</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className={`btn ${view === 'daily' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setView('daily')}>Daily</button>
          <button className={`btn ${view === 'monthly' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setView('monthly')}>Monthly</button>
        </div>
      </div>

      {view === 'daily' ? (
        <>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <input type="date" className="input-field" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} style={{ width: 'auto' }} />
            <button className="btn btn-primary" onClick={saveAttendance} disabled={saving}>
              <FontAwesomeIcon icon={faSave} />
              {saving ? 'Saving...' : 'Save Attendance'}
            </button>
          </div>

          <div className="card">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {team.map(member => {
                const rec = attendance[member.id] || {}
                return (
                  <motion.div key={member.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '160px 1fr 100px 100px 80px',
                      gap: '0.75rem', alignItems: 'center',
                      padding: '0.75rem',
                      background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)',
                      border: `1px solid ${rec.status ? STATUS_COLORS[rec.status] + '40' : 'var(--border)'}`,
                    }}>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{member.full_name}</div>

                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      {STATUSES.map(s => (
                        <button key={s} onClick={() => updateField(member.id, 'status', s)}
                          style={{
                            padding: '0.25rem 0.6rem', borderRadius: 100, border: 'none',
                            background: rec.status === s ? STATUS_COLORS[s] : `${STATUS_COLORS[s]}20`,
                            color: rec.status === s ? (s === 'present' ? '#000' : '#fff') : STATUS_COLORS[s],
                            fontSize: '0.7rem', fontWeight: 600, cursor: 'pointer',
                            textTransform: 'capitalize',
                          }}>
                          {s.replace('_', ' ')}
                        </button>
                      ))}
                    </div>

                    <input className="input-field" type="time" placeholder="In" value={rec.check_in || ''} onChange={e => updateField(member.id, 'check_in', e.target.value)} style={{ padding: '0.35rem 0.5rem', fontSize: '0.8rem' }} />
                    <input className="input-field" type="time" placeholder="Out" value={rec.check_out || ''} onChange={e => updateField(member.id, 'check_out', e.target.value)} style={{ padding: '0.35rem 0.5rem', fontSize: '0.8rem' }} />
                    <input className="input-field" type="number" placeholder="OT hrs" min="0" max="12" step="0.5" value={rec.overtime_hours || ''} onChange={e => updateField(member.id, 'overtime_hours', e.target.value)} style={{ padding: '0.35rem 0.5rem', fontSize: '0.8rem' }} />
                  </motion.div>
                )
              })}
              {team.length === 0 && <p style={{ color: 'var(--gray-400)', textAlign: 'center', padding: '2rem' }}>No team members assigned</p>}
            </div>
          </div>
        </>
      ) : (
        <>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <input type="month" className="input-field" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} style={{ width: 'auto' }} />
            <button className="btn btn-ghost" onClick={exportMonthlyPDF}>
              <FontAwesomeIcon icon={faFilePdf} style={{ color: '#ef4444' }} /> Export PDF
            </button>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Present</th>
                  <th>Half Day</th>
                  <th>Absent</th>
                  <th>Leave</th>
                  <th>Overtime (hrs)</th>
                </tr>
              </thead>
              <tbody>
                {team.map(m => {
                  const s = getMemberSummary(m.id)
                  return (
                    <tr key={m.id}>
                      <td style={{ fontWeight: 600 }}>{m.full_name}</td>
                      <td style={{ color: '#3BBA9C', fontWeight: 600 }}>{s.present}</td>
                      <td style={{ color: '#fb923c' }}>{s.half}</td>
                      <td style={{ color: '#ef4444' }}>{s.absent}</td>
                      <td style={{ color: '#a78bfa' }}>{monthlyRecords.filter(r => r.employee_id === m.id && r.status === 'leave').length}</td>
                      <td style={{ color: '#fb923c', fontWeight: s.ot > 0 ? 600 : 400 }}>{s.ot}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
