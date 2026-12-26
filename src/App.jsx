import { useState, useCallback, useEffect } from 'react'
import { Menu, Globe, KeyRound } from 'lucide-react'
import Sidebar from './components/Sidebar'
import { NAV_ITEMS } from './data/navigation'
import Toast from './components/Toast'
import CaseAnalysisView from './views/CaseAnalysisView'
import DraftingWorkshopView from './views/DraftingWorkshopView'
import LegalResearchView from './views/LegalResearchView'
import CaseArchiveView from './views/CaseArchiveView'
import SettingsView from './views/SettingsView'
import {
  loadSettings,
  saveSettings,
  loadArchive,
  saveArchive,
  loadResearchChat,
  saveResearchChat,
} from './services/storage'
import { INITIAL_ARCHIVE_SEED } from './data/samples'

export default function App() {
  const [activeTab, setActiveTab] = useState('analysis')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const [settings, setSettings] = useState(() => loadSettings())
  const [archive, setArchive] = useState(() => loadArchive(INITIAL_ARCHIVE_SEED))
  const [researchMessages, setResearchMessages] = useState(() => loadResearchChat())

  const [draftPrefill, setDraftPrefill] = useState(null)
  const [draftKey, setDraftKey] = useState(0)
  const [analysisInitialResult, setAnalysisInitialResult] = useState(null)
  const [analysisKey, setAnalysisKey] = useState(0)
  const [toast, setToast] = useState(null)

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() })
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(timer)
  }, [toast])

  const handleSaveSettings = useCallback((nextSettings) => {
    setSettings(nextSettings)
    saveSettings(nextSettings)
  }, [])

  const handleSaveToArchive = useCallback(
    (entry) => {
      const record = {
        id: `arc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
        ...entry,
      }
      setArchive((prev) => {
        const next = [record, ...prev]
        saveArchive(next)
        return next
      })
      showToast('تم حفظ السجل في الأرشيف المحلي بنجاح')
    },
    [showToast]
  )

  const handleDeleteArchiveItem = useCallback(
    (id) => {
      setArchive((prev) => {
        const next = prev.filter((item) => item.id !== id)
        saveArchive(next)
        return next
      })
      showToast('تم حذف السجل من الأرشيف')
    },
    [showToast]
  )

  const handleClearArchive = useCallback(() => {
    setArchive([])
    saveArchive([])
    showToast('تم تفريغ الأرشيف المحلي')
  }, [showToast])

  const handleImportArchive = useCallback(
    (incomingItems) => {
      const valid = incomingItems
        .filter((x) => x && typeof x === 'object' && (x.title || x.content))
        .map((x) => ({
          id: x.id || `imp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          kind: x.kind || 'analysis',
          kindLabel: x.kindLabel || 'سجل مستورد',
          title: x.title || 'مستند مستورد',
          content: x.content || '',
          createdAt: x.createdAt || new Date().toISOString(),
          sources: Array.isArray(x.sources) ? x.sources : [],
          clientCapacity: x.clientCapacity || '',
          courtName: x.courtName || '',
          caseNumber: x.caseNumber || '',
        }))

      if (valid.length === 0) {
        showToast('لم يتم العثور على سجلات صالحة للاستيراد', 'error')
        return
      }

      setArchive((prev) => {
        const existingIds = new Set(prev.map((i) => i.id))
        const fresh = valid.filter((i) => !existingIds.has(i.id))
        const next = [...fresh, ...prev]
        saveArchive(next)
        showToast(`تم استيراد ${fresh.length} سجل إلى الأرشيف المحلي`)
        return next
      })
    },
    [showToast]
  )

  const handleUpdateResearchMessages = useCallback((nextMessages) => {
    setResearchMessages(nextMessages)
    saveResearchChat(nextMessages)
  }, [])

  const handleSendToDrafting = useCallback((payload) => {
    setDraftPrefill(payload)
    setDraftKey((k) => k + 1)
    setActiveTab('drafting')
  }, [])

  const handleOpenArchiveItem = useCallback((item) => {
    if (item.kind === 'draft') {
      setDraftPrefill({
        draftText: item.content,
        title: item.title,
        kindLabel: item.kindLabel,
        clientCapacity: item.clientCapacity,
        courtName: item.courtName,
        caseNumber: item.caseNumber,
        sources: item.sources || [],
      })
      setDraftKey((k) => k + 1)
      setActiveTab('drafting')
    } else if (item.kind === 'analysis') {
      setAnalysisInitialResult(item)
      setAnalysisKey((k) => k + 1)
      setActiveTab('analysis')
    }
  }, [])

  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab) || NAV_ITEMS[0]
  const hasApiKey = Boolean(settings.apiKey?.trim())

  return (
    <div className="flex min-h-dvh bg-canvas text-ink">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        archiveCount={archive.length}
        hasApiKey={hasApiKey}
        useGrounding={settings.useGrounding}
        officeName={settings.officeName}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile & Tablet Top Header */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-line bg-surface/95 px-4 py-3 backdrop-blur-sm lg:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              id="mobile-menu-btn"
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-navy-900 transition hover:border-gold"
              aria-label="فتح القائمة الجانبية"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-navy-900">
                {currentNav.label}
              </p>
              <p className="truncate text-[11px] text-ink-muted">المستشار القانوني الذكي</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold ${
              hasApiKey
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-gold/50 bg-gold-soft text-navy-900'
            }`}
          >
            {hasApiKey ? (
              <>
                <Globe className="h-3.5 w-3.5" />
                <span>متصل</span>
              </>
            ) : (
              <>
                <KeyRound className="h-3.5 w-3.5 text-gold-dark" />
                <span>API</span>
              </>
            )}
          </button>
        </header>

        {/* Main Content Workspace */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {activeTab === 'analysis' && (
            <CaseAnalysisView
              key={analysisKey}
              settings={settings}
              onOpenSettings={() => setActiveTab('settings')}
              onSaveToArchive={handleSaveToArchive}
              onSendToDrafting={handleSendToDrafting}
              onToast={showToast}
              initialResult={analysisInitialResult}
              onClearInitialResult={() => setAnalysisInitialResult(null)}
            />
          )}

          {activeTab === 'drafting' && (
            <DraftingWorkshopView
              key={draftKey}
              settings={settings}
              onOpenSettings={() => setActiveTab('settings')}
              onSaveToArchive={handleSaveToArchive}
              onToast={showToast}
              prefill={draftPrefill}
            />
          )}

          {activeTab === 'research' && (
            <LegalResearchView
              settings={settings}
              onOpenSettings={() => setActiveTab('settings')}
              messages={researchMessages}
              onUpdateMessages={handleUpdateResearchMessages}
              onSaveToArchive={handleSaveToArchive}
              onSendToDrafting={handleSendToDrafting}
              onToast={showToast}
            />
          )}

          {activeTab === 'archive' && (
            <CaseArchiveView
              items={archive}
              settings={settings}
              onDelete={handleDeleteArchiveItem}
              onImportItems={handleImportArchive}
              onOpenInModule={handleOpenArchiveItem}
              onToast={showToast}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              onSaveSettings={handleSaveSettings}
              onClearArchive={handleClearArchive}
              archiveCount={archive.length}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}
