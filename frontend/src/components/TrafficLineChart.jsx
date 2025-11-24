import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

export function TrafficLineChart({ data }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-400 dark:text-gray-500">
        No data available
      </div>
    )
  }

  // Détecter si les données sont par heure ou par jour
  // Le format par heure est "YYYY-MM-DD HH:MM:SS", par jour c'est "YYYY-MM-DD"
  const isHourly = data.length > 0 && data[0].date.includes(' ') && data[0].date.split(' ')[1]
  
  // Debug: log les données pour vérifier le format
  if (process.env.NODE_ENV === 'development') {
    console.log('[TrafficLineChart] Data:', data, 'isHourly:', isHourly)
  }

  // Formater les dates pour l'affichage
  const formattedData = data.map((item) => {
    // Convertir le format SQL "YYYY-MM-DD HH:MM:SS" en format ISO pour le parsing
    let dateStr = item.date
    if (isHourly && dateStr.includes(' ')) {
      // Remplacer l'espace par 'T' pour créer un format ISO valide
      // Le format SQL est "YYYY-MM-DD HH:00:00", on le convertit en "YYYY-MM-DDTHH:00:00"
      dateStr = dateStr.replace(' ', 'T')
      // Si le format n'a pas de timezone, on l'ajoute (local time)
      if (!dateStr.includes('Z') && !dateStr.includes('+') && !dateStr.includes('-', 10)) {
        // Le format est déjà correct pour le parsing local
      }
    }
    const date = new Date(dateStr)
    
    // Vérifier que la date est valide
    if (isNaN(date.getTime())) {
      console.warn('Invalid date:', dateStr, item)
    }
    let dateFormatted

    if (isHourly) {
      // Format pour les heures : "Jan 15, 14:00"
      dateFormatted = date.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } else {
      // Format pour les jours : "Jan 15"
      dateFormatted = date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })
    }

    return {
      ...item,
      dateFormatted,
    }
  })

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={formattedData}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" className="dark:stroke-gray-700" />
        <XAxis
          dataKey="dateFormatted"
          stroke="#6b7280"
          className="dark:stroke-gray-400"
          style={{ fontSize: '12px' }}
          angle={isHourly ? -45 : 0}
          textAnchor={isHourly ? 'end' : 'middle'}
          height={isHourly ? 80 : 30}
        />
        <YAxis stroke="#6b7280" className="dark:stroke-gray-400" style={{ fontSize: '12px' }} />
        <Tooltip
          contentStyle={{
            backgroundColor: 'var(--tooltip-bg, #fff)',
            border: '1px solid var(--tooltip-border, #e5e7eb)',
            borderRadius: '6px',
            color: 'var(--tooltip-text, #000)',
          }}
          labelFormatter={(value) => `Time: ${value}`}
          formatter={(value) => [value, 'Pageviews']}
        />
        <Line
          type="monotone"
          dataKey="pageviews"
          stroke="#3b82f6"
          strokeWidth={2}
          dot={{ fill: '#3b82f6', r: 4 }}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
