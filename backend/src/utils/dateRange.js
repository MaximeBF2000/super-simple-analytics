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

  let fromStr = req.query.from
  let toStr = req.query.to
  let from = defaultFrom
  let to = defaultTo

  // Parser from
  if (fromStr) {
    try {
      // Parser la date ISO et utiliser les valeurs UTC pour éviter les problèmes de timezone
      const fromDate = new Date(fromStr)
      if (isNaN(fromDate.getTime())) {
        from = defaultFrom
      } else {
        // Utiliser les valeurs locales (pas UTC) car SQLite stocke en local
        from = new Date(fromDate.getTime())
        // Ne pas forcer les heures si c'est une date ISO complète (avec heures)
        // Seulement si c'est juste une date (YYYY-MM-DD)
        if (!fromStr.includes('T') && !fromStr.includes(' ')) {
          from.setHours(0, 0, 0, 0)
        }
      }
    } catch (e) {
      from = defaultFrom
    }
  }

  // Parser to
  if (toStr) {
    try {
      const toDate = new Date(toStr)
      if (isNaN(toDate.getTime())) {
        to = defaultTo
      } else {
        // Utiliser les valeurs locales (pas UTC) car SQLite stocke en local
        to = new Date(toDate.getTime())
        // Ne pas forcer les heures si c'est une date ISO complète (avec heures)
        // Seulement si c'est juste une date (YYYY-MM-DD)
        if (!toStr.includes('T') && !toStr.includes(' ')) {
          to.setHours(23, 59, 59, 999)
        }
      }
    } catch (e) {
      to = defaultTo
    }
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

  // Calculer la différence en heures pour déterminer si on doit grouper par heure
  const hoursDiff = (to - from) / (1000 * 60 * 60)

  return {
    from: formatDate(from),
    to: formatDate(to),
    hoursDiff // Ajouter pour déterminer le groupement
  }
}

