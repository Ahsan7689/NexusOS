import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing Supabase env vars! Create a .env file with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY')
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      storageKey: 'nexus-auth',
    },
    global: {
      headers: { 'x-client-info': 'nexus-agency' },
    },
    db: { schema: 'public' },
    realtime: { params: { eventsPerSecond: 5 } },
  }
)

// ── Simple in-memory cache ──────────────────────────────────────
// Stores { data, ts } per cache key. TTL = 30 seconds.
const CACHE = new Map()
const TTL = 30_000 // 30s

export function cacheGet(key) {
  const entry = CACHE.get(key)
  if (!entry) return null
  if (Date.now() - entry.ts > TTL) { CACHE.delete(key); return null }
  return entry.data
}

export function cacheSet(key, data) {
  CACHE.set(key, { data, ts: Date.now() })
}

export function cacheClear(prefix) {
  for (const key of CACHE.keys()) {
    if (!prefix || key.startsWith(prefix)) CACHE.delete(key)
  }
}

export default supabase
