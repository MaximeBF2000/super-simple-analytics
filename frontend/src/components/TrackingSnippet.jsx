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
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-5 border border-blue-100 dark:border-blue-900/30">
      <div className="flex items-center justify-between mb-3">
        <label className="text-sm font-semibold text-gray-900 dark:text-white">
          Tracking Snippet
        </label>
        <button
          onClick={handleCopy}
          className="px-4 py-2 text-sm bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors font-medium shadow-sm"
        >
          {copied ? '✓ Copied' : 'Copy'}
        </button>
      </div>
      <code className="block text-xs bg-white dark:bg-gray-800 p-4 rounded-lg border border-blue-200 dark:border-blue-900/30 font-mono text-gray-800 dark:text-gray-200 break-all shadow-sm">
        {snippet}
      </code>
      <p className="mt-3 text-xs text-gray-600 dark:text-gray-400">
        Add this script before the &lt;/body&gt; tag of your website
      </p>
    </div>
  )
}
