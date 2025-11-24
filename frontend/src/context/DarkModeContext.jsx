import { createContext, useContext, useState, useEffect } from 'react'

const DarkModeContext = createContext()

export function DarkModeProvider({ children }) {
  const [isDark, setIsDark] = useState(() => {
    // Charger depuis localStorage uniquement
    // Ne pas utiliser la préférence système pour éviter que le dark mode soit toujours activé
    const saved = localStorage.getItem('darkMode')
    const initialValue = saved === 'true'

    // Appliquer immédiatement la classe au document pour éviter le flash
    if (initialValue) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }

    return initialValue
  })

  useEffect(() => {
    // Sauvegarder dans localStorage
    localStorage.setItem('darkMode', isDark.toString())

    // Appliquer la classe au document
    if (isDark) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [isDark])

  const toggleDarkMode = () => {
    setIsDark(prev => !prev)
  }

  return (
    <DarkModeContext.Provider value={{ isDark, toggleDarkMode }}>
      {children}
    </DarkModeContext.Provider>
  )
}

export function useDarkMode() {
  const context = useContext(DarkModeContext)
  if (!context) {
    throw new Error('useDarkMode must be used within DarkModeProvider')
  }
  return context
}
