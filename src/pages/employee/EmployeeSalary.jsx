import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faMoneyBill, faFilePdf, faCalendar } from '@fortawesome/free-solid-svg-icons'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import { format, startOfMonth, endOfMonth } from 'date-fns'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import toast from 'react-hot-toast'

export default function EmployeeSalary() {
  const { profile } = useAuthStore()
  const [salaryPkg, setSalaryPkg] = useState(null)
  const [attendance, setAttendance] = useState([])
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'))
  const [loading, setLoading] = useState(true)

  useEffect(() => { if (profile?.id) fetchData() }, [profile, selectedMonth])

  async function fetchData() {
    const start = format(startOfMonth(new Date(selectedMonth + '-01')), 'yyyy-MM-dd')
    const end = format(endOfMonth(new Date(selectedMonth + '-01')), 'yyyy-MM-dd')

    const [salRes, attRes] = await Promise.all([
      supabase.from('salary_packages').select('*').eq('employee_id', profile.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('attendance').select('*').eq('employee_id', profile.id).gte('date', start).lte('date', end),
    ])
    if (salRes.data) setSalaryPkg(salRes.data)
    if (attRes.data) setAttendance(attRes.data)
    setLoading(false)
  }

  const present = attendance.filter(a => a.status === 'present').length
  const halfDay = attendance.filter(a => a.status === 'half_day').length
  const absent = attendance.filter(a => a.status === 'absent').length
  const overtime = attendance.reduce((s, a) => s + (a.overtime_hours || 0), 0)

  const perDay = salaryPkg ? salaryPkg.monthly_salary / 26 : 0
  const earned = salaryPkg
    ? (present * perDay) + (halfDay * perDay * 0.5) + (overtime * (salaryPkg.overtime_rate || 0))
    : 0

  const downloadPayslip = () => {
    if (!salaryPkg) return toast.error('No salary package set')
    const monthStart = startOfMonth(new Date(selectedMonth + '-01'))
    const doc = new jsPDF()

    doc.setFillColor(46, 48, 71)
    doc.rect(0, 0, 210, 42, 'F')
    doc.setTextColor(59, 186, 156)
    doc.setFontSize(22)
    doc.setFont('helvetica', 'bold')
    doc.text('NEXUS AGENCY', 14, 18)
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(12)
    doc.text('SALARY VOUCHER', 14, 28)
    doc.text(`Month: ${format(monthStart, 'MMMM yyyy')}`, 14, 37)

    doc.setTextColor(46, 48, 71)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.text('Employee Details', 14, 54)
    autoTable(doc, {
      startY: 58,
      body: [
        ['Name:', profile.full_name, 'Department:', profile.department?.replace('_', ' ') || '—'],
        ['Email:', profile.email, 'Generated:', format(new Date(), 'MMM dd, yyyy')],
      ],
      theme: 'plain',
      styles: { fontSize: 10, cellPadding: 3 },
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 28 }, 2: { fontStyle: 'bold', cellWidth: 28 } },
    })

    const y1 = doc.lastAutoTable.finalY + 8
    doc.setFont('helvetica', 'bold')
    doc.text('Attendance Summary', 14, y1)
    autoTable(doc, {
      startY: y1 + 4,
      head: [['Present', 'Half Days', 'Absent', 'Overtime (hrs)']],
      body: [[present, halfDay, absent, overtime.toFixed(1)]],
      headStyles: { fillColor: [46, 48, 71], textColor: 255 },
      styles: { halign: 'center', fontSize: 10 },
      theme: 'grid',
    })

    const y2 = doc.lastAutoTable.finalY + 8
    doc.text('Salary Breakdown', 14, y2)
    autoTable(doc, {
      startY: y2 + 4,
      head: [['Description', 'Rate', 'Amount (PKR)']],
      body: [
        ['Monthly Package', '—', salaryPkg.monthly_salary.toLocaleString()],
        ['Per Day Rate', '÷ 26', perDay.toFixed(2)],
        ['Working Days', `× ${present} days`, (present * perDay).toFixed(2)],
        ['Half Days', `× ${halfDay} × 0.5`, (halfDay * perDay * 0.5).toFixed(2)],
        ['Overtime', `${overtime} hrs × PKR ${salaryPkg.overtime_rate}`, (overtime * (salaryPkg.overtime_rate || 0)).toFixed(2)],
        ['TOTAL EARNED', '', earned.toFixed(2)],
      ],
      headStyles: { fillColor: [46, 48, 71], textColor: 255 },
      theme: 'striped',
      styles: { fontSize: 10 },
      didParseCell: (data) => {
        if (data.row.index === 5) {
          data.cell.styles.fontStyle = 'bold'
          data.cell.styles.fillColor = [59, 186, 156]
          data.cell.styles.textColor = [0, 0, 0]
          data.cell.styles.fontSize = 11
        }
      }
    })

    const fy = doc.lastAutoTable.finalY + 20
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text('This is a system-generated payslip. For queries, contact your manager.', 14, fy)
    doc.save(`MyPayslip_${selectedMonth}.pdf`)
    toast.success('Payslip downloaded!')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: 800 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 className="page-title">My Salary</h1>
          <p className="page-subtitle">Earnings breakdown and payslip</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <input type="month" className="input-field" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} style={{ width: 'auto' }} />
          <button className="btn btn-ghost" onClick={downloadPayslip} style={{ color: '#ef4444' }}>
            <FontAwesomeIcon icon={faFilePdf} /> Download Payslip
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray-400)' }}>Loading...</div>
      ) : !salaryPkg ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray-400)' }}>
          No salary package has been set for you yet. Contact your manager.
        </div>
      ) : (
        <>
          {/* Package Info */}
          <motion.div className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            style={{ borderLeft: '3px solid var(--teal)' }}>
            <div style={{ marginBottom: '1rem', fontSize: '0.8rem', color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Salary Package</div>
            <div style={{ display: 'grid', gridTemplateColumns: "repeat(3,1fr)", gap: '1.25rem' }}>
              {[
                { label: 'Monthly', val: `PKR ${salaryPkg.monthly_salary?.toLocaleString()}`, color: 'var(--teal)' },
                { label: 'Per Day', val: `PKR ${perDay.toFixed(0)}`, color: '#60a5fa' },
                { label: 'Half Day', val: `PKR ${(perDay / 2).toFixed(0)}`, color: '#fb923c' },
              ].map(item => (
                <div key={item.label} style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', padding: '0.875rem 1rem' }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: item.color, fontFamily: 'var(--font-display)' }}>{item.val}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--gray-400)', marginTop: '0.2rem' }}>{item.label}</div>
                </div>
              ))}
            </div>
            {salaryPkg.overtime_rate > 0 && (
              <div style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: '#fb923c' }}>
                Overtime rate: PKR {salaryPkg.overtime_rate} per hour
              </div>
            )}
          </motion.div>

          {/* This month's earnings */}
          <motion.div className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                {format(startOfMonth(new Date(selectedMonth + '-01')), 'MMMM yyyy')} Earnings
              </div>
            </div>

            {/* Attendance breakdown */}
            <div style={{ display: 'grid', gridTemplateColumns: "repeat(4,1fr)", gap: '0.75rem', marginBottom: '1.5rem' }}>
              {[
                { label: 'Present', val: present, color: '#3BBA9C', earn: `PKR ${(present * perDay).toFixed(0)}` },
                { label: 'Half Days', val: halfDay, color: '#fb923c', earn: `PKR ${(halfDay * perDay * 0.5).toFixed(0)}` },
                { label: 'Absent', val: absent, color: '#ef4444', earn: 'PKR 0' },
                { label: `Overtime`, val: `${overtime.toFixed(1)} hrs`, color: '#60a5fa', earn: `PKR ${(overtime * (salaryPkg.overtime_rate || 0)).toFixed(0)}` },
              ].map(s => (
                <div key={s.label} style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', padding: '0.75rem' }}>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: s.color }}>{s.val}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--gray-400)', marginTop: '0.15rem' }}>{s.label}</div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--gray-300)', marginTop: '0.4rem' }}>{s.earn}</div>
                </div>
              ))}
            </div>

            {/* Total earned */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(59,186,156,0.12) 0%, rgba(59,186,156,0.04) 100%)',
              border: '1px solid rgba(59,186,156,0.3)',
              borderRadius: 'var(--radius-md)', padding: '1.25rem',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <div>
                <div style={{ fontSize: '0.78rem', color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Total Earned</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--gray-300)', marginTop: '0.2rem' }}>
                  Based on {attendance.length} marked days
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--teal)', fontFamily: 'var(--font-display)' }}>
                  PKR {earned.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--gray-400)' }}>out of PKR {salaryPkg.monthly_salary?.toLocaleString()} package</div>
              </div>
            </div>
          </motion.div>

          {/* Time slots set by manager */}
          <motion.div className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '1rem' }}>Salary Notes</h3>
            {salaryPkg.notes ? (
              <p style={{ fontSize: '0.875rem', color: 'var(--gray-300)', lineHeight: 1.6 }}>{salaryPkg.notes}</p>
            ) : (
              <p style={{ fontSize: '0.875rem', color: 'var(--gray-400)' }}>No additional notes from manager.</p>
            )}
            <div style={{ marginTop: '1rem', fontSize: '0.78rem', color: 'var(--gray-400)' }}>
              Package effective from: {salaryPkg.effective_from ? format(new Date(salaryPkg.effective_from), 'MMMM dd, yyyy') : '—'}
            </div>
          </motion.div>
        </>
      )}
    </div>
  )
}
