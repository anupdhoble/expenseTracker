import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import {
  GoogleAuthProvider, createUserWithEmailAndPassword, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword,
  signInWithPopup, signInWithRedirect, signOut as fbSignOut, updateProfile, type User,
} from 'firebase/auth'
import { auth, firebaseEnabled } from '../lib/firebase'

interface AuthState {
  enabled: boolean
  loading: boolean
  user: User | null
  signIn: (email: string, password: string) => Promise<void>
  signUp: (name: string, email: string, password: string) => Promise<void>
  google: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  signOut: () => Promise<void>
}
const Ctx = createContext<AuthState | null>(null)

const need = () => {
  if (!auth) throw new Error('Firebase is not configured')
  return auth
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(firebaseEnabled)
  useEffect(() => {
    if (!auth) return
    return onAuthStateChanged(auth, (u) => { setUser(u); setLoading(false) })
  }, [])

  const value: AuthState = {
    enabled: firebaseEnabled, loading, user,
    signIn: async (email, password) => { await signInWithEmailAndPassword(need(), email, password) },
    signUp: async (name, email, password) => {
      const cred = await createUserWithEmailAndPassword(need(), email, password)
      if (name) await updateProfile(cred.user, { displayName: name })
    },
    google: async () => {
      const provider = new GoogleAuthProvider()
      try {
        await signInWithPopup(need(), provider)
      } catch (e) {
        // Some mobile browsers block popups; fall back to a full-page redirect
        if ((e as { code?: string }).code === 'auth/popup-blocked' || (e as { code?: string }).code === 'auth/operation-not-supported-in-this-environment')
          await signInWithRedirect(need(), provider)
        else throw e
      }
    },
    resetPassword: async (email) => { await sendPasswordResetEmail(need(), email) },
    signOut: async () => { await fbSignOut(need()) },
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const a = useContext(Ctx)
  if (!a) throw new Error('useAuth outside provider')
  return a
}

/** Turn Firebase error codes into messages people understand. */
export function authMessage(e: unknown): string | null {
  const code = (e as { code?: string })?.code ?? ''
  const map: Record<string, string> = {
    'auth/invalid-credential': 'Email or password is incorrect.',
    'auth/wrong-password': 'Email or password is incorrect.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/invalid-email': 'That email address looks wrong.',
    'auth/email-already-in-use': 'An account with this email already exists. Sign in instead.',
    'auth/weak-password': 'Password must be at least 8 characters.',
    'auth/too-many-requests': 'Too many attempts. Wait a minute and try again.',
    'auth/network-request-failed': "Can't reach the server. Check your connection.",
    'auth/popup-closed-by-user': null as unknown as string,
    'auth/cancelled-popup-request': null as unknown as string,
    'auth/unauthorized-domain': 'This site is not authorised for sign-in yet. Add its domain in Firebase → Authentication → Settings.',
    'auth/operation-not-allowed': 'This sign-in method is not enabled in Firebase yet.',
  }
  if (code in map) return map[code]
  return 'Something went wrong. Please try again.'
}
