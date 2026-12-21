import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { Check, CircleAlert, X } from 'lucide-react'

interface Toast { id: number; msg: string; kind: 'ok' | 'error'; action?: { label: string; run: () => void } }
type Push = (msg: string, opts?: { kind?: Toast['kind']; action?: Toast['action'] }) => void
const Ctx = createContext<Push>(() => {})
let n = 0

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const dismiss = (id: number) => setToasts((t) => t.filter((x) => x.id !== id))
  const push = useCallback<Push>((msg, opts) => {
    const id = ++n
    setToasts((t) => [...t.slice(-2), { id, msg, kind: opts?.kind ?? 'ok', action: opts?.action }])
    setTimeout(() => dismiss(id), opts?.action ? 5000 : 2800)
  }, [])
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="fixed inset-x-0 z-[60] flex flex-col items-center gap-2 px-4 pointer-events-none bottom-[calc(88px+env(safe-area-inset-bottom))] lg:bottom-6" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto animate-rise flex items-center gap-3 rounded-2xl bg-raised border border-line shadow-2xl shadow-black/40 pl-3 pr-2 py-2 max-w-md w-full sm:w-auto">
            <span className={`grid place-items-center w-7 h-7 rounded-full ${t.kind === 'ok' ? 'bg-gain-soft text-gain' : 'bg-loss-soft text-loss'}`}>
              {t.kind === 'ok' ? <Check size={16} /> : <CircleAlert size={16} />}
            </span>
            <span className="text-sm flex-1">{t.msg}</span>
            {t.action && (
              <button className="text-sky text-sm font-semibold px-2 h-9" onClick={() => { t.action!.run(); dismiss(t.id) }}>{t.action.label}</button>
            )}
            <button aria-label="Dismiss" className="w-9 h-9 grid place-items-center text-mute" onClick={() => dismiss(t.id)}><X size={16} /></button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  )
}
export const useToast = () => useContext(Ctx)
