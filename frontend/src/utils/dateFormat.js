/**
 * Convertit une Date en string au format ISO mais en utilisant le timezone local
 * au lieu de UTC. Cela évite les problèmes de décalage de timezone.
 */
export function toLocalISOString(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  const milliseconds = String(date.getMilliseconds()).padStart(3, '0')
  
  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.${milliseconds}`
}

/**
 * Parse une date UTC depuis le backend (format SQL ou ISO) et retourne un objet Date
 * Le backend stocke les dates en UTC, donc on doit les traiter comme UTC
 * @param {string} dateString - Date au format "YYYY-MM-DD HH:MM:SS" (SQL) ou "YYYY-MM-DDTHH:MM:SS" (ISO)
 * @returns {Date} Date object en local timezone (automatiquement convertie depuis UTC)
 */
export function parseUTCDate(dateString) {
  if (!dateString) return null
  
  // Si c'est déjà en format ISO avec timezone (Z, +, -)
  if (dateString.includes('T') && (dateString.includes('Z') || dateString.includes('+') || dateString.includes('-', 10))) {
    return new Date(dateString)
  }
  
  // Si c'est en format ISO sans timezone, on assume UTC
  if (dateString.includes('T')) {
    return new Date(dateString + 'Z')
  }
  
  // Format SQL: "YYYY-MM-DD HH:MM:SS" - on assume UTC
  // Remplacer l'espace par 'T' et ajouter 'Z' pour indiquer UTC
  const isoString = dateString.replace(' ', 'T') + 'Z'
  return new Date(isoString)
}

/**
 * Formate une date UTC du backend pour l'affichage en local timezone
 * @param {string} dateString - Date au format UTC depuis le backend
 * @param {object} options - Options de formatage
 * @returns {string} Date formatée en local timezone
 */
export function formatUTCDateForDisplay(dateString, options = {}) {
  if (!dateString) return '-'
  
  const date = parseUTCDate(dateString)
  if (!date || isNaN(date.getTime())) return '-'
  
  const {
    includeSeconds = false,
    includeDate = true,
    format = 'default' // 'default', 'short', 'long'
  } = options
  
  if (format === 'short') {
    // Format court: "Jan 15, 14:00"
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }
  
  if (format === 'long') {
    // Format long avec date complète
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: includeSeconds ? '2-digit' : undefined,
    })
  }
  
  // Format par défaut: "DD/MM/YYYY HH:MM" ou "DD/MM/YYYY HH:MM:SS"
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  
  if (!includeDate) {
    return `${hours}:${minutes}${includeSeconds ? ':' + String(date.getSeconds()).padStart(2, '0') : ''}`
  }
  
  return `${day}/${month}/${year} ${hours}:${minutes}${includeSeconds ? ':' + String(date.getSeconds()).padStart(2, '0') : ''}`
}

