export function KpiCard({ label, value, subtitle }) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6 hover:shadow-md transition-shadow">
      <div className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">{label}</div>
      <div className="text-3xl font-bold text-gray-900 dark:text-white">{value}</div>
      {subtitle && (
        <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">{subtitle}</div>
      )}
    </div>
  )
}
