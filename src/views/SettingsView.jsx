import { useState } from 'react'
import {
  KeyRound,
  Eye,
  EyeOff,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Globe,
  ShieldCheck,
  Building2,
  RotateCcw,
  Trash2,
  ExternalLink,
  HardDrive,
} from 'lucide-react'
import {
  GEMINI_MODEL,
  DEFAULT_SYSTEM_INSTRUCTION,
  testGeminiConnection,
} from '../services/gemini'
import { estimateStorageBytes, formatBytes } from '../services/storage'

export default function SettingsView({
  settings,
  onSaveSettings,
  onClearArchive,
  archiveCount,
  onToast,
}) {
  const [apiKey, setApiKey] = useState(settings.apiKey || '')
  const [showKey, setShowKey] = useState(false)
  const [useGrounding, setUseGrounding] = useState(settings.useGrounding ?? true)
  const [systemInstruction, setSystemInstruction] = useState(
    settings.systemInstruction || DEFAULT_SYSTEM_INSTRUCTION
  )
  const [officeName, setOfficeName] = useState(settings.officeName || '')
  const [lawyerName, setLawyerName] = useState(settings.lawyerName || '')
  const [barNumber, setBarNumber] = useState(settings.barNumber || '')
  const [officeCity, setOfficeCity] = useState(settings.officeCity || 'القاهرة')

  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState(null) // { ok: boolean, message: string }
  const [confirmClearArchive, setConfirmClearArchive] = useState(false)

  const storageBytes = estimateStorageBytes()

  const handleSave = (e) => {
    e?.preventDefault()
    onSaveSettings({
      apiKey: apiKey.trim(),
      useGrounding,
      systemInstruction: systemInstruction.trim() || DEFAULT_SYSTEM_INSTRUCTION,
      officeName: officeName.trim(),
      lawyerName: lawyerName.trim(),
      barNumber: barNumber.trim(),
      officeCity: officeCity.trim(),
    })
    onToast?.('تم حفظ الإعدادات محلياً في المتصفح بنجاح')
  }

  const handleTest = async () => {
    setTestResult(null)
    if (!apiKey.trim()) {
      setTestResult({ ok: false, message: 'يرجى إدخال مفتاح Gemini API أولاً قبل اختبار الاتصال.' })
      return
    }
    setTesting(true)
    try {
      const res = await testGeminiConnection(apiKey.trim(), useGrounding)
      // Automatically persist a validated key
      onSaveSettings({
        ...settings,
        apiKey: apiKey.trim(),
        useGrounding,
        systemInstruction: systemInstruction.trim() || DEFAULT_SYSTEM_INSTRUCTION,
      })
      setTestResult({
        ok: true,
        message: `نجح الاتصال بنموذج ${GEMINI_MODEL}! استجابة التحقق: «${res.text.slice(0, 140)}»`,
      })
      onToast?.('تم التحقق من المفتاح وحفظه بنجاح')
    } catch (err) {
      setTestResult({
        ok: false,
        message: err.message || 'فشل الاتصال بنموذج Gemini. يرجى التحقق من المفتاح.',
      })
    } finally {
      setTesting(false)
    }
  }

  const handleClearKey = () => {
    setApiKey('')
    setTestResult(null)
    onSaveSettings({
      ...settings,
      apiKey: '',
    })
    onToast?.('تم مسح مفتاح Gemini API من المتصفح')
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-gold-dark">القسم الخامس • التهيئة والأمان</p>
          <h1 className="mt-1 text-2xl font-extrabold text-navy-900 sm:text-[1.7rem]">
            الإعدادات والربط الذكي
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            أدخل مفتاح Gemini API لتفعيل كافة أقسام المنصة على نموذج{' '}
            <span className="font-semibold text-navy-800">{GEMINI_MODEL}</span>{' '}
            مع ميزة البحث المباشر في القوانين ومبادئ النقض.
          </p>
        </div>

        <button
          id="settings-save-top-btn"
          type="submit"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-bold text-gold-light shadow-sm transition hover:bg-navy-800"
        >
          <Save className="h-4 w-4" />
          <span>حفظ الإعدادات</span>
        </button>
      </div>

      {/* Gemini API Card */}
      <section className="rounded-2xl border border-line bg-surface p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-gold-light">
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-navy-900">
                ربط مفتاح Gemini API
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                يُحفظ المفتاح داخل متصفحك فقط (<span className="font-mono">LocalStorage</span>) ولا يُرسل إلى أي خادم وسيط.
              </p>
            </div>
          </div>

          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-gold/45 bg-gold-soft px-3 py-1.5 text-xs font-bold text-navy-900 transition hover:bg-gold/20"
          >
            <span>الحصول على مفتاح من Google AI Studio</span>
            <ExternalLink className="h-3.5 w-3.5 text-gold-dark" />
          </a>
        </div>

        <div>
          <label
            htmlFor="gemini-api-key-input"
            className="mb-1.5 block text-xs font-bold text-navy-900"
          >
            مفتاح Gemini API Key
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <input
                id="gemini-api-key-input"
                type={showKey ? 'text' : 'password'}
                dir="ltr"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIzaSy..."
                autoComplete="off"
                className="w-full rounded-xl border border-line bg-canvas/50 py-2.5 pr-4 pl-11 font-mono text-sm text-ink placeholder:text-ink-muted/60 focus:border-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/20"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted transition hover:text-navy-900"
                aria-label={showKey ? 'إخفاء المفتاح' : 'إظهار المفتاح'}
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <button
              id="test-api-connection-btn"
              type="button"
              disabled={testing}
              onClick={handleTest}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-gold/55 bg-gold-soft px-4 py-2.5 text-xs font-bold text-navy-900 transition hover:bg-gold hover:text-navy-950 disabled:opacity-60"
            >
              {testing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              <span>اختبار الاتصال</span>
            </button>

            {apiKey && (
              <button
                type="button"
                onClick={handleClearKey}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2.5 text-xs font-semibold text-red-700 transition hover:border-red-300 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>مسح</span>
              </button>
            )}
          </div>
        </div>

        {testResult && (
          <div
            className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium leading-relaxed ${
              testResult.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-900'
            }`}
          >
            {testResult.ok ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
            )}
            <span>{testResult.message}</span>
          </div>
        )}

        {/* Model & Grounding Toggle */}
        <div className="grid gap-4 pt-1 md:grid-cols-2">
          <div className="flex items-start gap-3 rounded-xl border border-line bg-parchment/60 p-4">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-gold-light text-xs font-bold">
              AI
            </span>
            <div>
              <p className="text-xs font-bold text-navy-900">النموذج النشط</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-navy-800" dir="ltr">
                {GEMINI_MODEL}
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">
                يدعم قراءة ملفات PDF وصور المحاضر الممسوحة ضوئياً والتحليل القانوني العميق.
              </p>
            </div>
          </div>

          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-line bg-parchment/60 p-4 transition hover:border-gold/60">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gold-soft text-gold-dark">
                <Globe className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-navy-900">
                  تفعيل البحث المباشر (Google Search Grounding)
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
                  يتحقق من أحدث النصوص التشريعية المصرية ومبادئ محكمة النقض ويوثّق المصادر.
                </p>
              </div>
            </div>

            <input
              id="toggle-grounding"
              type="checkbox"
              checked={useGrounding}
              onChange={(e) => setUseGrounding(e.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-[#0B162C]"
            />
          </label>
        </div>
      </section>

      {/* Office Branding Card */}
      <section className="rounded-2xl border border-line bg-surface p-6 shadow-xs space-y-4">
        <div className="flex items-start gap-3 border-b border-line pb-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold-dark">
            <Building2 className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-extrabold text-navy-900">
              بيانات مكتب المحاماة (للترويسة والتصدير)
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              تُدرج تلقائياً في أعلى المذكرات والتقارير عند الطباعة أو التصدير بصيغة Word.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-navy-900">اسم المكتب</label>
            <input
              type="text"
              value={officeName}
              onChange={(e) => setOfficeName(e.target.value)}
              placeholder="مثال: مكتب المستشار للمحاماة والاستشارات القانونية"
              className="w-full rounded-xl border border-line bg-canvas/50 px-3.5 py-2.5 text-sm focus:border-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/20"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-navy-900">اسم المحامي / المستشار</label>
            <input
              type="text"
              value={lawyerName}
              onChange={(e) => setLawyerName(e.target.value)}
              placeholder="مثال: أ. محمد عبد الله"
              className="w-full rounded-xl border border-line bg-canvas/50 px-3.5 py-2.5 text-sm focus:border-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/20"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-navy-900">رقم القيد بنقابة المحامين</label>
            <input
              type="text"
              value={barNumber}
              onChange={(e) => setBarNumber(e.target.value)}
              placeholder="اختياري — مثال: نقض / استئناف"
              className="w-full rounded-xl border border-line bg-canvas/50 px-3.5 py-2.5 text-sm focus:border-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/20"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-navy-900">المدينة / المحافظة</label>
            <input
              type="text"
              value={officeCity}
              onChange={(e) => setOfficeCity(e.target.value)}
              placeholder="القاهرة"
              className="w-full rounded-xl border border-line bg-canvas/50 px-3.5 py-2.5 text-sm focus:border-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/20"
            />
          </div>
        </div>
      </section>

      {/* AI Persona / System Instruction */}
      <section className="rounded-2xl border border-line bg-surface p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
          <div>
            <h2 className="text-base font-extrabold text-navy-900">
              التعليمات القضائية للذكاء الاصطناعي (System Prompt)
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              تُرسل هذه التعليمات مع كل طلب لضمان الالتزام بالصياغة القضائية المصرية وعدم تأليف أي رقم طعن أو مادة.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSystemInstruction(DEFAULT_SYSTEM_INSTRUCTION)
              onToast?.('تم استعادة التعليمات القضائية الافتراضية')
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink-muted transition hover:border-gold hover:text-navy-900"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>استعادة الافتراضي</span>
          </button>
        </div>

        <textarea
          rows={6}
          value={systemInstruction}
          onChange={(e) => setSystemInstruction(e.target.value)}
          className="w-full resize-y rounded-xl border border-line bg-parchment/50 p-4 text-sm leading-relaxed text-navy-900 focus:border-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/20"
        />
      </section>

      {/* Storage & Save Footer */}
      <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-canvas text-navy-800">
            <HardDrive className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-bold text-navy-900">
              استخدام التخزين المحلي: {formatBytes(storageBytes)}
            </p>
            <p className="text-[11px] text-ink-muted">
              عدد السجلات في الأرشيف: {archiveCount.toLocaleString('ar-EG')} سجل
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {confirmClearArchive ? (
            <>
              <button
                type="button"
                onClick={() => {
                  onClearArchive?.()
                  setConfirmClearArchive(false)
                }}
                className="rounded-lg bg-red-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-800"
              >
                تأكيد تفريغ الأرشيف
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearArchive(false)}
                className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink-muted"
              >
                إلغاء
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={archiveCount === 0}
              onClick={() => setConfirmClearArchive(true)}
              className="rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-semibold text-red-700 transition hover:border-red-300 hover:bg-red-50 disabled:opacity-45"
            >
              تفريغ الأرشيف المحلي
            </button>
          )}

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-2 text-xs font-bold text-gold-light transition hover:bg-navy-800"
          >
            <Save className="h-4 w-4" />
            <span>حفظ التغييرات</span>
          </button>
        </div>
      </section>
    </form>
  )
}
