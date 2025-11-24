/**
 * Parse et valide les paramètres de date range depuis req.query
 * Retourne { from, to } au format SQL (YYYY-MM-DD HH:MM:SS)
 * Défaut : 7 derniers jours si absent
 */
export function parseDateRange(req) {
  const now = new Date()
  const defaultFrom = new Date(now)
  defaultFrom.setDate(defaultFrom.getDate() - 7) // 7 derniers jours par défaut
  defaultFrom.setHours(0, 0, 0, 0) // Début de journée

  const defaultTo = new Date(now)
  defaultTo.setHours(23, 59, 59, 999) // Fin de journée

  let from = req.query.from
  let to = req.query.to

  // Parser from
  if (from) {
    try {
      const fromDate = new Date(from)
      if (isNaN(fromDate.getTime())) {
        from = defaultFrom
      } else {
        from = fromDate
        from.setHours(0, 0, 0, 0)
      }
    } catch (e) {
      from = defaultFrom
    }
  } else {
    from = defaultFrom
  }

  // Parser to
  if (to) {
    try {
      const toDate = new Date(to)
      if (isNaN(toDate.getTime())) {
        to = defaultTo
      } else {
        to = toDate
        to.setHours(23, 59, 59, 999)
      }
    } catch (e) {
      to = defaultTo
    }
  } else {
    to = defaultTo
  }

  // Vérifier que from < to
  if (from > to) {
    const temp = from
    from = to
    to = temp
  }

  // Limiter la période max à 365 jours
  const maxDays = 365
  const maxFrom = new Date(to)
  maxFrom.setDate(maxFrom.getDate() - maxDays)
  
  if (from < maxFrom) {
    from = maxFrom
  }

  // Formater en SQL datetime (YYYY-MM-DD HH:MM:SS)
  const formatDate = (date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    const seconds = String(date.getSeconds()).padStart(2, '0')
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
  }

  return {
    from: formatDate(from),
    to: formatDate(to)
  }
}

