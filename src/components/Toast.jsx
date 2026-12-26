import { CheckCircle2, AlertTriangle, X } from 'lucide-react'

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null
  const isError = toast.type === 'error'

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-5 left-5 z-[100] animate-fade-in"
    >
      <div
        className={`flex items-center gap-3 rounded-xl border px-4 py-3 shadow-xl ${
          isError
            ? 'border-red-300 bg-red-950 text-red-50'
            : 'border-gold/45 bg-navy-900 text-white'
        }`}
      >
        {isError ? (
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-300" />
        ) : (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-gold-light" />
        )}
        <span className="text-sm font-medium">{toast.message}</span>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded p-0.5 text-white/60 transition hover:text-white"
          aria-label="إغلاق الإشعار"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
