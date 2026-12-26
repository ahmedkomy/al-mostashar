import { useState } from 'react'
import {
  FileSignature,
  Gavel,
  Scale,
  FileCheck2,
  Sparkles,
  Copy,
  Check,
  Download,
  Printer,
  BookmarkPlus,
  Edit3,
  Eye,
  Loader2,
  FileUp,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { draftLegalDocument } from '../services/gemini'
import { SAMPLE_DRAFTING_SCENARIO } from '../data/samples'
import { exportAsWordDoc, exportAsTextFile } from '../utils/export'
import LegalMarkdown from '../components/LegalMarkdown'
import GroundingSources from '../components/GroundingSources'
import ApiKeyNotice from '../components/ApiKeyNotice'

const DOC_TYPES = [
  { id: 'defense_memo', label: 'مذكرة دفاع', desc: 'رد وتفنيد ودفوع أمام المحكمة', icon: FileSignature },
  { id: 'lawsuit_petition', label: 'صحيفة دعوى', desc: 'افتتاح خصومة مكتملة الأركان', icon: Gavel },
  { id: 'appeal', label: 'استئناف', desc: 'أسباب طعن على حكم أول درجة', icon: Scale },
  { id: 'contract', label: 'عقد', desc: 'صياغة محكمة مانعة للجهالة', icon: FileCheck2 },
]

const CLIENT_CAPACITIES = [
  'مدعي',
  'مدعى عليه',
  'مستأنف',
  'مستأنف ضده',
  'متهم',
  'مجني عليه',
  'مشتري',
  'بائع',
  'مستأجر',
  'مؤجر',
]

export default function DraftingWorkshopView({
  settings,
  onOpenSettings,
  onSaveToArchive,
  onToast,
  prefill,
}) {
  const [docType, setDocType] = useState('defense_memo')
  const [clientCapacity, setClientCapacity] = useState(prefill?.clientCapacity || 'مدعى عليه')
  const [facts, setFacts] = useState(prefill?.facts || '')
  const [courtName, setCourtName] = useState(prefill?.courtName || '')
  const [caseNumber, setCaseNumber] = useState(prefill?.caseNumber || '')
  const [opponentName, setOpponentName] = useState('')
  const [requests, setRequests] = useState('')
  const [extraNotes, setExtraNotes] = useState('')
  const [showJudicialDetails, setShowJudicialDetails] = useState(
    Boolean(prefill?.courtName || prefill?.caseNumber)
  )

  const [draftText, setDraftText] = useState(prefill?.draftText || '')
  const [draftMeta, setDraftMeta] = useState(
    prefill?.draftText
      ? {
          title: prefill.title || 'محرر قانوني محفوظ',
          docTypeLabel: prefill.kindLabel || 'محرر قانوني',
          clientCapacity: prefill.clientCapacity || '',
          courtName: prefill.courtName || '',
          caseNumber: prefill.caseNumber || '',
        }
      : null
  )
  const [sources, setSources] = useState(prefill?.sources || [])
  const [searchQueries, setSearchQueries] = useState([])
  const [viewMode, setViewMode] = useState(prefill?.draftText ? 'edit' : 'preview') // 'preview' | 'edit'
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const selectedDocType = DOC_TYPES.find((d) => d.id === docType) || DOC_TYPES[0]
  const hasApiKey = Boolean(settings.apiKey?.trim())

  const handleLoadSample = () => {
    setDocType(SAMPLE_DRAFTING_SCENARIO.docType)
    setClientCapacity(SAMPLE_DRAFTING_SCENARIO.clientCapacity)
    setCourtName(SAMPLE_DRAFTING_SCENARIO.courtName)
    setCaseNumber(SAMPLE_DRAFTING_SCENARIO.caseNumber)
    setOpponentName(SAMPLE_DRAFTING_SCENARIO.opponentName)
    setFacts(SAMPLE_DRAFTING_SCENARIO.facts)
    setRequests(SAMPLE_DRAFTING_SCENARIO.requests)
    setShowJudicialDetails(true)
    setError('')
    onToast?.('تم ملء نموذج تجريبي لمذكرة دفاع مدنية')
  }

  const handleGenerate = async (e) => {
    e?.preventDefault()
    setError('')
    if (!facts.trim()) {
      setError('يرجى كتابة الوقائع باختصار حتى يتمكن المستشار من الصياغة بدقة.')
      return
    }
    if (!hasApiKey) {
      const msg = 'يرجى إدخال مفتاح Gemini API في صفحة الإعدادات قبل توليد الصياغة.'
      setError(msg)
      onToast?.(msg, 'error')
      return
    }

    setIsLoading(true)
    try {
      const response = await draftLegalDocument({
        apiKey: settings.apiKey,
        useGrounding: settings.useGrounding,
        systemInstruction: settings.systemInstruction,
        docType,
        docTypeLabel: selectedDocType.label,
        clientCapacity,
        facts,
        courtName,
        caseNumber,
        opponentName,
        requests,
        extraNotes,
      })

      setDraftText(response.text)
      setSources(response.sources || [])
      setSearchQueries(response.searchQueries || [])
      setDraftMeta({
        title: `${selectedDocType.label}${caseNumber ? ` — ${caseNumber}` : clientCapacity ? ` (${clientCapacity})` : ''}`,
        docTypeLabel: selectedDocType.label,
        clientCapacity,
        courtName,
        caseNumber,
      })
      setViewMode('preview')
      onToast?.(`تمت صياغة ${selectedDocType.label} بنجاح`)
    } catch (err) {
      setError(
        err.code === 'MISSING_API_KEY'
          ? 'يرجى إدخال مفتاح Gemini API في صفحة الإعدادات.'
          : err.message || 'تعذر توليد الصياغة القانونية.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleCopy = async () => {
    if (!draftText.trim()) return
    try {
      await navigator.clipboard.writeText(draftText)
      setCopied(true)
      onToast?.('تم نسخ نص المحرر كاملاً إلى الحافظة')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      onToast?.('تعذر النسخ التلقائي', 'error')
    }
  }

  const handleExportWord = () => {
    if (!draftText.trim()) return
    exportAsWordDoc({
      title: draftMeta?.title || selectedDocType.label,
      content: draftText,
      officeInfo: settings,
      metaLine: [
        draftMeta?.docTypeLabel || selectedDocType.label,
        draftMeta?.courtName || courtName,
        draftMeta?.caseNumber || caseNumber,
      ]
        .filter(Boolean)
        .join(' • '),
    })
    onToast?.('تم تصدير المحرر بصيغة Word (.doc)')
  }

  const handleExportTxt = () => {
    if (!draftText.trim()) return
    exportAsTextFile({
      title: draftMeta?.title || selectedDocType.label,
      content: draftText,
    })
    onToast?.('تم تنزيل المحرر كملف نصي (.txt)')
  }

  const handleSave = () => {
    if (!draftText.trim()) return
    onSaveToArchive?.({
      kind: 'draft',
      kindLabel: draftMeta?.docTypeLabel || selectedDocType.label,
      title:
        draftMeta?.title ||
        `${selectedDocType.label} — ${new Date().toLocaleDateString('ar-EG')}`,
      clientCapacity: draftMeta?.clientCapacity || clientCapacity,
      courtName: draftMeta?.courtName || courtName,
      caseNumber: draftMeta?.caseNumber || caseNumber,
      content: draftText,
      sources,
    })
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {!hasApiKey && <ApiKeyNotice onOpenSettings={onOpenSettings} />}

      {/* Header */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-gold-dark">القسم الثاني • الصياغة القضائية الرفيعة</p>
          <h1 className="mt-1 text-2xl font-extrabold text-navy-900 sm:text-[1.7rem]">
            ورشة صياغة المذكرات والصحف
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            حدّد نوع المحرر وصفة الموكل والوقائع لتوليد مسودة بأسلوب قضائي مصري رصين قابلة للتعديل والتصدير الفوري.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLoadSample}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gold/45 bg-gold-soft px-3.5 py-2 text-xs font-bold text-navy-900 transition hover:border-gold hover:bg-gold/20"
        >
          <FileUp className="h-3.5 w-3.5 text-gold-dark" />
          <span>تعبئة مثال تجريبي</span>
        </button>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Form Column */}
        <form
          onSubmit={handleGenerate}
          className="no-print space-y-5 xl:col-span-5"
        >
          <div className="rounded-2xl border border-line bg-surface p-5 shadow-xs space-y-5">
            {/* Document Type Selector */}
            <div>
              <label className="mb-2 block text-xs font-bold text-navy-900">
                نوع المحرر
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {DOC_TYPES.map((type) => {
                  const Icon = type.icon
                  const active = docType === type.id
                  return (
                    <button
                      key={type.id}
                      id={`doctype-${type.id}`}
                      type="button"
                      onClick={() => setDocType(type.id)}
                      className={`flex flex-col items-start rounded-xl border p-3 text-right transition ${
                        active
                          ? 'border-navy-900 bg-navy-900 text-white shadow-sm'
                          : 'border-line bg-canvas/35 text-navy-900 hover:border-gold/60 hover:bg-gold-soft/40'
                      }`}
                    >
                      <span
                        className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg ${
                          active ? 'bg-gold text-navy-950' : 'bg-gold-soft text-gold-dark'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="text-sm font-bold leading-tight">{type.label}</span>
                      <span
                        className={`mt-1 text-[11px] leading-snug ${
                          active ? 'text-white/75' : 'text-ink-muted'
                        }`}
                      >
                        {type.desc}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Client Capacity */}
            <div>
              <label
                htmlFor="client-capacity-input"
                className="mb-1.5 block text-xs font-bold text-navy-900"
              >
                صفة الموكل
              </label>
              <input
                id="client-capacity-input"
                type="text"
                value={clientCapacity}
                onChange={(e) => setClientCapacity(e.target.value)}
                placeholder="مثال: مدعى عليه، مستأنف، متهم، مشتري..."
                className="w-full rounded-xl border border-line bg-canvas/50 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/65 focus:border-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/20"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {CLIENT_CAPACITIES.map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    onClick={() => setClientCapacity(cap)}
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition ${
                      clientCapacity === cap
                        ? 'border-gold bg-gold-soft text-navy-900'
                        : 'border-line bg-white text-ink-muted hover:border-gold/60 hover:text-navy-900'
                    }`}
                  >
                    {cap}
                  </button>
                ))}
              </div>
            </div>

            {/* Brief Facts */}
            <div>
              <label
                htmlFor="draft-facts-input"
                className="mb-1.5 block text-xs font-bold text-navy-900"
              >
                الوقائع باختصار <span className="text-red-600">*</span>
              </label>
              <textarea
                id="draft-facts-input"
                rows={6}
                value={facts}
                onChange={(e) => setFacts(e.target.value)}
                placeholder="اذكر أهم الوقائع والتواريخ والمستندات وموضوع النزاع أو التعاقد باختصار واضح..."
                className="w-full resize-y rounded-xl border border-line bg-canvas/50 px-3.5 py-3 text-sm leading-relaxed text-ink placeholder:text-ink-muted/65 focus:border-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/20"
              />
            </div>

            {/* Optional Judicial Header Details */}
            <div className="rounded-xl border border-line bg-canvas/35">
              <button
                type="button"
                onClick={() => setShowJudicialDetails((v) => !v)}
                className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-bold text-navy-900"
              >
                <span>بيانات المحكمة والدعوى والطلبات (اختياري)</span>
                {showJudicialDetails ? (
                  <ChevronUp className="h-4 w-4 text-gold-dark" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-gold-dark" />
                )}
              </button>

              {showJudicialDetails && (
                <div className="space-y-3 border-t border-line px-3.5 py-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-navy-900">
                        المحكمة المختصة
                      </label>
                      <input
                        type="text"
                        value={courtName}
                        onChange={(e) => setCourtName(e.target.value)}
                        placeholder="مثال: محكمة شمال القاهرة"
                        className="w-full rounded-lg border border-line bg-white px-3 py-2 text-xs focus:border-gold focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-navy-900">
                        رقم الدعوى والسنة
                      </label>
                      <input
                        type="text"
                        value={caseNumber}
                        onChange={(e) => setCaseNumber(e.target.value)}
                        placeholder="مثال: 1245 لسنة 2025"
                        className="w-full rounded-lg border border-line bg-white px-3 py-2 text-xs focus:border-gold focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-navy-900">
                      اسم الخصم / الطرف المقابل
                    </label>
                    <input
                      type="text"
                      value={opponentName}
                      onChange={(e) => setOpponentName(e.target.value)}
                      placeholder="اختياري — لإدراجه في الترويسة"
                      className="w-full rounded-lg border border-line bg-white px-3 py-2 text-xs focus:border-gold focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-navy-900">
                      الطلبات الختامية / الشروط الخاصة
                    </label>
                    <textarea
                      rows={2}
                      value={requests}
                      onChange={(e) => setRequests(e.target.value)}
                      placeholder="مثال: أصلياً رفض الدعوى، واحتياطياً ندب خبير..."
                      className="w-full rounded-lg border border-line bg-white px-3 py-2 text-xs focus:border-gold focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-navy-900">
                      توجيهات إضافية للصياغة
                    </label>
                    <input
                      type="text"
                      value={extraNotes}
                      onChange={(e) => setExtraNotes(e.target.value)}
                      placeholder="مثال: التركيز على الدفع بعدم القبول أو المادة 161 مدني"
                      className="w-full rounded-lg border border-line bg-white px-3 py-2 text-xs focus:border-gold focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                {error}
              </div>
            )}

            <button
              id="generate-draft-btn"
              type="submit"
              disabled={isLoading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-3.5 text-sm font-bold text-gold-light shadow-sm transition hover:bg-navy-800 disabled:opacity-65"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>جاري صياغة المحرر القضائي...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>توليد صياغة {selectedDocType.label}</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Editable Output Sheet */}
        <section className="xl:col-span-7">
          {isLoading ? (
            <div className="legal-paper flex min-h-[540px] flex-col items-center justify-center rounded-2xl p-8 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-gold-light shadow-md">
                <Loader2 className="h-7 w-7 animate-spin" />
              </div>
              <h2 className="text-lg font-bold text-navy-900">
                جاري إعداد {selectedDocType.label} بأسلوب قضائي مصري رصين
              </h2>
              <p className="mt-2 max-w-md text-sm text-ink-muted animate-pulse-subtle">
                يتم ترتيب الديباجة والوقائع والأسانيد التشريعية ومبادئ محكمة النقض والطلبات الختامية...
              </p>
            </div>
          ) : draftText ? (
            <div className="legal-paper overflow-hidden rounded-2xl">
              {/* Action Toolbar */}
              <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-line bg-parchment/85 px-5 py-3">
                {/* Preview / Edit Toggle */}
                <div className="inline-flex rounded-lg border border-line bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('preview')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                      viewMode === 'preview'
                        ? 'bg-navy-900 text-gold-light'
                        : 'text-ink-muted hover:text-navy-900'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>معاينة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('edit')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                      viewMode === 'edit'
                        ? 'bg-navy-900 text-gold-light'
                        : 'text-ink-muted hover:text-navy-900'
                    }`}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>تعديل النص</span>
                  </button>
                </div>

                {/* Export / Copy Buttons */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 transition hover:border-gold hover:bg-gold-soft/40"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 transition hover:border-gold hover:bg-gold-soft/40"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5 text-gold-dark" />
                    <span>حفظ</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportWord}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-gold-light transition hover:bg-navy-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Word</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportTxt}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-navy-900 transition hover:border-gold hover:bg-gold-soft/40"
                  >
                    <span>TXT</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center rounded-lg border border-line bg-white p-1.5 text-navy-900 transition hover:border-gold hover:bg-gold-soft/40"
                    title="طباعة أو حفظ PDF"
                  >
                    <Printer className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Judicial Paper Content */}
              <div className="p-6 sm:p-8">
                {/* Official Office Header on printed/preview document */}
                {(settings.officeName || settings.lawyerName) && (
                  <div className="mb-5 border-b-2 border-navy-900/80 pb-3 text-center">
                    {settings.officeName && (
                      <p className="font-legal text-lg font-bold text-navy-900">
                        {settings.officeName}
                      </p>
                    )}
                    {settings.lawyerName && (
                      <p className="text-xs text-ink-muted">
                        الأستاذ/ {settings.lawyerName}
                        {settings.barNumber ? ` • رقم القيد: ${settings.barNumber}` : ''}
                        {settings.officeCity ? ` • ${settings.officeCity}` : ''}
                      </p>
                    )}
                  </div>
                )}

                {viewMode === 'edit' ? (
                  <textarea
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    rows={22}
                    aria-label="محرر نص المحرر القانوني"
                    className="w-full resize-y rounded-xl border border-gold/40 bg-parchment/50 p-4 font-legal text-lg leading-loose text-ink focus:border-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/20"
                  />
                ) : (
                  <LegalMarkdown content={draftText} />
                )}

                <GroundingSources sources={sources} searchQueries={searchQueries} />
              </div>
            </div>
          ) : (
            <div className="legal-paper flex min-h-[540px] flex-col items-center justify-center rounded-2xl p-8 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-gold-light shadow-md">
                <FileSignature className="h-7 w-7" />
              </div>
              <h2 className="text-lg font-extrabold text-navy-900">
                منصة تحرير المذكرات والصحف القضائية
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
                ستظهر هنا المسودة القانونية مصفوفة بخط قضائي رسمي (Amiri)، مع إمكانية التعديل المباشر والنسخ وتصدير Word جاهز للطباعة أو التقديم.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-navy-800">
                <span className="rounded-lg border border-gold/35 bg-gold-soft px-3 py-1">مذكرات دفاع</span>
                <span className="rounded-lg border border-gold/35 bg-gold-soft px-3 py-1">صحف دعاوى</span>
                <span className="rounded-lg border border-gold/35 bg-gold-soft px-3 py-1">استئناف</span>
                <span className="rounded-lg border border-gold/35 bg-gold-soft px-3 py-1">عقود</span>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
