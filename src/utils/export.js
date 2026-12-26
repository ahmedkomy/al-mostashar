function escapeHtml(text) {
  return String(text || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

/**
 * Simple markdown-to-HTML converter tailored for formal RTL Word (.doc) export.
 */
function markdownToSimpleHtml(markdown) {
  const lines = String(markdown || '').split('\n')
  const out = []
  let inList = false
  let listTag = 'ul'

  const closeList = () => {
    if (inList) {
      out.push(`</${listTag}>`)
      inList = false
    }
  }

  const inlineFormat = (str) =>
    escapeHtml(str)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) {
      closeList()
      out.push('<p style="margin:6pt 0;">&nbsp;</p>')
      continue
    }

    if (/^---+$/.test(line)) {
      closeList()
      out.push('<hr style="border:none;border-top:1px solid #C5A059;margin:12pt 0;" />')
      continue
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/)
    if (headingMatch) {
      closeList()
      const level = headingMatch[1].length
      const content = inlineFormat(headingMatch[2])
      const styles = {
        1: 'font-size:16pt;color:#0B162C;border-bottom:1.5pt solid #C5A059;padding-bottom:4pt;margin:14pt 0 8pt;',
        2: 'font-size:14pt;color:#0B162C;border-right:3pt solid #C5A059;padding-right:8pt;margin:12pt 0 6pt;',
        3: 'font-size:12.5pt;color:#1A3158;margin:10pt 0 5pt;',
        4: 'font-size:11.5pt;color:#1A3158;margin:8pt 0 4pt;',
      }
      out.push(`<h${level} style="${styles[level]}">${content}</h${level}>`)
      continue
    }

    const ulMatch = line.match(/^[-*•]\s+(.+)$/)
    if (ulMatch) {
      if (!inList || listTag !== 'ul') {
        closeList()
        out.push('<ul style="margin:6pt 18pt 6pt 0;">')
        inList = true
        listTag = 'ul'
      }
      out.push(`<li style="margin-bottom:4pt;">${inlineFormat(ulMatch[1])}</li>`)
      continue
    }

    const olMatch = line.match(/^\d+[.)]\s+(.+)$/)
    if (olMatch) {
      if (!inList || listTag !== 'ol') {
        closeList()
        out.push('<ol style="margin:6pt 18pt 6pt 0;">')
        inList = true
        listTag = 'ol'
      }
      out.push(`<li style="margin-bottom:4pt;">${inlineFormat(olMatch[1])}</li>`)
      continue
    }

    if (line.startsWith('>')) {
      closeList()
      out.push(
        `<blockquote style="border-right:3pt solid #C5A059;background:#FAF8F3;padding:8pt 12pt;margin:8pt 0;">${inlineFormat(line.replace(/^>\s*/, ''))}</blockquote>`
      )
      continue
    }

    closeList()
    out.push(`<p style="margin:0 0 8pt;text-align:justify;">${inlineFormat(line)}</p>`)
  }

  closeList()
  return out.join('\n')
}

export function exportAsWordDoc({
  title = 'محرر قانوني',
  content = '',
  officeInfo = {},
  metaLine = '',
}) {
  const safeTitle = escapeHtml(title)
  const headerLines = []
  if (officeInfo.officeName) headerLines.push(`<strong>${escapeHtml(officeInfo.officeName)}</strong>`)
  if (officeInfo.lawyerName) {
    headerLines.push(
      `${escapeHtml(officeInfo.lawyerName)}${officeInfo.barNumber ? ` — رقم القيد: ${escapeHtml(officeInfo.barNumber)}` : ''}`
    )
  }

  const headerHtml =
    headerLines.length > 0
      ? `<div style="border-bottom:2pt solid #0B162C;padding-bottom:8pt;margin-bottom:14pt;text-align:center;color:#0B162C;">
           ${headerLines.map((l) => `<div style="font-size:12pt;margin-bottom:2pt;">${l}</div>`).join('')}
           ${officeInfo.officeCity ? `<div style="font-size:10pt;color:#526071;">${escapeHtml(officeInfo.officeCity)}</div>` : ''}
         </div>`
      : ''

  const metaHtml = metaLine
    ? `<p style="font-size:10.5pt;color:#526071;text-align:center;margin:0 0 12pt;">${escapeHtml(metaLine)}</p>`
    : ''

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40"
      dir="rtl" lang="ar">
<head>
  <meta charset="utf-8" />
  <title>${safeTitle}</title>
  <style>
    @page { size: A4; margin: 2.2cm 2cm; }
    body {
      direction: rtl;
      text-align: right;
      font-family: 'Traditional Arabic', 'Amiri', 'Arial', serif;
      font-size: 14pt;
      line-height: 1.8;
      color: #111827;
    }
  </style>
</head>
<body>
  ${headerHtml}
  <h1 style="text-align:center;color:#0B162C;font-size:18pt;margin:0 0 6pt;">${safeTitle}</h1>
  ${metaHtml}
  <hr style="border:none;border-top:1pt solid #C5A059;margin:0 0 16pt;" />
  ${markdownToSimpleHtml(content)}
</body>
</html>`

  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const fileName = `${title.replace(/[\\/:*?"<>|]/g, '_').slice(0, 60)}.doc`
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function exportAsTextFile({ title = 'مستند قانوني', content = '' }) {
  const blob = new Blob(['\ufeff', content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const fileName = `${title.replace(/[\\/:*?"<>|]/g, '_').slice(0, 60)}.txt`
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function exportJsonBackup(items) {
  const payload = {
    app: 'المستشار القانوني الذكي',
    exportedAt: new Date().toISOString(),
    version: 1,
    items,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `al-mostashar-archive-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
