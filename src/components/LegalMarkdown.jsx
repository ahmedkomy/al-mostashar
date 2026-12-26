import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

export default function LegalMarkdown({ content, className = '' }) {
  return (
    <div className={`legal-prose ${className}`} dir="rtl">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ ...props }) => (
            <a
              {...props}
              target="_blank"
              rel="noopener noreferrer"
              className="text-navy-700 underline decoration-gold underline-offset-4 hover:text-gold-dark"
            />
          ),
        }}
      >
        {content || ''}
      </ReactMarkdown>
    </div>
  )
}
