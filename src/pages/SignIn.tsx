import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, Lock, ShieldCheck, Smartphone, RefreshCw } from 'lucide-react'
import { Logo } from '../components/layout/Nav'
import { Segmented } from '../components/ui/bits'
import { authMessage, useAuth } from '../state/auth'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function SignIn() {
  const { signIn, signUp, google, resetPassword } = useAuth()
  const [tab, setTab] = useState<'in' | 'up'>('in')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  async function guard(fn: () => Promise<void>) {
    if (busy) return
    setBusy(true); setError(''); setInfo('')
    try { await fn() } catch (e) { const m = authMessage(e); if (m) setError(m) } finally { setBusy(false) }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const em = email.trim()
    if (!EMAIL_RE.test(em)) return setError('Enter a valid email address.')
    if (tab === 'up' && password.length < 8) return setError('Password must be at least 8 characters.')
    if (tab === 'in' && !password) return setError('Enter your password.')
    guard(() => (tab === 'in' ? signIn(em, password) : signUp(name.trim(), em, password)))
  }

  function forgot() {
    const em = email.trim()
    if (!EMAIL_RE.test(em)) return setError('Type your email above, then tap “Forgot password”.')
    guard(async () => { await resetPassword(em); setInfo(`If an account exists for ${em}, a reset link is on its way.`) })
  }

  return (
    <div className="min-h-dvh grid lg:grid-cols-2">
      <section className="relative overflow-hidden hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-[#123a5c] via-[#0f2742] to-night">
        <div className="absolute -right-24 -top-24 w-[28rem] h-[28rem] rounded-full bg-sky/20 blur-3xl" />
        <div className="absolute left-10 bottom-10 w-72 h-72 rounded-full bg-flame/10 blur-3xl" />
        <div className="relative"><Logo /></div>
        <div className="relative max-w-md">
          <h1 className="font-display text-5xl font-semibold leading-[1.05]">Know where every rupee goes.</h1>
          <p className="text-slate-300 mt-4 text-lg">Track spending, stay inside your budgets and see your savings grow, on every device you use.</p>
          <ul className="mt-8 space-y-3 text-slate-200">
            <li className="flex items-center gap-3"><RefreshCw size={18} className="text-sky" /> Syncs between your phone and laptop</li>
            <li className="flex items-center gap-3"><Smartphone size={18} className="text-sky" /> Works offline, catches up when you reconnect</li>
            <li className="flex items-center gap-3"><ShieldCheck size={18} className="text-sky" /> Only you can read your data</li>
          </ul>
        </div>
        <p className="relative text-xs text-mute">SpendWise</p>
      </section>

      <section className="flex flex-col justify-center px-5 py-10 pt-[calc(40px+env(safe-area-inset-top))] sm:px-10">
        <div className="w-full max-w-sm mx-auto animate-rise">
          <div className="lg:hidden mb-8"><Logo /></div>
          <h2 className="font-display text-3xl font-semibold leading-tight">{tab === 'in' ? 'Welcome back' : 'Create your account'}</h2>
          <p className="text-mute mt-1">{tab === 'in' ? 'Sign in to see your expenses on any device.' : 'Free, and your data syncs everywhere you sign in.'}</p>

          <button type="button" className="btn-ghost w-full mt-7 bg-white text-night hover:bg-slate-100 border-white" disabled={busy} onClick={() => guard(google)}>
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
            Continue with Google
          </button>

          <div className="flex items-center gap-3 my-6 text-xs text-mute"><span className="h-px flex-1 bg-line" />or use email<span className="h-px flex-1 bg-line" /></div>

          <Segmented value={tab} onChange={(v) => { setTab(v); setError(''); setInfo('') }} options={[{ value: 'in', label: 'Sign in' }, { value: 'up', label: 'Create account' }]} />

          <form className="space-y-4 mt-5" onSubmit={submit} noValidate>
            {tab === 'up' && (
              <div><label className="label" htmlFor="au-name">Name <span className="text-mute/60">(optional)</span></label>
                <input id="au-name" className="field" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} /></div>
            )}
            <div><label className="label" htmlFor="au-email">Email</label>
              <input id="au-email" type="email" className="field" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></div>
            <div>
              <div className="flex justify-between items-baseline">
                <label className="label" htmlFor="au-pass">Password</label>
                {tab === 'in' && <button type="button" className="text-sky text-sm mb-1.5" onClick={forgot}>Forgot password?</button>}
              </div>
              <div className="relative">
                <input id="au-pass" type={show ? 'text' : 'password'} className="field pr-11" autoComplete={tab === 'in' ? 'current-password' : 'new-password'}
                  value={password} onChange={(e) => setPassword(e.target.value)} placeholder={tab === 'up' ? 'At least 8 characters' : ''} />
                <button type="button" className="absolute right-0 top-0 w-11 h-11 grid place-items-center text-mute" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow((s) => !s)}>
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            {error && <p className="text-loss text-sm rounded-xl bg-loss-soft px-3 py-2" role="alert">{error}</p>}
            {info && <p className="text-gain text-sm rounded-xl bg-gain-soft px-3 py-2" role="status">{info}</p>}
            <button type="submit" className="btn-primary w-full" disabled={busy}>
              <Lock size={16} /> {busy ? 'Please wait…' : tab === 'in' ? 'Sign in' : 'Create account'}
            </button>
          </form>
          <p className="text-xs text-mute mt-6 text-center">Your expenses are stored in your private account and sync across devices.</p>
        </div>
      </section>
    </div>
  )
}
