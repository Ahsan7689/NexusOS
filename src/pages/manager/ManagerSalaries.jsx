import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faMoneyBill, faEdit, faFilePdf, faPlus, faSave } from '@fortawesome/free-solid-svg-icons'
import Modal from '../../components/shared/Modal'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'
import toast from 'react-hot-toast'
import { format, startOfMonth, endOfMonth } from 'date-fns'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

export default function ManagerSalaries() {
  const { profile } = useAuthStore()
  const [packages, setPackages] = useState([])
  const [team, setTeam] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [selected, setSelected] = useState(null)
  const [form, setForm] = useState({ employee_id: '', monthly_salary: '', overtime_rate: '0', notes: '' })
  const [saving, setSaving] = useState(false)
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'))

  useEffect(() => { if (profile?.id) fetchData() }, [profile])

  async function fetchData() {
    const teamRes = await supabase.from('profiles').select('id, full_name').eq('manager_id', profile.id).eq('is_active', true)
    const ids = teamRes.data?.map(m => m.id) || []
    if (ids.length) {
      const pkgRes = await supabase.from('salary_packages').select('*, employee:employee_id(full_name, email)').in('employee_id', ids)
      if (pkgRes.data) setPackages(pkgRes.data)
    }
    if (teamRes.data) setTeam(teamRes.data)
    setLoading(false)
  }

  const openEdit = (pkg) => {
    setSelected(pkg)
    setForm({ employee_id: pkg.employee_id, monthly_salary: pkg.monthly_salary, overtime_rate: pkg.overtime_rate || '0', notes: pkg.notes || '' })
    setShowModal(true)
  }

  const openCreate = () => {
    setSelected(null)
    setForm({ employee_id: '', monthly_salary: '', overtime_rate: '0', notes: '' })
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.employee_id || !form.monthly_salary) return toast.error('Fill all required fields')
    setSaving(true)
    try {
      const payload = {
        employee_id: form.employee_id,
        monthly_salary: parseFloat(form.monthly_salary),
        overtime_rate: parseFloat(form.overtime_rate) || 0,
        notes: form.notes || null,
        effective_from: new Date().toISOString().split('T')[0],
        set_by: profile.id,
      }
      if (selected) {
        const { error } = await supabase.from('salary_packages').update(payload).eq('id', selected.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('salary_packages').insert(payload)
        if (error) throw error
      }
      // Notify employee
      if (form.employee_id) {
        await supabase.from('notifications').insert({
          recipient_id: form.employee_id, sender_id: profile.id,
          type: 'salary_updated', title: 'Salary Package Updated',
          message: `Your salary package has been set to PKR ${parseFloat(form.monthly_salary).toLocaleString()}/month`,
        })
      }
      toast.success(selected ? 'Salary updated!' : 'Package created!')
      setShowModal(false)
      fetchData()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const generatePayslip = async (pkg) => {
    const monthStart = startOfMonth(new Date(selectedMonth + '-01'))
    const monthEnd = endOfMonth(monthStart)

    const { data: attendance } = await supabase
      .from('attendance')
      .select('*')
      .eq('employee_id', pkg.employee_id)
      .gte('date', format(monthStart, 'yyyy-MM-dd'))
      .lte('date', format(monthEnd, 'yyyy-MM-dd'))

    const present = attendance?.filter(a => a.status === 'present').length || 0
    const halfDay = attendance?.filter(a => a.status === 'half_day').length || 0
    const absent = attendance?.filter(a => a.status === 'absent').length || 0
    const overtime = attendance?.reduce((sum, a) => sum + (a.overtime_hours || 0), 0) || 0

    const perDay = pkg.monthly_salary / 26
    const earnedSalary = (present * perDay) + (halfDay * perDay * 0.5) + (overtime * (pkg.overtime_rate || 0))

    const doc = new jsPDF()
    doc.setFillColor(46, 48, 71)
    doc.rect(0, 0, 210, 40, 'F')
    doc.setTextColor(59, 186, 156)
    doc.setFontSize(20)
    doc.setFont('helvetica', 'bold')
    doc.text('NEXUS AGENCY', 14, 17)
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(11)
    doc.text('SALARY VOUCHER', 14, 27)
    doc.text(`Month: ${format(monthStart, 'MMMM yyyy')}`, 14, 35)

    doc.setTextColor(46, 48, 71)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text('Employee Details', 14, 52)

    autoTable(doc, {
      startY: 56,
      body: [
        ['Name:', pkg.employee?.full_name || '—', 'Department:', profile?.department?.replace('_', ' ') || '—'],
        ['Email:', pkg.employee?.email || '—', 'Generated:', format(new Date(), 'MMM dd, yyyy')],
      ],
      theme: 'plain',
      styles: { fontSize: 10, cellPadding: 3 },
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 30 }, 2: { fontStyle: 'bold', cellWidth: 30 } },
    })

    const y1 = doc.lastAutoTable.finalY + 8
    doc.setFont('helvetica', 'bold')
    doc.text('Attendance Summary', 14, y1)
    autoTable(doc, {
      startY: y1 + 4,
      head: [['Present', 'Half Days', 'Absent', 'Overtime (hrs)']],
      body: [[present, halfDay, absent, overtime.toFixed(1)]],
      theme: 'grid',
      headStyles: { fillColor: [46, 48, 71], textColor: 255 },
      styles: { halign: 'center', fontSize: 10 },
    })

    const y2 = doc.lastAutoTable.finalY + 8
    doc.text('Salary Breakdown', 14, y2)
    autoTable(doc, {
      startY: y2 + 4,
      head: [['Description', 'Amount (PKR)']],
      body: [
        ['Monthly Package', pkg.monthly_salary?.toLocaleString()],
        ['Per Day Rate', perDay.toFixed(2)],
        ['Working Days Pay', (present * perDay).toFixed(2)],
        ['Half Day Pay', (halfDay * perDay * 0.5).toFixed(2)],
        ['Overtime Pay', (overtime * (pkg.overtime_rate || 0)).toFixed(2)],
        ['TOTAL EARNED', earnedSalary.toFixed(2)],
      ],
      headStyles: { fillColor: [46, 48, 71], textColor: 255 },
      theme: 'striped',
      didParseCell: (data) => {
        if (data.row.index === 5) {
          data.cell.styles.fontStyle = 'bold'
          data.cell.styles.fillColor = [59, 186, 156]
          data.cell.styles.textColor = [0, 0, 0]
        }
      }
    })

    const fy = doc.lastAutoTable.finalY + 16
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text('Generated by Nexus Agency Management System. Computer generated — no signature required.', 14, fy)
    doc.save(`Payslip_${pkg.employee?.full_name?.replace(' ', '_')}_${selectedMonth}.pdf`)
    toast.success('Payslip downloaded!')
  }

  const unassigned = team.filter(m => !packages.find(p => p.employee_id === m.id))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 className="page-title">Team Salaries</h1>
          <p className="page-subtitle">Manage salary packages for your team</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <input type="month" className="input-field" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} style={{ width: 'auto' }} />
          <button className="btn btn-primary" onClick={openCreate} disabled={unassigned.length === 0}>
            <FontAwesomeIcon icon={faPlus} /> Set Package
          </button>
        </div>
      </div>

      {unassigned.length > 0 && (
        <div style={{
          padding: '0.875rem 1.25rem',
          background: 'rgba(251,146,60,0.08)',
          border: '1px solid rgba(251,146,60,0.25)',
          borderRadius: 'var(--radius-md)',
          fontSize: '0.875rem', color: '#fb923c',
        }}>
          ⚠️ {unassigned.length} team member{unassigned.length > 1 ? 's' : ''} without salary package:{' '}
          {unassigned.map(m => m.full_name).join(', ')}
        </div>
      )}

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Monthly</th>
              <th>Per Day</th>
              <th>Half Day</th>
              <th>OT Rate/hr</th>
              <th>Effective</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray-400)' }}>Loading...</td></tr>
            ) : packages.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray-400)' }}>No salary packages set</td></tr>
            ) : packages.map(pkg => (
              <motion.tr key={pkg.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <td>
                  <div style={{ fontWeight: 600 }}>{pkg.employee?.full_name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--gray-400)' }}>{pkg.employee?.email}</div>
                </td>
                <td style={{ fontWeight: 700, color: 'var(--teal)' }}>PKR {pkg.monthly_salary?.toLocaleString()}</td>
                <td style={{ color: 'var(--gray-300)' }}>PKR {(pkg.monthly_salary / 26).toFixed(0)}</td>
                <td style={{ color: 'var(--gray-300)' }}>PKR {(pkg.monthly_salary / 26 / 2).toFixed(0)}</td>
                <td style={{ color: 'var(--gray-300)' }}>PKR {pkg.overtime_rate || 0}</td>
                <td style={{ color: 'var(--gray-400)', fontSize: '0.8rem' }}>
                  {pkg.effective_from ? format(new Date(pkg.effective_from), 'MMM dd, yyyy') : '—'}
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn btn-ghost" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }} onClick={() => openEdit(pkg)}>
                      <FontAwesomeIcon icon={faEdit} />
                    </button>
                    <button className="btn btn-ghost" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', color: '#ef4444' }} onClick={() => generatePayslip(pkg)} title="Payslip PDF">
                      <FontAwesomeIcon icon={faFilePdf} />
                    </button>
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={selected ? 'Update Package' : 'Set Salary Package'}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {!selected && (
            <div>
              <label className="input-label">Employee *</label>
              <select className="input-field" value={form.employee_id} onChange={e => setForm({ ...form, employee_id: e.target.value })}>
                <option value="">Select Employee</option>
                {unassigned.map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}
              </select>
            </div>
          )}
          {selected && (
            <div style={{ padding: '0.75rem', background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', fontSize: '0.875rem', color: 'var(--gray-300)' }}>
              Employee: <strong style={{ color: 'var(--white)' }}>{selected.employee?.full_name}</strong>
            </div>
          )}
          <div>
            <label className="input-label">Monthly Salary (PKR) *</label>
            <input className="input-field" type="number" placeholder="e.g. 50000" value={form.monthly_salary} onChange={e => setForm({ ...form, monthly_salary: e.target.value })} />
          </div>
          <div>
            <label className="input-label">Overtime Rate per Hour (PKR)</label>
            <input className="input-field" type="number" placeholder="e.g. 200" value={form.overtime_rate} onChange={e => setForm({ ...form, overtime_rate: e.target.value })} />
          </div>
          {form.monthly_salary && (
            <div style={{ background: 'rgba(59,186,156,0.08)', borderRadius: 'var(--radius-sm)', padding: '0.875rem', border: '1px solid rgba(59,186,156,0.2)' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--gray-400)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Calculated (26 working days)</div>
              <div style={{ display: 'flex', gap: '1.5rem' }}>
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--teal)' }}>PKR {(form.monthly_salary / 26).toFixed(0)}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--gray-400)' }}>Per Day</div>
                </div>
                <div>
                  <div style={{ fontWeight: 700, color: '#fb923c' }}>PKR {(form.monthly_salary / 26 / 2).toFixed(0)}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--gray-400)' }}>Half Day</div>
                </div>
              </div>
            </div>
          )}
          <div>
            <label className="input-label">Notes</label>
            <textarea className="input-field" placeholder="Optional notes..." value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} style={{ resize: 'vertical' }} />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              <FontAwesomeIcon icon={faSave} />
              {saving ? 'Saving...' : 'Save Package'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
