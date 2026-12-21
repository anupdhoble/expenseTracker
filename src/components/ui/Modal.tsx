import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface Props { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' }

export function Modal({ open, onClose, title, children, footer, size = 'md' }: Props) {
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    panel.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      prev?.focus?.()
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fadeIn" onClick={onClose} />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative w-full ${size === 'sm' ? 'sm:max-w-sm' : 'sm:max-w-lg'} max-h-[92dvh] flex flex-col bg-surface border border-line rounded-t-3xl sm:rounded-3xl shadow-2xl shadow-black/50 animate-sheet sm:animate-pop outline-none`}
      >
        <div className="sm:hidden mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/15" />
        <div className="flex items-center justify-between px-5 pt-3 sm:pt-5 pb-2">
          <h2 className="font-display text-xl font-semibold">{title}</h2>
          <button className="icon-btn -mr-2" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        <div className="overflow-y-auto px-5 pb-4">{children}</div>
        {footer && <div className="px-5 pt-3 pb-[calc(16px+env(safe-area-inset-bottom))] sm:pb-5 border-t border-line">{footer}</div>}
      </div>
    </div>
  )
}

interface ConfirmProps { open: boolean; title: string; message: ReactNode; confirmLabel: string; danger?: boolean; onConfirm: () => void; onClose: () => void }
export function ConfirmDialog({ open, title, message, confirmLabel, danger, onConfirm, onClose }: ConfirmProps) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm"
      footer={
        <div className="flex gap-3">
          <button className="btn-ghost flex-1" onClick={onClose}>Cancel</button>
          <button className={`${danger ? 'btn-danger' : 'btn-primary'} flex-1`} onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</button>
        </div>
      }>
      <div className="text-slate-300 text-[15px] leading-relaxed">{message}</div>
    </Modal>
  )
}
