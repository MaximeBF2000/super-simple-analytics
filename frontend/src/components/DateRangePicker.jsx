import { useState, useEffect, useMemo, useRef } from 'react'
import { toLocalISOString } from '../utils/dateFormat.js'

const PRESETS = [
  { label: 'Today', type: 'today' },
  { label: 'Last 24 hours', type: 'last24h' },
  { label: 'Last 7 days', type: 'days', days: 7 },
  { label: 'Last 30 days', type: 'days', days: 30 }
]

// Formater une date pour datetime-local
const formatDateTimeLocal = date => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day}T${hours}:${minutes}`
}

export function DateRangePicker({ value, onChange }) {
  // Initialiser les valeurs depuis le prop value
  const getInitialValues = () => {
    if (value?.from && value?.to) {
      const fromDate = new Date(value.from)
      const toDate = new Date(value.to)
      return {
        fromValue: formatDateTimeLocal(fromDate),
        toValue: formatDateTimeLocal(toDate),
        appliedValue: { from: value.from, to: value.to }
      }
    }
    return {
      fromValue: '',
      toValue: '',
      appliedValue: null
    }
  }

  const [fromValue, setFromValue] = useState(() => getInitialValues().fromValue)
  const [toValue, setToValue] = useState(() => getInitialValues().toValue)
  const [appliedValue, setAppliedValue] = useState(
    () => getInitialValues().appliedValue
  )

  // Synchroniser avec les changements externes du prop value
  const prevValueRef = useRef(value)
  useEffect(() => {
    // Seulement mettre à jour si la valeur a changé depuis l'extérieur
    if (value?.from && value?.to) {
      const valueKey = `${value.from}-${value.to}`
      const prevKey =
        prevValueRef.current?.from && prevValueRef.current?.to
          ? `${prevValueRef.current.from}-${prevValueRef.current.to}`
          : null

      if (valueKey !== prevKey) {
        const fromDate = new Date(value.from)
        const toDate = new Date(value.to)
        // Synchronisation avec prop externe - nécessaire dans useEffect
        // eslint-disable-next-line react-hooks/exhaustive-deps
        setFromValue(formatDateTimeLocal(fromDate))
        // eslint-disable-next-line react-hooks/exhaustive-deps
        setToValue(formatDateTimeLocal(toDate))
        // eslint-disable-next-line react-hooks/exhaustive-deps
        setAppliedValue({ from: value.from, to: value.to })
        prevValueRef.current = value
      }
    }
  }, [value])

  // Vérifier si les valeurs ont changé depuis la dernière application
  const hasChanges = useMemo(() => {
    if (!appliedValue || !fromValue || !toValue) return false

    const currentFrom = toLocalISOString(new Date(fromValue))
    const currentTo = toLocalISOString(new Date(toValue))

    return currentFrom !== appliedValue.from || currentTo !== appliedValue.to
  }, [fromValue, toValue, appliedValue])

  // Déterminer quel preset correspond à la date range actuelle
  const activePreset = useMemo(() => {
    if (!value?.from || !value?.to) return null

    const from = new Date(value.from)
    const to = new Date(value.to)
    const hoursDiff = (to - from) / (1000 * 60 * 60)
    const now = new Date()

    // Vérifier "Today" (de minuit à maintenant, avec tolérance)
    const todayStart = new Date(now)
    todayStart.setHours(0, 0, 0, 0)
    const fromTime = from.getTime()
    const todayStartTime = todayStart.getTime()
    const isToday =
      Math.abs(fromTime - todayStartTime) < 60000 &&
      Math.abs(to.getTime() - now.getTime()) < 60000 &&
      hoursDiff <= 24

    if (isToday) {
      return 'Today'
    }

    // Vérifier "Last 24 hours" (environ 24h en arrière)
    const last24hStart = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    const isLast24h =
      hoursDiff <= 24.1 &&
      hoursDiff >= 23.9 &&
      Math.abs(fromTime - last24hStart.getTime()) < 5 * 60 * 1000 &&
      Math.abs(to.getTime() - now.getTime()) < 5 * 60 * 1000

    if (isLast24h) {
      return 'Last 24 hours'
    }

    // Vérifier les autres presets (7 jours, 30 jours)
    // Ils doivent commencer à la même heure que maintenant, comme "Last 24 hours"
    // Vérifier dans l'ordre décroissant pour trouver le match le plus spécifique
    const presetsWithDays = PRESETS.filter(p => p.days).sort(
      (a, b) => b.days - a.days
    )
    for (const preset of presetsWithDays) {
      // Utiliser la même logique que handlePresetClick pour éviter les problèmes DST
      const expectedStart = new Date(now)
      // Sauvegarder l'heure locale avant de changer la date
      const localHours = now.getHours()
      const localMinutes = now.getMinutes()
      const localSeconds = now.getSeconds()
      const localMs = now.getMilliseconds()
      // Changer la date : soustraire exactement "days" jours
      expectedStart.setDate(expectedStart.getDate() - preset.days)
      // Restaurer l'heure locale exacte
      expectedStart.setHours(localHours, localMinutes, localSeconds, localMs)

      const expectedHoursDiff = preset.days * 24
      // Tolérance plus large pour gérer les changements d'heure (DST)
      // La différence peut être de 719-721 heures pour 30 jours à cause du DST
      const tolerance = preset.days >= 30 ? 2 : 0.1
      const isMatching =
        hoursDiff >= expectedHoursDiff - tolerance &&
        hoursDiff <= expectedHoursDiff + tolerance &&
        Math.abs(fromTime - expectedStart.getTime()) < 5 * 60 * 1000 &&
        Math.abs(to.getTime() - now.getTime()) < 5 * 60 * 1000

      if (isMatching) {
        return preset.label
      }
    }

    return null
  }, [value])

  // Appliquer les valeurs des datetime pickers
  const handleApply = () => {
    if (!fromValue || !toValue) return

    const from = new Date(fromValue)
    const to = new Date(toValue)

    const newValue = {
      from: toLocalISOString(from),
      to: toLocalISOString(to)
    }

    onChange(newValue)
    setAppliedValue(newValue)
  }

  // Gérer le clic sur un preset
  const handlePresetClick = preset => {
    const now = new Date()
    let from, to

    if (preset.type === 'today') {
      from = new Date(now)
      from.setHours(0, 0, 0, 0)
      to = new Date(now)
    } else if (preset.type === 'last24h') {
      to = new Date(now)
      from = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    } else {
      // Pour "Last 7 days" et "Last 30 days", commencer à la même heure que maintenant
      // Utiliser setDate pour éviter les problèmes de changement d'heure (DST)
      to = new Date(now)
      from = new Date(now)
      // Sauvegarder l'heure locale avant de changer la date
      const localHours = now.getHours()
      const localMinutes = now.getMinutes()
      const localSeconds = now.getSeconds()
      const localMs = now.getMilliseconds()
      // Changer la date : soustraire exactement "days" jours
      // Cela donne un intervalle de "days" jours (excluant aujourd'hui)
      from.setDate(from.getDate() - preset.days)
      // Restaurer l'heure locale exacte
      from.setHours(localHours, localMinutes, localSeconds, localMs)
    }

    // Mettre à jour les datetime pickers
    setFromValue(formatDateTimeLocal(from))
    setToValue(formatDateTimeLocal(to))

    // Appliquer automatiquement
    const newValue = {
      from: toLocalISOString(from),
      to: toLocalISOString(to)
    }
    onChange(newValue)
    setAppliedValue(newValue)
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Boutons presets */}
      <div className="flex gap-2 flex-wrap">
        {PRESETS.map(preset => (
          <button
            key={preset.label}
            onClick={() => handlePresetClick(preset)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activePreset === preset.label
                ? 'bg-blue-600 dark:bg-blue-500 text-white shadow-sm'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Datetime pickers toujours visibles */}
      <form
        onSubmit={e => {
          e.preventDefault()
          handleApply()
        }}
        className="flex gap-2 items-end bg-white dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700"
      >
        <div className="flex-1">
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
            From
          </label>
          <input
            type="datetime-local"
            value={fromValue}
            onChange={e => setFromValue(e.target.value)}
            required
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
          />
        </div>
        <div className="flex-1">
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
            To
          </label>
          <input
            type="datetime-local"
            value={toValue}
            onChange={e => setToValue(e.target.value)}
            required
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={!hasChanges}
          className="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium shadow-sm"
        >
          Apply
        </button>
      </form>
    </div>
  )
}
