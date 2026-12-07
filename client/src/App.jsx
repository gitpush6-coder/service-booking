import { lazy, Suspense } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import AdminDashboard from './pages/admin/AdminDashboard.jsx'
import ForgotPassword from './pages/auth/ForgotPassword.jsx'
import Login from './pages/auth/Login.jsx'
import Register from './pages/auth/Register.jsx'
import CustomerDashboard from './pages/customer/CustomerDashboard.jsx'
import BookingRequestPage from './pages/customer/BookingRequestPage.jsx'
import Home from './pages/public/Home.jsx'
import Categories from './pages/public/Categories.jsx'
import About from './pages/public/About.jsx'
import ServiceDetailsPage from './pages/public/ServiceDetailsPage.jsx'
import Services from './pages/public/Services.jsx'
import ProviderDashboard from './pages/provider/ProviderDashboard.jsx'
import { USER_ROLES } from './constants/roles.js'
import { CatalogProvider } from './context/CatalogContext.jsx'
import ProtectedRoute from './routes/ProtectedRoute.jsx'
import RoleRoute from './routes/RoleRoute.jsx'

function PublicCatalogLayout() {
  return (
    <CatalogProvider>
      <Outlet />
    </CatalogProvider>
  )
}

const DesignSystemPreview = import.meta.env.DEV
  ? lazy(() => import('./pages/public/DesignSystemPreview.jsx'))
  : null

function App() {
  return (
    <Routes>
      {import.meta.env.DEV && (
        <Route
          path="/design-system"
          element={
            <Suspense fallback={<div className="p-8 text-secondary-text">Loading preview...</div>}>
              <DesignSystemPreview />
            </Suspense>
          }
        />
      )}
      <Route element={<PublicCatalogLayout />}>
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<RoleRoute allowedRoles={[USER_ROLES.CUSTOMER]} />}>
            <Route path="/customer/dashboard" element={<CustomerDashboard />} />
            <Route
              path="/customer/bookings/new/:serviceId/:providerId"
              element={<BookingRequestPage />}
            />
          </Route>
          <Route element={<RoleRoute allowedRoles={[USER_ROLES.PROVIDER]} />}>
            <Route path="/provider/dashboard" element={<ProviderDashboard />} />
          </Route>
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route element={<RoleRoute requireAdminClaim />}>
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
          </Route>
        </Route>
        <Route path="/services/:serviceId" element={<ServiceDetailsPage />} />
        <Route path="/services" element={<Services />} />
        <Route path="/categories" element={<Categories />} />
        <Route path="/about" element={<About />} />
        <Route path="/" element={<Home />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
