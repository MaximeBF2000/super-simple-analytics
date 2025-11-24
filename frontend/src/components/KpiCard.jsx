export function KpiCard({ label, value, subtitle }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="text-sm font-medium text-gray-600 mb-2">{label}</div>
      <div className="text-3xl font-bold text-gray-900">{value}</div>
      {subtitle && (
        <div className="mt-2 text-sm text-gray-500">{subtitle}</div>
      )}
    </div>
  )
}
