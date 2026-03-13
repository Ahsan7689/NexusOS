import { motion } from 'framer-motion'

export default function LoadingScreen() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--navy-dark)',
      gap: '1.25rem',
    }}>
      <motion.div
        style={{
          width: 52,
          height: 52,
          borderRadius: '50%',
          border: '3px solid rgba(59,186,156,0.15)',
          borderTop: '3px solid var(--teal)',
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
      />
      <motion.p
        style={{
          color: 'var(--gray-400)',
          fontFamily: 'var(--font-body)',
          fontSize: '0.875rem',
          letterSpacing: '0.04em',
        }}
        animate={{ opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        Loading Nexus...
      </motion.p>
    </div>
  )
}
