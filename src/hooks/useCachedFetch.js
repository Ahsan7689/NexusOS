import { useState, useEffect, useRef } from 'react'
import { cacheGet, cacheSet } from '../lib/supabase'

/**
 * useCachedFetch(key, fetchFn, deps)
 * - Serves cached data instantly (no skeleton flash on revisit)
 * - Re-fetches fresh data silently in background
 */
export function useCachedFetch(key, fetchFn, deps = []) {
  const cached = cacheGet(key)
  const [data, setData]       = useState(cached ?? null)
  const [loading, setLoading] = useState(!cached)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  useEffect(() => {
    if (deps.some(d => d === null || d === undefined)) return
    let cancelled = false

    async function run() {
      const hit = cacheGet(key)
      if (hit) {
        if (mountedRef.current) { setData(hit); setLoading(false) }
      }
      try {
        const fresh = await fetchFn()
        if (!cancelled && mountedRef.current) {
          cacheSet(key, fresh)
          setData(fresh)
          setLoading(false)
        }
      } catch (e) {
        console.error('fetch error:', e)
        if (!cancelled && mountedRef.current) setLoading(false)
      }
    }
    run()
    return () => { cancelled = true }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ...deps])

  return { data, loading, setData }
}
