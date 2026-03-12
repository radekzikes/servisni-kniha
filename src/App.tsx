import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import cs from './i18n/cs'

import Layout from './components/Layout'
import Landing from './components/Landing'
import Login from './components/Login'
import Dashboard from './components/Dashboard'
import CarList from './components/CarList'
import CarDetail from './components/CarDetail'
import ServiceRecords from './components/ServiceRecords'
import FuelLog from './components/FuelLog'
import Documents from './components/Documents'
import Reminders from './components/Reminders'
import PdfExport from './components/PdfExport'
import AdminPanel from './components/AdminPanel'
import Settings from './components/Settings'
import Help from './components/Help'

function Loading() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      <span className="ml-3 text-gray-600">{cs.app.loading}</span>
    </div>
  )
}

function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-center px-4">
      <h1 className="text-6xl font-bold text-gray-300">404</h1>
      <p className="mt-4 text-lg text-gray-600">Stránka nenalezena</p>
      <a href="/" className="mt-6 text-blue-600 hover:underline">
        {cs.app.back}
      </a>
    </div>
  )
}

function ProtectedRoute() {
  const { user, loading } = useAuth()

  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" replace />

  return <Outlet />
}

function AdminRoute() {
  const { isAdmin, loading } = useAuth()

  if (loading) return <Loading />
  if (!isAdmin) return <Navigate to="/dashboard" replace />

  return <Outlet />
}

function RootRedirect() {
  const { user, loading } = useAuth()

  if (loading) return <Loading />
  if (user) return <Navigate to="/dashboard" replace />

  return <Landing />
}

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<Login />} />
      <Route path="/help" element={<Help />} />

      {/* Protected routes with Layout */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          {/* Top-level routes - use selected car from Layout context */}
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/service" element={<ServiceRecords />} />
          <Route path="/fuel" element={<FuelLog />} />
          <Route path="/documents" element={<Documents />} />
          <Route path="/reminders" element={<Reminders />} />
          <Route path="/tisk" element={<PdfExport />} />

          {/* Car management */}
          <Route path="/cars" element={<CarList />} />
          <Route path="/cars/:id" element={<CarDetail />} />

          {/* Settings */}
          <Route path="/settings" element={<Settings />} />

          {/* Admin */}
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminPanel />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
