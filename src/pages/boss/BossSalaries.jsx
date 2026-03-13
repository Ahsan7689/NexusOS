import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faMoneyBill, faEdit, faFilePdf, faSearch,
  faPlus, faSave
} from '@fortawesome/free-solid-svg-icons'
import Modal from '../../components/shared/Modal'
import { TablePageSkeleton } from '../../components/shared/SkeletonCard'
import { useCachedFetch } from '../../hooks/useCachedFetch'
import { supabase } from '../../lib/supabase'
import toast from 'react-hot-toast'
import { format, startOfMonth, endOfMonth } from 'date-fns'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

export default function BossSalaries() {
  const [packages, setPackages] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [selected, setSelected] = useState(null)
  const [form, setForm] = useState({ employee_id: '', monthly_salary: '', overtime_rate: '', notes: '' })
  const [saving, setSaving] = useState(false)
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'))

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    const [pkgRes, empRes] = await Promise.all([
      supabase.from('salary_packages').select('*, employee:employee_id(full_name, email, department, role), setter:set_by(full_name)').order('created_at', { ascending: false }),
      supabase.from('profiles').select('id, full_name, email, department, role').eq('is_active', true).neq('role', 'boss'),
    ])
    if (pkgRes.data) setPackages(pkgRes.data)
    if (empRes.data) setEmployees(empRes.data)
    setLoading(false)
  }

  const openEdit = (pkg) => {
    setSelected(pkg)
    setForm({ employee_id: pkg.employee_id, monthly_salary: pkg.monthly_salary, overtime_rate: pkg.overtime_rate, notes: pkg.notes || '' })
    setShowModal(true)
  }

  const openCreate = () => {
    setSelected(null)
    setForm({ employee_id: '', monthly_salary: '', overtime_rate: '0', notes: '' })
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.employee_id || !form.monthly_salary) return toast.error('Fill required fields')
    setSaving(true)
    try {
      const payload = {
        employee_id: form.employee_id,
        monthly_salary: parseFloat(form.monthly_salary),
        overtime_rate: parseFloat(form.overtime_rate) || 0,
        notes: form.notes,
        effective_from: new Date().toISOString().split('T')[0],
      }
      if (selected) {
        const { error } = await supabase.from('salary_packages').update(payload).eq('id', selected.id)
        if (error) throw error
        toast.success('Salary updated!')
      } else {
        const { error } = await supabase.from('salary_packages').insert(payload)
        if (error) throw error
        toast.success('Salary package created!')
      }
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

    // Fetch attendance for this month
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
    const earnedSalary = (present * perDay) + (halfDay * perDay * 0.5) + (overtime * pkg.overtime_rate)

    const doc = new jsPDF()

    // Header
    doc.setFillColor(46, 48, 71)
    doc.rect(0, 0, 210, 40, 'F')
    doc.setTextColor(59, 186, 156)
    doc.setFontSize(22)
    doc.setFont('helvetica', 'bold')
    doc.text('NEXUS AGENCY', 14, 18)
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'normal')
    doc.text('SALARY VOUCHER', 14, 28)
    doc.text(`Month: ${format(monthStart, 'MMMM yyyy')}`, 14, 36)

    // Employee Info
    doc.setTextColor(46, 48, 71)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text('Employee Information', 14, 52)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)

    autoTable(doc, {
      startY: 56,
      head: [],
      body: [
        ['Name:', pkg.employee?.full_name, 'Department:', pkg.employee?.department?.replace('_', ' ') || '—'],
        ['Email:', pkg.employee?.email, 'Generated On:', format(new Date(), 'MMM dd, yyyy')],
      ],
      theme: 'plain',
      styles: { fontSize: 10, cellPadding: 3 },
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 35 }, 2: { fontStyle: 'bold', cellWidth: 35 } },
    })

    // Attendance Summary
    const y1 = doc.lastAutoTable.finalY + 8
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.text('Attendance Summary', 14, y1)

    autoTable(doc, {
      startY: y1 + 4,
      head: [['Days Present', 'Half Days', 'Absent', 'Overtime (hrs)']],
      body: [[present, halfDay, absent, overtime.toFixed(1)]],
      theme: 'grid',
      headStyles: { fillColor: [46, 48, 71], textColor: 255 },
      styles: { fontSize: 10, halign: 'center' },
    })

    // Salary Breakdown
    const y2 = doc.lastAutoTable.finalY + 8
    doc.setFont('helvetica', 'bold')
    doc.text('Salary Breakdown', 14, y2)

    autoTable(doc, {
      startY: y2 + 4,
      head: [['Description', 'Amount (PKR)']],
      body: [
        ['Monthly Package', `${pkg.monthly_salary?.toLocaleString()}`],
        ['Per Day Rate', `${perDay.toFixed(2)}`],
        ['Working Days Pay', `${(present * perDay).toFixed(2)}`],
        ['Half Day Pay', `${(halfDay * perDay * 0.5).toFixed(2)}`],
        ['Overtime Pay', `${(overtime * pkg.overtime_rate).toFixed(2)}`],
        ['TOTAL EARNED', `${earnedSalary.toFixed(2)}`],
      ],
      theme: 'striped',
      headStyles: { fillColor: [46, 48, 71], textColor: 255 },
      bodyStyles: { fontSize: 10 },
      rowPageBreak: 'avoid',
      didParseCell: (data) => {
        if (data.row.index === 5) {
          data.cell.styles.fontStyle = 'bold'
          data.cell.styles.fillColor = [59, 186, 156]
          data.cell.styles.textColor = [0, 0, 0]
        }
      }
    })

    // Footer
    const finalY = doc.lastAutoTable.finalY + 20
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(150, 150, 150)
    doc.text('This is a computer-generated salary voucher. No signature required.', 14, finalY)
    doc.text(`Generated by Nexus Agency Management System on ${format(new Date(), 'PPpp')}`, 14, finalY + 6)

    doc.save(`Payslip_${pkg.employee?.full_name?.replace(' ', '_')}_${selectedMonth}.pdf`)
    toast.success('Payslip downloaded!')
  }

  const generateBulkPayroll = async () => {
    const doc = new jsPDF()
    const monthStart = startOfMonth(new Date(selectedMonth + '-01'))

    doc.setFillColor(46, 48, 71)
    doc.rect(0, 0, 210, 40, 'F')
    doc.setTextColor(59, 186, 156)
    doc.setFontSize(22)
    doc.setFont('helvetica', 'bold')
    doc.text('NEXUS AGENCY', 14, 18)
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(12)
    doc.text(`PAYROLL REPORT — ${format(monthStart, 'MMMM yyyy').toUpperCase()}`, 14, 32)

    autoTable(doc, {
      startY: 50,
      head: [['Employee', 'Department', 'Monthly Salary', 'Per Day Rate', 'Overtime Rate']],
      body: packages.map(p => [
        p.employee?.full_name || '—',
        p.employee?.department?.replace('_', ' ') || '—',
        `PKR ${p.monthly_salary?.toLocaleString()}`,
        `PKR ${(p.monthly_salary / 26).toFixed(2)}`,
        `PKR ${p.overtime_rate || 0}`,
      ]),
      headStyles: { fillColor: [46, 48, 71], textColor: 255 },
      alternateRowStyles: { fillColor: [240, 244, 248] },
      styles: { fontSize: 9 },
    })

    const total = packages.reduce((sum, p) => sum + (p.monthly_salary || 0), 0)
    const finalY = doc.lastAutoTable.finalY
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.text(`Total Payroll: PKR ${total.toLocaleString()}`, 14, finalY + 14)
    doc.save(`Payroll_${selectedMonth}.pdf`)
    toast.success('Payroll report downloaded!')
  }

  const filtered = packages.filter(p =>
    p.employee?.full_name?.toLowerCase().includes(search.toLowerCase())
  )


  if (loading) return <TablePageSkeleton filterCount={3} />

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 className="page-title">Salary Management</h1>
          <p className="page-subtitle">Set packages and generate payslips</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <input
            type="month"
            className="input-field"
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
            style={{ width: 'auto' }}
          />
          <button className="btn btn-ghost" onClick={generateBulkPayroll}>
            <FontAwesomeIcon icon={faFilePdf} style={{ color: '#ef4444' }} />
            Payroll Report
          </button>
          <button className="btn btn-primary" onClick={openCreate}>
            <FontAwesomeIcon icon={faPlus} />
            Set Package
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid-3">
        {[
          { label: 'Total Payroll', value: `PKR ${packages.reduce((s, p) => s + (p.monthly_salary || 0), 0).toLocaleString()}`, color: 'var(--teal)' },
          { label: 'Employees with Package', value: packages.length, color: '#60a5fa' },
          { label: 'Avg Salary', value: `PKR ${packages.length ? Math.round(packages.reduce((s, p) => s + (p.monthly_salary || 0), 0) / packages.length).toLocaleString() : 0}`, color: '#fb923c' },
        ].map((stat, i) => (
          <motion.div key={i} className="card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: stat.color, fontFamily: 'var(--font-display)' }}>{stat.value}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--gray-400)', marginTop: '0.25rem' }}>{stat.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Search */}
      <div style={{ position: 'relative', maxWidth: 340 }}>
        <FontAwesomeIcon icon={faSearch} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)', fontSize: '0.8rem' }} />
        <input className="input-field" placeholder="Search employee..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '2.25rem' }} />
      </div>

      {/* Table */}
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Department</th>
              <th>Monthly</th>
              <th>Per Day</th>
              <th>Half Day</th>
              <th>OT Rate/hr</th>
              <th>Effective From</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray-400)' }}>Loading...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: 'var(--gray-400)' }}>No salary packages set</td></tr>
            ) : filtered.map(pkg => (
              <tr key={pkg.id}>
                <td>
                  <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{pkg.employee?.full_name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--gray-400)' }}>{pkg.employee?.email}</div>
                </td>
                <td style={{ fontSize: '0.8rem', color: 'var(--gray-300)', textTransform: 'capitalize' }}>
                  {pkg.employee?.department?.replace('_', ' ') || '—'}
                </td>
                <td style={{ fontWeight: 600, color: 'var(--teal)' }}>PKR {pkg.monthly_salary?.toLocaleString()}</td>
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
                    <button className="btn btn-ghost" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', color: '#ef4444' }} onClick={() => generatePayslip(pkg)} title="Download Payslip">
                      <FontAwesomeIcon icon={faFilePdf} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title={selected ? 'Update Salary Package' : 'Set Salary Package'}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {!selected && (
            <div>
              <label className="input-label">Employee *</label>
              <select className="input-field" value={form.employee_id} onChange={e => setForm({ ...form, employee_id: e.target.value })}>
                <option value="">Select Employee</option>
                {employees.filter(e => !packages.find(p => p.employee_id === e.id)).map(e => (
                  <option key={e.id} value={e.id}>{e.full_name} — {e.department?.replace('_', ' ')}</option>
                ))}
              </select>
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
            <div style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius-md)', padding: '1rem', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--gray-400)', marginBottom: '0.5rem' }}>Calculated rates (26 working days)</div>
              <div style={{ display: 'flex', gap: '1.5rem' }}>
                <div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--teal)' }}>PKR {(form.monthly_salary / 26).toFixed(0)}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--gray-400)' }}>Per Day</div>
                </div>
                <div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: '#fb923c' }}>PKR {(form.monthly_salary / 26 / 2).toFixed(0)}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--gray-400)' }}>Half Day</div>
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="input-label">Notes</label>
            <textarea className="input-field" placeholder="Additional notes..." value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} style={{ resize: 'vertical' }} />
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
