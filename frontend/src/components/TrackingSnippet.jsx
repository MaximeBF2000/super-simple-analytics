import { useState } from 'react'

export function TrackingSnippet({ trackingId, baseUrl = 'http://localhost:4000' }) {
  const [copied, setCopied] = useState(false)
  const snippet = `<script src="${baseUrl}/tracker.js" data-tracking-id="${trackingId}" defer></script>`

  const handleCopy = () => {
    navigator.clipboard.writeText(snippet)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-5 border border-blue-100">
      <div className="flex items-center justify-between mb-3">
        <label className="text-sm font-semibold text-gray-900">
          Snippet de tracking
        </label>
        <button
          onClick={handleCopy}
          className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-sm"
        >
          {copied ? '✓ Copié' : 'Copier'}
        </button>
      </div>
      <code className="block text-xs bg-white p-4 rounded-lg border border-blue-200 font-mono text-gray-800 break-all shadow-sm">
        {snippet}
      </code>
      <p className="mt-3 text-xs text-gray-600">
        Ajoutez ce script avant la balise &lt;/body&gt; de votre site web
      </p>
    </div>
  )
}
