import { motion } from 'framer-motion'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'

export default function StatCard({ icon, label, value, color = 'var(--teal)', change, delay = 0 }) {
  return (
    <motion.div
      className="card stat-card"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{
          width: 36, height: 36,
          background: `${color}18`,
          borderRadius: 'var(--radius-sm)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <FontAwesomeIcon icon={icon} style={{ color, fontSize: '0.9rem' }} />
        </div>
        {change !== undefined && (
          <span style={{
            fontSize: '0.68rem', fontWeight: 600,
            color: change >= 0 ? '#22c55e' : '#ef4444',
            background: change >= 0 ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
            padding: '0.15rem 0.45rem', borderRadius: 100,
          }}>
            {change >= 0 ? '+' : ''}{change}%
          </span>
        )}
      </div>
      <div style={{ fontSize: '1.5rem', fontWeight: 800, color, fontFamily: 'var(--font-display)', lineHeight: 1 }}>
        {value}
      </div>
      <div style={{ fontSize: '0.75rem', color: 'var(--gray-400)', fontWeight: 500 }}>{label}</div>
    </motion.div>
  )
}
