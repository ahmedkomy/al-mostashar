import { X, Globe, ShieldCheck, AlertCircle } from 'lucide-react'
import { NAV_ITEMS } from '../data/navigation'

export default function Sidebar({
  activeTab,
  onSelectTab,
  isOpen,
  onClose,
  archiveCount,
  hasApiKey,
  useGrounding,
  officeName,
}) {
  const handleSelect = (id) => {
    onSelectTab(id)
    onClose?.()
  }

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-navy-950/60 backdrop-blur-[2px] lg:hidden no-print"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`no-print navy-sidebar-surface fixed top-0 right-0 z-50 flex h-dvh w-[19rem] shrink-0 flex-col border-l border-gold/20 text-white transition-transform duration-300 ease-out lg:sticky lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="القائمة الجانبية"
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-5 pt-6 pb-5">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-gold/40 bg-navy-950 shadow-lg">
              <img
                src="/emblem.jpg"
                alt="شعار المستشار"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold tracking-tight text-white">
                  المستشار
                </span>
              </div>
              <p className="truncate text-[11px] font-medium text-gold-light/85">
                {officeName?.trim() || 'المساعد القانوني الذكي بمصر'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="إغلاق القائمة"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mx-5 gold-rule opacity-80" />

        {/* Navigation */}
        <nav className="mt-5 flex-1 space-y-1.5 overflow-y-auto px-3 pb-4">
          <p className="px-2.5 pb-1.5 text-[11px] font-semibold text-white/45">
            أقسام المنصة
          </p>

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activeTab === item.id

            return (
              <button
                key={item.id}
                id={`nav-${item.id}`}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`group relative flex w-full items-center gap-2.5 rounded-xl px-3 py-3 text-right transition-all duration-150 ${
                  isActive
                    ? 'bg-gold/16 text-white shadow-inner ring-1 ring-gold/40'
                    : 'text-white/78 hover:bg-white/7 hover:text-white'
                }`}
              >
                {isActive && (
                  <span
                    className="absolute right-0 top-2.5 bottom-2.5 w-1 rounded-l-full bg-gold"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                    isActive
                      ? 'bg-gold text-navy-950'
                      : 'bg-white/6 text-gold-light/85 group-hover:bg-gold/15 group-hover:text-gold-light'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold leading-snug">
                    {item.label}
                  </span>
                </span>

                {item.id === 'archive' && archiveCount > 0 && (
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                      isActive
                        ? 'bg-gold text-navy-950'
                        : 'bg-white/10 text-gold-light'
                    }`}
                  >
                    {archiveCount}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Connection Status Footer */}
        <div className="mx-3.5 mb-4 rounded-xl border border-white/10 bg-navy-950/60 p-3.5">
          <div className="flex items-start gap-2.5">
            {hasApiKey ? (
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-gold-light" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white">
                {hasApiKey ? 'مرتبط بنموذج Gemini 2.5' : 'مفتاح API غير مُعدّ بعد'}
              </p>
              <div className="mt-1 flex items-center gap-1.5 text-[11px] text-white/60">
                <Globe className="h-3 w-3 text-gold-light/80" />
                <span>
                  {useGrounding
                    ? 'البحث القضائي المباشر مفعّل'
                    : 'البحث المباشر متوقف'}
                </span>
              </div>
              {!hasApiKey && (
                <button
                  type="button"
                  onClick={() => handleSelect('settings')}
                  className="mt-2 inline-flex items-center text-[11px] font-semibold text-gold-light underline decoration-gold/40 underline-offset-4 transition hover:text-white"
                >
                  إدخال المفتاح من الإعدادات
                </button>
              )}
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
