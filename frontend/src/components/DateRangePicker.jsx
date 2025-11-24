import { useState, useEffect } from 'react'

const PRESETS = [
  { label: "Aujourd'hui", days: 0 },
  { label: '7 derniers jours', days: 7 },
  { label: '30 derniers jours', days: 30 },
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
      const daysDiff = Math.floor((to - from) / (1000 * 60 * 60 * 24))

      const matchingPreset = PRESETS.find((p) => p.days === daysDiff)
      if (matchingPreset) {
        setSelectedPreset(matchingPreset.label)
        setShowCustom(false)
      } else {
        setSelectedPreset(null)
        setShowCustom(true)
        setCustomFrom(value.from)
        setCustomTo(value.to)
      }
    } else {
      // Par défaut : aujourd'hui
      handlePresetClick(PRESETS[0])
    }
  }, [value])

  const handlePresetClick = (preset) => {
    const to = new Date()
    to.setHours(23, 59, 59, 999)

    const from = new Date()
    if (preset.days === 0) {
      from.setHours(0, 0, 0, 0)
    } else {
      from.setDate(from.getDate() - preset.days)
      from.setHours(0, 0, 0, 0)
    }

    onChange({
      from: from.toISOString().split('T')[0],
      to: to.toISOString().split('T')[0],
    })
    setSelectedPreset(preset.label)
    setShowCustom(false)
  }

  const handleCustomSubmit = (e) => {
    e.preventDefault()
    if (customFrom && customTo) {
      onChange({
        from: customFrom,
        to: customTo,
      })
      setSelectedPreset(null)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            onClick={() => handlePresetClick(preset)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              selectedPreset === preset.label
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 hover:border-gray-300'
            }`}
          >
            {preset.label}
          </button>
        ))}
        <button
          onClick={() => {
            setShowCustom(!showCustom)
            if (!showCustom && value?.from && value?.to) {
              setCustomFrom(value.from)
              setCustomTo(value.to)
            }
          }}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            showCustom || selectedPreset === null
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 hover:border-gray-300'
          }`}
        >
          Personnalisé
        </button>
      </div>

      {showCustom && (
        <form onSubmit={handleCustomSubmit} className="flex gap-2 items-end bg-white p-3 rounded-lg border border-gray-200">
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-600 mb-1">De</label>
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            />
          </div>
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-600 mb-1">À</label>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium shadow-sm"
          >
            Appliquer
          </button>
        </form>
      )}
    </div>
  )
}
