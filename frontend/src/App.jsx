import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import { DarkModeProvider } from './context/DarkModeContext.jsx'
import { PrivateRoute } from './components/PrivateRoute.jsx'
import { DashboardLayout } from './components/DashboardLayout.jsx'
import { LoginPage } from './pages/LoginPage.jsx'
import { SitesListPage } from './pages/SitesListPage.jsx'
import { SiteDashboardPage } from './pages/SiteDashboardPage.jsx'
import { EventListPage } from './pages/EventListPage.jsx'
import { MapPage } from './pages/MapPage.jsx'

function App() {
  return (
    <DarkModeProvider>
      <AuthProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <PrivateRoute>
                <DashboardLayout />
              </PrivateRoute>
            }
          >
            <Route index element={<SitesListPage />} />
            <Route path=":siteId" element={<SiteDashboardPage />} />
            <Route path=":siteId/events" element={<EventListPage />} />
            <Route path=":siteId/map" element={<MapPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </AuthProvider>
    </DarkModeProvider>
  )
}

export default App
