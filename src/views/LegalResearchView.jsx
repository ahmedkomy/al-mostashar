import { useState, useRef, useEffect } from 'react'
import {
  Send,
  Scale,
  Globe,
  Trash2,
  Copy,
  Check,
  BookmarkPlus,
  PenTool,
  Loader2,
  Sparkles,
} from 'lucide-react'
import { askLegalResearcher } from '../services/gemini'
import { RESEARCH_SUGGESTIONS } from '../data/samples'
import LegalMarkdown from '../components/LegalMarkdown'
import GroundingSources from '../components/GroundingSources'
import ApiKeyNotice from '../components/ApiKeyNotice'

export default function LegalResearchView({
  settings,
  onOpenSettings,
  messages,
  onUpdateMessages,
  onSaveToArchive,
  onSendToDrafting,
  onToast,
}) {
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [copiedId, setCopiedId] = useState(null)
  const endRef = useRef(null)

  const hasApiKey = Boolean(settings.apiKey?.trim())

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length, isLoading])

  const sendQuestion = async (questionText) => {
    const q = (questionText ?? input).trim()
    if (!q || isLoading) return

    if (!hasApiKey) {
      onToast?.('يرجى إدخال مفتاح Gemini API في صفحة الإعدادات أولاً', 'error')
      return
    }

    const userMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: q,
      createdAt: new Date().toISOString(),
    }

    const nextMessages = [...messages, userMessage]
    onUpdateMessages(nextMessages)
    setInput('')
    setIsLoading(true)

    try {
      const response = await askLegalResearcher({
        apiKey: settings.apiKey,
        useGrounding: settings.useGrounding,
        systemInstruction: settings.systemInstruction,
        history: messages,
        question: q,
      })

      const assistantMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: response.text,
        sources: response.sources || [],
        searchQueries: response.searchQueries || [],
        createdAt: new Date().toISOString(),
      }
      onUpdateMessages([...nextMessages, assistantMessage])
    } catch (err) {
      const errorMessage = {
        id: `e-${Date.now()}`,
        role: 'model',
        isError: true,
        text: err.message || 'تعذر الاتصال بخدمة البحث القانوني. يرجى المحاولة مجدداً.',
        createdAt: new Date().toISOString(),
      }
      onUpdateMessages([...nextMessages, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleCopy = async (msg) => {
    try {
      await navigator.clipboard.writeText(msg.text)
      setCopiedId(msg.id)
      onToast?.('تم نسخ الإجابة القانونية')
      setTimeout(() => setCopiedId(null), 1800)
    } catch {
      onToast?.('تعذر النسخ التلقائي', 'error')
    }
  }

  const handleSaveMessage = (msg, idx) => {
    const prevUser = [...messages.slice(0, idx)].reverse().find((m) => m.role === 'user')
    onSaveToArchive?.({
      kind: 'research',
      kindLabel: 'بحث واستشارة قانونية',
      title: prevUser?.text?.slice(0, 90) || 'استشارة قانونية مصرية',
      content: prevUser ? `### السؤال القانوني\n${prevUser.text}\n\n---\n\n${msg.text}` : msg.text,
      sources: msg.sources || [],
    })
  }

  const handleClearChat = () => {
    onUpdateMessages([])
    onToast?.('تم بدء جلسة بحث قانوني جديدة')
  }

  return (
    <div className="flex h-[calc(100dvh-6.5rem)] min-h-[560px] flex-col animate-fade-in lg:h-[calc(100dvh-4rem)]">
      {!hasApiKey && <ApiKeyNotice onOpenSettings={onOpenSettings} />}

      {/* Header */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-gold-dark">القسم الثالث • التشريعات وأحكام النقض</p>
          <h1 className="mt-1 text-2xl font-extrabold text-navy-900 sm:text-[1.7rem]">
            الباحث القانوني الذكي
          </h1>
          <p className="mt-0.5 text-sm text-ink-muted">
            استشر وابحث في نصوص القوانين المصرية ومبادئ محكمة النقض بتوثيق فوري.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              settings.useGrounding
                ? 'border-gold/45 bg-gold-soft text-navy-900'
                : 'border-line bg-white text-ink-muted'
            }`}
          >
            <Globe className="h-3.5 w-3.5 text-gold-dark" />
            <span>
              {settings.useGrounding ? 'Google Search Grounding مفعّل' : 'البحث المباشر متوقف'}
            </span>
          </span>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClearChat}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink-muted transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>محادثة جديدة</span>
            </button>
          )}
        </div>
      </div>

      {/* Chat Container */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xs">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center py-6 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-gold-light shadow-md">
                <Scale className="h-7 w-7" />
              </div>
              <h2 className="text-xl font-extrabold text-navy-900">
                مرحباً بك في غرفة البحث والاستشارات القانونية
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                اسأل عن أي نص تشريعي مصري، مبدأ لمحكمة النقض، مواعيد إجرائية، أو تكييف قانوني لواقعة. يلتزم المستشار بعدم اختلاق أي مادة أو رقم طعن غير مؤكد.
              </p>

              <div className="mt-6 grid w-full gap-2.5 sm:grid-cols-2">
                {RESEARCH_SUGGESTIONS.map((suggestion, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => sendQuestion(suggestion)}
                    className="group flex items-start gap-2.5 rounded-xl border border-line bg-parchment/60 p-3.5 text-right text-xs font-semibold leading-relaxed text-navy-900 transition hover:border-gold hover:bg-gold-soft/60"
                  >
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-dark" />
                    <span>{suggestion}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) =>
              msg.role === 'user' ? (
                <div key={msg.id} className="flex justify-start">
                  <div className="max-w-[88%] rounded-2xl rounded-tr-sm bg-navy-900 px-4 py-3 text-sm leading-relaxed text-white shadow-sm sm:max-w-[75%]">
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  </div>
                </div>
              ) : (
                <div key={msg.id} className="flex justify-end">
                  <div
                    className={`w-full max-w-[96%] rounded-2xl rounded-tl-sm border p-5 sm:max-w-[88%] ${
                      msg.isError
                        ? 'border-red-200 bg-red-50 text-red-900'
                        : 'border-line bg-parchment/45 text-ink'
                    }`}
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-line/80 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-navy-900 text-gold-light">
                          <Scale className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-xs font-bold text-navy-900">
                          المستشار القانوني
                        </span>
                      </div>

                      {!msg.isError && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleCopy(msg)}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-ink-muted transition hover:bg-white hover:text-navy-900"
                            title="نسخ الإجابة"
                          >
                            {copiedId === msg.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            <span>نسخ</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveMessage(msg, idx)}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-ink-muted transition hover:bg-white hover:text-navy-900"
                            title="حفظ في الأرشيف"
                          >
                            <BookmarkPlus className="h-3.5 w-3.5 text-gold-dark" />
                            <span>حفظ</span>
                          </button>
                          {onSendToDrafting && (
                            <button
                              type="button"
                              onClick={() => onSendToDrafting({ facts: msg.text.slice(0, 1800) })}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-ink-muted transition hover:bg-white hover:text-navy-900"
                              title="استخدام في ورشة الصياغة"
                            >
                              <PenTool className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">للصياغة</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {msg.isError ? (
                      <p className="text-sm font-medium leading-relaxed">{msg.text}</p>
                    ) : (
                      <>
                        <LegalMarkdown content={msg.text} />
                        <GroundingSources
                          sources={msg.sources}
                          searchQueries={msg.searchQueries}
                        />
                      </>
                    )}
                  </div>
                </div>
              )
            )
          )}

          {isLoading && (
            <div className="flex justify-end">
              <div className="inline-flex items-center gap-3 rounded-2xl border border-gold/30 bg-gold-soft/60 px-4 py-3 text-sm font-semibold text-navy-900">
                <Loader2 className="h-4 w-4 animate-spin text-gold-dark" />
                <span>جاري البحث في التشريعات المصرية ومبادئ محكمة النقض...</span>
              </div>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Input Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            sendQuestion()
          }}
          className="border-t border-line bg-canvas/55 p-3 sm:p-4"
        >
          <div className="flex items-end gap-2.5">
            <textarea
              id="research-chat-input"
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  sendQuestion()
                }
              }}
              placeholder="اكتب سؤالك القانوني أو رقم المادة أو المبدأ المراد البحث عنه... (Enter للإرسال)"
              className="min-h-[48px] max-h-36 flex-1 resize-none rounded-xl border border-line bg-white px-4 py-3 text-sm leading-relaxed text-ink placeholder:text-ink-muted/65 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"
            />
            <button
              id="research-send-btn"
              type="submit"
              disabled={isLoading || !input.trim()}
              className="flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 text-sm font-bold text-gold-light transition hover:bg-navy-800 disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">إرسال</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
