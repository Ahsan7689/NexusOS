// Skeleton primitives — shimmer animation comes from globals.css .skeleton class

function Sk({ h = 16, w = '100%', r = 6, style = {} }) {
  return <div className="skeleton" style={{ height: h, width: w, borderRadius: r, flexShrink: 0, ...style }} />
}

// ── Stat card row (4 cards) ──────────────────────────────────────
function SkStatCards({ count = 4 }) {
  return (
    <div className="grid-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem', padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Sk h={38} w={38} r={9} />
          </div>
          <Sk h={32} w="52%" r={7} />
          <Sk h={12} w="38%" r={4} />
        </div>
      ))}
    </div>
  )
}

// ── Chart card ──────────────────────────────────────────────────
function SkChart({ height = 220 }) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
      <Sk h={18} w="45%" r={6} />
      <Sk h={height} w="100%" r={10} />
    </div>
  )
}

// ── List rows card ───────────────────────────────────────────────
function SkList({ rows = 5 }) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
        <Sk h={18} w="40%" r={6} />
        <Sk h={18} w={60} r={6} />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.55rem 0.75rem', background: 'var(--surface-2)', borderRadius: 8 }}>
          <Sk h={28} w={28} r="50%" style={{ flexShrink: 0 }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <Sk h={13} w={`${55 + (i * 11) % 30}%`} r={4} />
            <Sk h={10} w={`${30 + (i * 7) % 20}%`} r={3} />
          </div>
          <Sk h={22} w={60} r={20} style={{ flexShrink: 0 }} />
        </div>
      ))}
    </div>
  )
}

// ── Table skeleton ───────────────────────────────────────────────
function SkTable({ rows = 6, cols = 5 }) {
  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>{Array.from({ length: cols }).map((_, i) => (
            <th key={i}><Sk h={11} w={`${50 + (i * 13) % 35}%`} r={3} /></th>
          ))}</tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, r) => (
            <tr key={r}>
              {Array.from({ length: cols }).map((_, c) => (
                <td key={c}><Sk h={13} w={`${45 + ((r + c) * 9) % 40}%`} r={4} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Page header skeleton ─────────────────────────────────────────
function SkHeader() {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '0.25rem' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
        <Sk h={26} w={200} r={8} />
        <Sk h={13} w={140} r={5} />
      </div>
      <Sk h={36} w={120} r={8} />
    </div>
  )
}

// ── DASHBOARD skeleton (stat cards + two charts + list) ──────────
export function DashboardSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', animation: 'none' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
        <Sk h={26} w={220} r={8} />
        <Sk h={13} w={155} r={5} />
      </div>
      <SkStatCards count={4} />
      <div className="dash-two-col">
        <SkChart height={210} />
        <SkChart height={210} />
      </div>
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <Sk h={18} w="30%" r={6} style={{ marginBottom: '0.5rem' }} />
        <SkTable rows={5} cols={5} />
      </div>
    </div>
  )
}

// ── TABLE PAGE skeleton (header + filters + table) ───────────────
export function TablePageSkeleton({ filterCount = 3 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <SkHeader />
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        {Array.from({ length: filterCount }).map((_, i) => (
          <Sk key={i} h={32} w={70 + i * 12} r={20} />
        ))}
      </div>
      <SkTable rows={7} cols={5} />
    </div>
  )
}

// ── CARD LIST skeleton ────────────────────────────────────────────
export function CardListSkeleton({ count = 6 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <SkHeader />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <Sk h={44} w={44} r="50%" style={{ flexShrink: 0 }} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <Sk h={14} w="65%" r={5} />
                <Sk h={11} w="45%" r={4} />
              </div>
            </div>
            <Sk h={1} w="100%" r={0} style={{ background: 'var(--border)' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <Sk h={12} w="80%" r={4} />
              <Sk h={12} w="60%" r={4} />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
              <Sk h={30} w="50%" r={7} />
              <Sk h={30} w="50%" r={7} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// Named exports for external use
export { SkStatCards, SkChart, SkList, SkTable, SkHeader, Sk as SkeletonBlock }
