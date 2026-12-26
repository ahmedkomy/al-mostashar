import { ExternalLink, Globe } from 'lucide-react'

export default function GroundingSources({ sources = [], searchQueries = [] }) {
  if ((!sources || sources.length === 0) && (!searchQueries || searchQueries.length === 0)) {
    return null
  }

  return (
    <div className="no-print mt-5 rounded-xl border border-gold/30 bg-gold-soft/65 p-4">
      <div className="mb-2.5 flex items-center gap-2 text-xs font-bold text-navy-900">
        <Globe className="h-4 w-4 text-gold-dark" />
        <span>مصادر التحقق عبر بحث Google المباشر</span>
      </div>

      {sources.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {sources.map((src, idx) => (
            <a
              key={`${src.uri}-${idx}`}
              href={src.uri}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-medium text-navy-800 transition hover:border-gold hover:bg-gold-soft/40 hover:text-navy-950"
            >
              <span className="truncate max-w-[260px]">{src.title}</span>
              <ExternalLink className="h-3 w-3 shrink-0 text-gold-dark" />
            </a>
          ))}
        </div>
      )}

      {searchQueries.length > 0 && (
        <p className="mt-2.5 text-[11px] text-ink-muted">
          استعلامات البحث المستخدمة: {searchQueries.join(' • ')}
        </p>
      )}
    </div>
  )
}
