import { useState, useRef } from 'react'
import {
  Upload,
  FileText,
  Image as ImageIcon,
  X,
  ListChecks,
  AlertOctagon,
  Shield,
  Sparkles,
  Copy,
  Check,
  BookmarkPlus,
  Download,
  Printer,
  RotateCcw,
  Loader2,
  Send,
  FileUp,
} from 'lucide-react'
import { analyzeCaseDocuments, readFileAsBase64 } from '../services/gemini'
import { SAMPLE_CASE_FOR_ANALYSIS } from '../data/samples'
import { formatBytes } from '../services/storage'
import { exportAsWordDoc } from '../utils/export'
import LegalMarkdown from '../components/LegalMarkdown'
import GroundingSources from '../components/GroundingSources'
import ApiKeyNotice from '../components/ApiKeyNotice'

const ANALYSIS_ACTIONS = [
  {
    id: 'summary',
    label: 'تلخيص الوقائع',
    sublabel: 'بطاقة القضية والتسلسل الزمني',
    icon: ListChecks,
  },
  {
    id: 'contradictions',
    label: 'استخراج التناقضات والثغرات',
    sublabel: 'التضارب الواقعي والعيوب الإجرائية',
    icon: AlertOctagon,
  },
  {
    id: 'defenses',
    label: 'اقتراح الدفوع القانونية',
    sublabel: 'دفوع شكلية وموضوعية وأسانيد نقض',
    icon: Shield,
  },
]

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024 // 15 MB per file

export default function CaseAnalysisView({
  settings,
  onOpenSettings,
  onSaveToArchive,
  onSendToDrafting,
  onToast,
  initialResult,
  onClearInitialResult,
}) {
  const [caseTitle, setCaseTitle] = useState(initialResult?.title || '')
  const [pastedText, setPastedText] = useState('')
  const [files, setFiles] = useState([])
  const [isDragging, setIsDragging] = useState(false)
  const [customQuestion, setCustomQuestion] = useState('')
  const [loadingAction, setLoadingAction] = useState(null)
  const [error, setError] = useState('')
  const [result, setResult] = useState(
    initialResult
      ? {
          actionId: 'archived',
          actionLabel: initialResult.kindLabel || 'تحليل محفوظ',
          text: initialResult.content,
          sources: initialResult.sources || [],
          searchQueries: [],
          timestamp: initialResult.createdAt,
        }
      : null
  )
  const [copied, setCopied] = useState(false)
  const fileInputRef = useRef(null)

  const hasApiKey = Boolean(settings.apiKey?.trim())
  const hasInput = pastedText.trim().length > 0 || files.length > 0

  const handleFilesAdded = async (fileList) => {
    setError('')
    const incoming = Array.from(fileList || [])
    if (incoming.length === 0) return

    const processed = []
    for (const file of incoming) {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
      const isImage = file.type?.startsWith('image/')
      const isTxt = file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt')

      if (!isPdf && !isImage && !isTxt) {
        onToast?.(`صيغة الملف غير مدعومة: ${file.name}. يُرجى رفع PDF أو صورة أو TXT.`, 'error')
        continue
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        onToast?.(`حجم الملف يتجاوز الحد الأقصى (15 م.ب): ${file.name}`, 'error')
        continue
      }

      if (isTxt) {
        try {
          const txt = await file.text()
          setPastedText((prev) => (prev ? `${prev}\n\n--- ${file.name} ---\n${txt}` : txt))
          onToast?.(`تم استيراد نص الملف: ${file.name}`)
        } catch {
          onToast?.(`تعذر قراءة الملف النصي: ${file.name}`, 'error')
        }
        continue
      }

      try {
        const read = await readFileAsBase64(file)
        processed.push(read)
      } catch (err) {
        onToast?.(err.message, 'error')
      }
    }

    if (processed.length > 0) {
      setFiles((prev) => [...prev, ...processed].slice(0, 6))
      onToast?.(`تم إرفاق ${processed.length} ملف بنجاح`)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    handleFilesAdded(e.dataTransfer.files)
  }

  const removeFile = (id) => {
    setFiles((prev) => prev.filter((f) => f.id !== id))
  }

  const handleLoadSample = () => {
    setCaseTitle(SAMPLE_CASE_FOR_ANALYSIS.title)
    setPastedText(SAMPLE_CASE_FOR_ANALYSIS.text)
    setError('')
    onToast?.('تم تحميل قضية تجريبية (محضر إيصال أمانة) جاهزة للتحليل')
  }

  const handleReset = () => {
    setCaseTitle('')
    setPastedText('')
    setFiles([])
    setCustomQuestion('')
    setResult(null)
    setError('')
    onClearInitialResult?.()
  }

  const runAnalysis = async (actionId, actionLabel) => {
    setError('')
    if (!hasInput) {
      setError('يرجى رفع ملف PDF أو صورة مستند أو لصق نص المحضر/الحكم أولاً.')
      return
    }
    if (!hasApiKey) {
      const msg = 'يرجى إدخال مفتاح Gemini API في صفحة الإعدادات قبل تشغيل التحليل.'
      setError(msg)
      onToast?.(msg, 'error')
      return
    }
    if (actionId === 'custom' && !customQuestion.trim()) {
      setError('يرجى كتابة السؤال القانوني المراد طرحه على الأوراق.')
      return
    }

    setLoadingAction(actionId)
    try {
      const response = await analyzeCaseDocuments({
        apiKey: settings.apiKey,
        useGrounding: settings.useGrounding,
        systemInstruction: settings.systemInstruction,
        actionType: actionId,
        customQuestion,
        text: pastedText,
        files,
        caseTitle,
      })

      setResult({
        actionId,
        actionLabel,
        text: response.text,
        sources: response.sources,
        searchQueries: response.searchQueries,
        timestamp: new Date().toISOString(),
      })
      onToast?.(`اكتمل ${actionLabel} بنجاح`)
    } catch (err) {
      if (err.code === 'MISSING_API_KEY') {
        setError('يرجى إدخال مفتاح Gemini API في صفحة الإعدادات.')
      } else {
        setError(err.message || 'تعذر إتمام التحليل. يرجى المحاولة مجدداً.')
      }
    } finally {
      setLoadingAction(null)
    }
  }

  const handleCopy = async () => {
    if (!result?.text) return
    try {
      await navigator.clipboard.writeText(result.text)
      setCopied(true)
      onToast?.('تم نسخ التحليل القانوني إلى الحافظة')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      onToast?.('تعذر النسخ التلقائي — يمكنك التحديد والنسخ يدوياً', 'error')
    }
  }

  const handleSave = () => {
    if (!result?.text) return
    const title = caseTitle.trim() || `${result.actionLabel} — ${new Date().toLocaleDateString('ar-EG')}`
    onSaveToArchive?.({
      kind: 'analysis',
      kindLabel: result.actionLabel,
      title,
      caseNumber: caseTitle.trim(),
      content: result.text,
      sources: result.sources || [],
      attachmentsMeta: files.map((f) => ({ name: f.name, size: f.size, mimeType: f.mimeType })),
    })
  }

  const handleExportWord = () => {
    if (!result?.text) return
    const title = caseTitle.trim() || result.actionLabel
    exportAsWordDoc({
      title,
      content: result.text,
      officeInfo: settings,
      metaLine: `تقرير ${result.actionLabel} — أُعدّ عبر منصة المستشار`,
    })
    onToast?.('تم تصدير التقرير بصيغة Word (.doc)')
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {!hasApiKey && <ApiKeyNotice onOpenSettings={onOpenSettings} />}

      {/* Header bar */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-gold-dark">القسم الأول • القراءة القضائية الذكية</p>
          <h1 className="mt-1 text-2xl font-extrabold text-navy-900 sm:text-[1.7rem]">
            غرفة قراءة وتحليل القضايا
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            ارفع ملفات PDF أو صور المحاضر والمستندات أو الصق نصوص الأحكام لاستخلاص الوقائع والثغرات والدفوع القانونية.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gold/45 bg-gold-soft px-3.5 py-2 text-xs font-bold text-navy-900 transition hover:border-gold hover:bg-gold/20"
          >
            <FileUp className="h-3.5 w-3.5 text-gold-dark" />
            <span>تحميل قضية تجريبية</span>
          </button>
          {(hasInput || result) && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink-muted transition hover:border-navy-700 hover:text-navy-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>ملف جديد</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Input Column */}
        <section className="no-print space-y-5 xl:col-span-5">
          <div className="rounded-2xl border border-line bg-surface p-5 shadow-xs">
            {/* Case title */}
            <div className="mb-4">
              <label
                htmlFor="analysis-case-title"
                className="mb-1.5 block text-xs font-bold text-navy-900"
              >
                عنوان أو رقم القضية <span className="font-normal text-ink-muted">(اختياري للأرشفة)</span>
              </label>
              <input
                id="analysis-case-title"
                type="text"
                value={caseTitle}
                onChange={(e) => setCaseTitle(e.target.value)}
                placeholder="مثال: جنحة رقم 4812 لسنة 2025 جنح مدينة نصر"
                className="w-full rounded-xl border border-line bg-canvas/50 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/65 transition focus:border-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/20"
              />
            </div>

            {/* Drag & Drop Upload Zone */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-navy-900">
                رفع ملفات PDF أو صور المستندات
              </label>
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click()
                }}
                className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
                  isDragging
                    ? 'border-gold bg-gold-soft/70'
                    : 'border-line bg-canvas/40 hover:border-gold/70 hover:bg-gold-soft/30'
                }`}
              >
                <span className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-navy-900 text-gold-light">
                  <Upload className="h-5 w-5" />
                </span>
                <p className="text-sm font-bold text-navy-900">
                  اسحب المستندات هنا أو اضغط للاختيار
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  يدعم PDF، صور المستندات (JPG / PNG / WEBP)، وملفات TXT (حتى 6 ملفات)
                </p>
                <input
                  ref={fileInputRef}
                  id="case-file-input"
                  type="file"
                  multiple
                  accept=".pdf,image/png,image/jpeg,image/webp,.txt"
                  className="hidden"
                  onChange={(e) => {
                    handleFilesAdded(e.target.files)
                    e.target.value = ''
                  }}
                />
              </div>

              {/* Attached files list */}
              {files.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {files.map((file) => (
                    <li
                      key={file.id}
                      className="flex items-center gap-3 rounded-xl border border-line bg-parchment/70 px-3 py-2"
                    >
                      {file.previewUrl ? (
                        <img
                          src={file.previewUrl}
                          alt={file.name}
                          className="h-10 w-10 shrink-0 rounded-lg border border-line object-cover"
                        />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-gold-light">
                          {file.mimeType.includes('pdf') ? (
                            <FileText className="h-5 w-5" />
                          ) : (
                            <ImageIcon className="h-5 w-5" />
                          )}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-navy-900">{file.name}</p>
                        <p className="text-[11px] text-ink-muted">
                          {file.mimeType.includes('pdf') ? 'ملف PDF' : 'صورة مستند'} • {formatBytes(file.size)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(file.id)}
                        className="rounded-lg p-1.5 text-ink-muted transition hover:bg-red-50 hover:text-red-700"
                        aria-label={`إزالة ${file.name}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Pasted Text Area */}
            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="case-text-input"
                  className="text-xs font-bold text-navy-900"
                >
                  أو الصق نصوص المحاضر والأحكام مباشرة
                </label>
                {pastedText.length > 0 && (
                  <span className="text-[11px] text-ink-muted tabular-nums">
                    {pastedText.length.toLocaleString('ar-EG')} حرف
                  </span>
                )}
              </div>
              <textarea
                id="case-text-input"
                rows={8}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="الصق هنا نص محضر الشرطة، تحقيقات النيابة، صحيفة الدعوى، العقد، أو منطوق وحيثيات الحكم المراد تحليله..."
                className="w-full resize-y rounded-xl border border-line bg-canvas/50 px-3.5 py-3 text-sm leading-relaxed text-ink placeholder:text-ink-muted/65 transition focus:border-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/20"
              />
            </div>

            {/* Instant Analysis Buttons */}
            <div className="mt-5">
              <p className="mb-2.5 text-xs font-bold text-navy-900">
                أزرار التحليل الفوري
              </p>
              <div className="grid gap-2.5">
                {ANALYSIS_ACTIONS.map((action) => {
                  const Icon = action.icon
                  const isBusy = loadingAction === action.id
                  return (
                    <button
                      key={action.id}
                      id={`analyze-btn-${action.id}`}
                      type="button"
                      disabled={Boolean(loadingAction)}
                      onClick={() => runAnalysis(action.id, action.label)}
                      className={`group flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-right transition ${
                        isBusy
                          ? 'border-gold bg-navy-900 text-white'
                          : 'border-line bg-white text-navy-900 hover:border-navy-800 hover:bg-navy-900 hover:text-white'
                      } disabled:opacity-65`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition ${
                          isBusy
                            ? 'bg-gold text-navy-950'
                            : 'bg-gold-soft text-gold-dark group-hover:bg-gold group-hover:text-navy-950'
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Icon className="h-4 w-4" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold leading-snug">
                          {action.label}
                        </span>
                        <span
                          className={`block text-[11px] leading-snug ${
                            isBusy ? 'text-white/75' : 'text-ink-muted group-hover:text-white/75'
                          }`}
                        >
                          {action.sublabel}
                        </span>
                      </span>
                    </button>
                  )
                })}

                {/* Comprehensive Report button */}
                <button
                  id="analyze-btn-comprehensive"
                  type="button"
                  disabled={Boolean(loadingAction)}
                  onClick={() => runAnalysis('comprehensive', 'التقرير القانوني الشامل')}
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-3 text-sm font-bold text-gold-light shadow-sm transition hover:bg-navy-800 disabled:opacity-65"
                >
                  {loadingAction === 'comprehensive' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  <span>إعداد التقرير القانوني الشامل</span>
                </button>
              </div>
            </div>

            {/* Custom Question */}
            <div className="mt-5 border-t border-line pt-4">
              <label
                htmlFor="custom-analysis-question"
                className="mb-1.5 block text-xs font-bold text-navy-900"
              >
                سؤال مخصص على ملف القضية
              </label>
              <div className="flex gap-2">
                <input
                  id="custom-analysis-question"
                  type="text"
                  value={customQuestion}
                  onChange={(e) => setCustomQuestion(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      runAnalysis('custom', 'إجابة على استفسار بالقضية')
                    }
                  }}
                  placeholder="مثال: هل تحققت شروط قبول الطعن بالاستئناف؟"
                  className="min-w-0 flex-1 rounded-xl border border-line bg-canvas/50 px-3 py-2 text-xs text-ink placeholder:text-ink-muted/65 focus:border-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/20"
                />
                <button
                  type="button"
                  disabled={Boolean(loadingAction)}
                  onClick={() => runAnalysis('custom', 'إجابة على استفسار بالقضية')}
                  className="inline-flex shrink-0 items-center justify-center rounded-xl border border-gold/50 bg-gold-soft px-3.5 py-2 text-xs font-bold text-navy-900 transition hover:bg-gold hover:text-navy-950 disabled:opacity-60"
                  aria-label="إرسال السؤال المخصص"
                >
                  {loadingAction === 'custom' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                {error}
              </div>
            )}
          </div>
        </section>

        {/* Output Folio Column */}
        <section className="xl:col-span-7">
          {loadingAction ? (
            <div className="legal-paper flex min-h-[480px] flex-col items-center justify-center rounded-2xl p-8 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-gold-light shadow-md">
                <Loader2 className="h-7 w-7 animate-spin" />
              </div>
              <h2 className="text-lg font-bold text-navy-900">
                جاري الفحص القانوني للأوراق...
              </h2>
              <p className="mt-2 max-w-md text-sm text-ink-muted animate-pulse-subtle">
                يقوم المستشار بمراجعة الوقائع والمرفقات والتحقق من نصوص القانون المصري ومبادئ محكمة النقض عبر Gemini 2.5 Flash.
              </p>
            </div>
          ) : result ? (
            <div className="legal-paper overflow-hidden rounded-2xl">
              {/* Result Toolbar */}
              <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-line bg-parchment/85 px-5 py-3.5">
                <div className="min-w-0">
                  <span className="inline-block rounded-md bg-navy-900 px-2.5 py-0.5 text-[11px] font-bold text-gold-light">
                    {result.actionLabel}
                  </span>
                  {caseTitle.trim() && (
                    <h2 className="mt-1 truncate text-sm font-bold text-navy-900">
                      {caseTitle.trim()}
                    </h2>
                  )}
                </div>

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
                    <span>حفظ بالأرشيف</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportWord}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 transition hover:border-gold hover:bg-gold-soft/40"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>تصدير Word</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-navy-900 transition hover:border-gold hover:bg-gold-soft/40"
                    title="طباعة التقرير"
                  >
                    <Printer className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Document Body */}
              <div className="p-6 sm:p-8">
                <div className="hidden print-only mb-5 border-b-2 border-navy-900 pb-3 text-center">
                  {settings.officeName && <p className="text-base font-bold">{settings.officeName}</p>}
                  <p className="text-lg font-extrabold">{caseTitle || result.actionLabel}</p>
                </div>

                <LegalMarkdown content={result.text} />

                <GroundingSources
                  sources={result.sources}
                  searchQueries={result.searchQueries}
                />

                {onSendToDrafting && (
                  <div className="no-print mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                    <p className="text-xs text-ink-muted">
                      هل ترغب في تحويل نتائج هذا التحليل مباشرة إلى مذكرة دفاع أو صحيفة؟
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onSendToDrafting({
                          facts: `${caseTitle ? `القضية: ${caseTitle}\n\n` : ''}${result.text.slice(0, 1800)}`,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-bold text-gold-light transition hover:bg-navy-800"
                    >
                      <span>إرسال إلى ورشة الصياغة</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="legal-paper flex min-h-[480px] flex-col items-center justify-center rounded-2xl p-8 text-center">
              <div className="mb-4 h-16 w-16 overflow-hidden rounded-2xl border border-gold/40 bg-navy-900 shadow-md">
                <img src="/emblem.jpg" alt="شعار المستشار" className="h-full w-full object-cover" />
              </div>
              <h2 className="text-lg font-extrabold text-navy-900">
                منصة القراءة والتحليل القضائي جاهزة
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
                قم برفع ملفات الدعوى (PDF أو صور) أو لصق نص المحضر في مساحة الإدخال، ثم اختر أحد أزرار التحليل الفورية للحصول على تقرير موثق بالأسانيد القانونية.
              </p>

              <div className="mt-6 grid w-full max-w-lg grid-cols-1 gap-2.5 text-right sm:grid-cols-3">
                <div className="rounded-xl border border-line bg-parchment/70 p-3">
                  <p className="text-xs font-bold text-navy-900">تلخيص الوقائع</p>
                  <p className="mt-1 text-[11px] text-ink-muted">ترتيب زمني دقيق للأحداث والبينات</p>
                </div>
                <div className="rounded-xl border border-line bg-parchment/70 p-3">
                  <p className="text-xs font-bold text-navy-900">التناقضات والثغرات</p>
                  <p className="mt-1 text-[11px] text-ink-muted">كشف التضارب القولي والعيوب الشكلية</p>
                </div>
                <div className="rounded-xl border border-line bg-parchment/70 p-3">
                  <p className="text-xs font-bold text-navy-900">الدفوع القانونية</p>
                  <p className="mt-1 text-[11px] text-ink-muted">دفوع مرتبة وفق القانون ومبادئ النقض</p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
