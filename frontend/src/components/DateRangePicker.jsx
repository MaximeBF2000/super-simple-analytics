import { useState, useEffect } from 'react'
import { toLocalISOString } from '../utils/dateFormat.js'

const PRESETS = [
  { label: 'Today', type: 'today' },
  { label: 'Last 24 hours', type: 'last24h' },
  { label: 'Last 7 days', type: 'days', days: 7 },
  { label: 'Last 30 days', type: 'days', days: 30 },
]

export function DateRangePicker({ value, onChange }) {
  const [selectedPreset, setSelectedPreset] = useState(null)
  const [showCustom, setShowCustom] = useState(false)
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')

  useEffect(() => {
    // Déterminer quel preset correspond à la valeur actuelle
    if (value?.from && value?.to) {
      const from = new Date(value.from)
      const to = new Date(value.to)
      const hoursDiff = (to - from) / (1000 * 60 * 60)
      const now = new Date()

      // Vérifier si c'est "Today" (de minuit à maintenant, avec tolérance)
      const todayStart = new Date(now)
      todayStart.setHours(0, 0, 0, 0)
      const fromTime = from.getTime()
      const todayStartTime = todayStart.getTime()
      const isToday = Math.abs(fromTime - todayStartTime) < 60000 && to >= now && hoursDiff <= 24

      // Vérifier si c'est "Last 24 hours" (environ 24h en arrière, pas depuis minuit)
      const last24hStart = new Date(now.getTime() - 24 * 60 * 60 * 1000)
      const isLast24h = 
        !isToday && 
        hoursDiff <= 24.1 && 
        hoursDiff >= 23.9 &&
        Math.abs(fromTime - last24hStart.getTime()) < 5 * 60 * 1000 // Tolérance de 5 minutes

      if (isToday) {
        setSelectedPreset('Today')
        setShowCustom(false)
      } else if (isLast24h) {
        setSelectedPreset('Last 24 hours')
        setShowCustom(false)
      } else {
        const daysDiff = Math.floor(hoursDiff / 24)
        const matchingPreset = PRESETS.find((p) => p.days === daysDiff)
        if (matchingPreset) {
          setSelectedPreset(matchingPreset.label)
          setShowCustom(false)
        } else {
          setSelectedPreset(null)
          setShowCustom(true)
          // Convertir les dates pour datetime-local (format: YYYY-MM-DDTHH:mm)
          const fromDate = new Date(value.from)
          const toDate = new Date(value.to)
          setCustomFrom(formatDateTimeLocal(fromDate))
          setCustomTo(formatDateTimeLocal(toDate))
        }
      }
    } else {
      // Par défaut : aujourd'hui
      handlePresetClick(PRESETS[0])
    }
  }, [value])

  const formatDateTimeLocal = (date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day}T${hours}:${minutes}`
  }

  const handlePresetClick = (preset) => {
    const now = new Date()
    let from, to

    if (preset.type === 'today') {
      from = new Date(now)
      from.setHours(0, 0, 0, 0)
      to = new Date(now) // Utiliser maintenant, pas la fin de journée
    } else if (preset.type === 'last24h') {
      to = new Date(now)
      from = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    } else {
      to = new Date(now)
      to.setHours(23, 59, 59, 999)
      from = new Date(now)
      from.setDate(from.getDate() - preset.days)
      from.setHours(0, 0, 0, 0)
    }

    onChange({
      from: toLocalISOString(from),
      to: toLocalISOString(to),
    })
    setSelectedPreset(preset.label)
    setShowCustom(false)
  }

  const handleCustomSubmit = (e) => {
    e.preventDefault()
    if (customFrom && customTo) {
      const from = new Date(customFrom)
      const to = new Date(customTo)
      onChange({
        from: toLocalISOString(from),
        to: toLocalISOString(to),
      })
      setSelectedPreset(null)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2 flex-wrap">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            onClick={() => handlePresetClick(preset)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              selectedPreset === preset.label
                ? 'bg-blue-600 dark:bg-blue-500 text-white shadow-sm'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
            }`}
          >
            {preset.label}
          </button>
        ))}
        <button
          onClick={() => {
            setShowCustom(!showCustom)
            if (!showCustom && value?.from && value?.to) {
              const fromDate = new Date(value.from)
              const toDate = new Date(value.to)
              setCustomFrom(formatDateTimeLocal(fromDate))
              setCustomTo(formatDateTimeLocal(toDate))
            }
          }}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            showCustom || selectedPreset === null
              ? 'bg-blue-600 dark:bg-blue-500 text-white shadow-sm'
              : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
          }`}
        >
          Custom
        </button>
      </div>

      {showCustom && (
        <form onSubmit={handleCustomSubmit} className="flex gap-2 items-end bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">From</label>
            <input
              type="datetime-local"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            />
          </div>
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">To</label>
            <input
              type="datetime-local"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors text-sm font-medium shadow-sm"
          >
            Apply
          </button>
        </form>
      )}
    </div>
  )
}
