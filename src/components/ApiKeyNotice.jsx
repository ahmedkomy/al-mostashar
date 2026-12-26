import { KeyRound, ArrowLeft } from 'lucide-react'

export default function ApiKeyNotice({ onOpenSettings }) {
  return (
    <div className="no-print mb-5 flex flex-col gap-3 rounded-xl border border-gold/45 bg-gold-soft/80 px-4 py-3.5 text-navy-900 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-gold-light">
          <KeyRound className="h-4 w-4" />
        </span>
        <div>
          <p className="text-sm font-bold text-navy-900">
            يتطلب التوليد الذكي إدخال مفتاح{' '}
            <span className="whitespace-nowrap" dir="ltr">
              Gemini API
            </span>
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
            يُحفظ المفتاح محلياً داخل متصفحك فقط، ويُستخدم للاتصال المباشر بنموذج{' '}
            <span className="font-semibold text-navy-800">gemini-2.5-flash</span>{' '}
            مع ميزة البحث المباشر في القوانين ومبادئ النقض.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenSettings}
        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-navy-800"
      >
        <span>الذهاب إلى الإعدادات</span>
        <ArrowLeft className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
