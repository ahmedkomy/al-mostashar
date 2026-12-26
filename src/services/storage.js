import { DEFAULT_SYSTEM_INSTRUCTION } from './gemini'

const KEYS = {
  SETTINGS: 'al_mostashar_settings_v1',
  ARCHIVE: 'al_mostashar_archive_v1',
  RESEARCH_CHAT: 'al_mostashar_research_chat_v1',
}

export const DEFAULT_SETTINGS = {
  apiKey: '',
  useGrounding: true,
  systemInstruction: DEFAULT_SYSTEM_INSTRUCTION,
  officeName: '',
  lawyerName: '',
  barNumber: '',
  officeCity: 'القاهرة',
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const parsed = JSON.parse(raw)
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      systemInstruction: parsed.systemInstruction?.trim()
        ? parsed.systemInstruction
        : DEFAULT_SYSTEM_INSTRUCTION,
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(settings) {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings))
}

export function loadArchive(initialSeed = []) {
  try {
    const raw = localStorage.getItem(KEYS.ARCHIVE)
    if (raw === null) {
      if (initialSeed.length > 0) {
        localStorage.setItem(KEYS.ARCHIVE, JSON.stringify(initialSeed))
        return [...initialSeed]
      }
      return []
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveArchive(items) {
  localStorage.setItem(KEYS.ARCHIVE, JSON.stringify(items))
}

export function loadResearchChat() {
  try {
    const raw = localStorage.getItem(KEYS.RESEARCH_CHAT)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveResearchChat(messages) {
  try {
    // Keep last 40 messages to keep localStorage lightweight
    localStorage.setItem(KEYS.RESEARCH_CHAT, JSON.stringify(messages.slice(-40)))
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function estimateStorageBytes() {
  let total = 0
  for (const key of Object.values(KEYS)) {
    const val = localStorage.getItem(key)
    if (val) total += val.length * 2 // UTF-16 approximation
  }
  return total
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} بايت`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} ك.ب`
  return `${(bytes / (1024 * 1024)).toFixed(2)} م.ب`
}

export function formatArabicDate(iso) {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return iso || ''
  }
}
