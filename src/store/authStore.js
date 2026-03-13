import { create } from 'zustand'
import { supabase } from '../lib/supabase'

export const useAuthStore = create((set, get) => ({
  user: null,
  profile: null,
  loading: true,

  initialize: async () => {
    // getSession() reads from localStorage — near-instant, no network call
    const { data: { session } } = await supabase.auth.getSession()

    if (session?.user) {
      set({ user: session.user })
      // Fetch profile in background — don't await, unblock UI immediately
      get().fetchProfile(session.user.id)
    } else {
      set({ loading: false })
    }

    supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT') {
        set({ user: null, profile: null, loading: false })
        return
      }
      if (event === 'SIGNED_IN' && session?.user && !get().profile) {
        set({ user: session.user })
        get().fetchProfile(session.user.id)
      }
    })
  },

  fetchProfile: async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()
      if (!error && data) {
        set({ user: { id: userId }, profile: data, loading: false })
      } else {
        set({ loading: false })
      }
    } catch {
      set({ loading: false })
    }
  },

  login: async (email, password) => {
    set({ loading: true })
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) { set({ loading: false }); return { error: error.message } }
      return { data }
    } catch (err) {
      set({ loading: false })
      return { error: err.message }
    }
  },

  logout: async () => {
    await supabase.auth.signOut()
    set({ user: null, profile: null })
  },

  updateProfile: (updates) => set(state => ({ profile: { ...state.profile, ...updates } })),
}))
