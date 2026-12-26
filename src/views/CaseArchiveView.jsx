import { useState, useMemo, useRef } from 'react'
import {
  Archive,
  Search,
  FileSearch,
  PenTool,
  Scale,
  Trash2,
  Copy,
  Check,
  Download,
  Upload,
  Eye,
  X,
  ExternalLink,
  Calendar,
} from 'lucide-react'
import { formatArabicDate } from '../services/storage'
import { exportAsWordDoc, exportJsonBackup } from '../utils/export'
import LegalMarkdown from '../components/LegalMarkdown'
import GroundingSources from '../components/GroundingSources'

const FILTERS = [
  { id: 'all', label: 'الكل' },
  { id: 'analysis', label: 'تحليل قضايا' },
  { id: 'draft', label: 'مذكرات وصحف' },
  { id: 'research', label: 'استشارات وبحوث' },
]

const KIND_META = {
  analysis: { icon: FileSearch, badge: 'bg-navy-900 text-gold-light', label: 'تحليل قضية' },
  draft: { icon: PenTool, badge: 'bg-gold-soft text-navy-900 border border-gold/40', label: 'محرر قانوني' },
  research: { icon: Scale, badge: 'bg-slate-100 text-navy-800 border border-line', label: 'بحث قانوني' },
}

export default function CaseArchiveView({
  items,
  settings,
  onDelete,
  onImportItems,
  onOpenInModule,
  onToast,
}) {
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [selectedItem, setSelectedItem] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [copiedId, setCopiedId] = useState(null)
  const importInputRef = useRef(null)

  const counts = useMemo(() => {
    return {
      all: items.length,
      analysis: items.filter((i) => i.kind === 'analysis').length,
      draft: items.filter((i) => i.kind === 'draft').length,
      research: items.filter((i) => i.kind === 'research').length,
    }
  }, [items])

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter((item) => {
      const matchesFilter = activeFilter === 'all' || item.kind === activeFilter
      if (!matchesFilter) return false
      if (!q) return true
      return (
        (item.title || '').toLowerCase().includes(q) ||
        (item.content || '').toLowerCase().includes(q) ||
        (item.kindLabel || '').toLowerCase().includes(q) ||
        (item.clientCapacity || '').toLowerCase().includes(q) ||
        (item.caseNumber || '').toLowerCase().includes(q)
      )
    })
  }, [items, activeFilter, search])

  const handleCopy = async (item) => {
    try {
      await navigator.clipboard.writeText(item.content || '')
      setCopiedId(item.id)
      onToast?.('تم نسخ المحتوى إلى الحافظة')
      setTimeout(() => setCopiedId(null), 1800)
    } catch {
      onToast?.('تعذر النسخ التلقائي', 'error')
    }
  }

  const handleExportWord = (item) => {
    exportAsWordDoc({
      title: item.title || item.kindLabel || 'مستند مؤرشف',
      content: item.content || '',
      officeInfo: settings,
      metaLine: [item.kindLabel, item.courtName, item.caseNumber].filter(Boolean).join(' • '),
    })
    onToast?.('تم تصدير المستند بصيغة Word (.doc)')
  }

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      const incoming = Array.isArray(parsed) ? parsed : parsed?.items
      if (!Array.isArray(incoming)) {
        onToast?.('صيغة ملف النسخة الاحتياطية غير صحيحة', 'error')
        return
      }
      onImportItems?.(incoming)
    } catch {
      onToast?.('تعذر قراءة ملف JSON — تأكد من سلامة الملف', 'error')
    }
  }

  const handleDeleteConfirmed = (id) => {
    onDelete?.(id)
    if (selectedItem?.id === id) setSelectedItem(null)
    setConfirmDeleteId(null)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-gold-dark">القسم الرابع • حفظ محلي داخل المتصفح</p>
          <h1 className="mt-1 text-2xl font-extrabold text-navy-900 sm:text-[1.7rem]">
            أرشيف القضايا (حفظ محلي)
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            تُحفظ كافة التحليلات والمذكرات والاستشارات بأمان في متصفحك (<span className="font-mono text-xs">LocalStorage</span>) للرجوع إليها أو تصديرها في أي وقت.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 transition hover:border-gold hover:bg-gold-soft/40"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>استيراد JSON</span>
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleImportFile}
          />
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => {
              exportJsonBackup(items)
              onToast?.('تم تنزيل نسخة احتياطية من الأرشيف (JSON)')
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-bold text-gold-light transition hover:bg-navy-800 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>نسخة احتياطية</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'إجمالي السجلات', value: counts.all, accent: 'border-r-navy-900' },
          { label: 'تحليلات القضايا', value: counts.analysis, accent: 'border-r-gold' },
          { label: 'المذكرات والصحف', value: counts.draft, accent: 'border-r-navy-700' },
          { label: 'الاستشارات والبحوث', value: counts.research, accent: 'border-r-gold-dark' },
        ].map((stat) => (
          <div
            key={stat.label}
            className={`rounded-xl border border-line border-r-4 ${stat.accent} bg-surface px-4 py-3.5 shadow-xs`}
          >
            <p className="text-xs font-medium text-ink-muted">{stat.label}</p>
            <p className="mt-1 text-2xl font-extrabold text-navy-900 tabular-nums">
              {stat.value.toLocaleString('ar-EG')}
            </p>
          </div>
        ))}
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-xs md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            id="archive-search-input"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث بالعنوان، رقم القضية، أو نص المذكرة..."
            className="w-full rounded-xl border border-line bg-canvas/50 py-2.5 pr-9 pl-3.5 text-sm text-ink placeholder:text-ink-muted/65 focus:border-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/20"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => {
            const active = activeFilter === f.id
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFilter(f.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-navy-900 text-gold-light'
                    : 'bg-canvas text-ink-muted hover:bg-gold-soft hover:text-navy-900'
                }`}
              >
                <span>{f.label}</span>
                <span className={`tabular-nums text-[11px] ${active ? 'text-white/80' : 'text-ink-muted/75'}`}>
                  ({counts[f.id]})
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Archive Cards */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-surface p-12 text-center">
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-soft text-gold-dark">
            <Archive className="h-6 w-6" />
          </span>
          <h2 className="text-base font-bold text-navy-900">
            {items.length === 0 ? 'الأرشيف المحلي فارغ حالياً' : 'لا توجد نتائج مطابقة للبحث'}
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            {items.length === 0
              ? 'احفظ أي تحليل قضية أو مذكرة دفاع أو استشارة قانونية من الأقسام الأخرى لتظهر هنا دائماً.'
              : 'جرّب تعديل كلمات البحث أو تغيير التصنيف المختار.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredItems.map((item) => {
            const meta = KIND_META[item.kind] || KIND_META.analysis
            const Icon = meta.icon
            const isConfirming = confirmDeleteId === item.id
            const excerpt = (item.content || '')
              .replace(/[#*_>`]/g, '')
              .replace(/\s+/g, ' ')
              .trim()
              .slice(0, 170)

            return (
              <article
                key={item.id}
                className="flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-xs transition hover:border-gold/55 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold ${meta.badge}`}>
                      <Icon className="h-3 w-3" />
                      <span>{item.kindLabel || meta.label}</span>
                    </span>
                    {item.isSample && (
                      <span className="rounded-md border border-dashed border-gold/55 bg-gold-soft/60 px-2 py-0.5 text-[10.5px] font-semibold text-gold-dark">
                        نموذج استرشادي
                      </span>
                    )}
                  </div>
                </div>

                <h3 className="mt-3 text-base font-extrabold leading-snug text-navy-900 line-clamp-2">
                  {item.title}
                </h3>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-gold-dark" />
                    {formatArabicDate(item.createdAt)}
                  </span>
                  {item.clientCapacity && <span>الصفة: {item.clientCapacity}</span>}
                </div>

                <p className="mt-3 flex-1 font-legal text-[15px] leading-relaxed text-ink-muted line-clamp-3">
                  {excerpt}
                  {(item.content || '').length > 170 ? '...' : ''}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedItem(item)}
                      className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-bold text-gold-light transition hover:bg-navy-800"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>فتح وعرض</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-navy-900 transition hover:border-gold"
                    >
                      {copiedId === item.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>نسخ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportWord(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-navy-900 transition hover:border-gold"
                      title="تصدير Word"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Word</span>
                    </button>
                  </div>

                  {isConfirming ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDeleteConfirmed(item.id)}
                        className="rounded-lg bg-red-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-red-800"
                      >
                        تأكيد الحذف
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-line px-2 py-1 text-[11px] font-semibold text-ink-muted hover:text-navy-900"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="rounded-lg p-1.5 text-ink-muted transition hover:bg-red-50 hover:text-red-700"
                      aria-label={`حذف ${item.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Detail Viewer Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/65 p-4 backdrop-blur-[2px]"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gold/30 bg-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-line bg-parchment/85 px-5 py-4">
              <div className="min-w-0">
                <span className="inline-block rounded-md bg-navy-900 px-2.5 py-0.5 text-[11px] font-bold text-gold-light">
                  {selectedItem.kindLabel}
                </span>
                <h2 className="mt-1.5 text-lg font-extrabold text-navy-900 leading-snug">
                  {selectedItem.title}
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {formatArabicDate(selectedItem.createdAt)}
                  {selectedItem.courtName ? ` • ${selectedItem.courtName}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="rounded-lg p-1.5 text-ink-muted transition hover:bg-white hover:text-navy-900"
                aria-label="إغلاق المعاينة"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 sm:p-8">
              <LegalMarkdown content={selectedItem.content} />
              <GroundingSources sources={selectedItem.sources || []} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-canvas/55 px-5 py-3.5">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(selectedItem)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 transition hover:border-gold"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>نسخ النص</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportWord(selectedItem)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-bold text-gold-light transition hover:bg-navy-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>تصدير Word</span>
                </button>
              </div>

              {(selectedItem.kind === 'draft' || selectedItem.kind === 'analysis') && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenInModule?.(selectedItem)
                    setSelectedItem(null)
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gold/50 bg-gold-soft px-3.5 py-2 text-xs font-bold text-navy-900 transition hover:bg-gold/25"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-gold-dark" />
                  <span>
                    {selectedItem.kind === 'draft'
                      ? 'فتح وتعديل في ورشة الصياغة'
                      : 'فتح في غرفة التحليل'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
