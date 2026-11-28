import { lazy } from 'react'
import { Route } from 'react-router-dom'
import ProtectedRoute from 'src/Components/Authentication/ProtectedRoute'
import FeatureGate from 'src/Components/Common/FeatureGate'
import { PERMISSIONS, PermissionKey } from 'src/constants/permissions'

const QuotesPage = lazy(
  () => import('../pages/biomedical/BiomedicalQuotesPage')
)
const QuoteEditorPage = lazy(
  () => import('../pages/biomedical/BiomedicalQuoteEditorPage')
)
const QuoteDetailPage = lazy(
  () => import('../pages/biomedical/BiomedicalQuoteDetailPage')
)
const ServicesPage = lazy(
  () => import('../pages/biomedical/BiomedicalServicesPage')
)
const SettingsPage = lazy(
  () => import('../pages/biomedical/BiomedicalSettingsPage')
)

const BiomedicalRoutes = (role: string[]) => {
  const isAuthenticated = localStorage.getItem('accessToken') !== null

  // Cada página exige la capacidad que el backend le pide a sus endpoints
  const guard = (permission: PermissionKey) => (
    <ProtectedRoute
      isAuthenticated={isAuthenticated}
      userRole={role}
      permission={permission}
    />
  )
  const gated = (page: React.ReactElement) => (
    <FeatureGate flag='biomedical_maintenance'>{page}</FeatureGate>
  )

  return (
    <>
      <Route element={guard(PERMISSIONS.BIOMEDICAL_QUOTE_VIEW)}>
        <Route path='biomedical/quotes' element={gated(<QuotesPage />)} />
        <Route
          path='biomedical/quotes/:quoteId'
          element={gated(<QuoteDetailPage />)}
        />
      </Route>

      <Route element={guard(PERMISSIONS.BIOMEDICAL_QUOTE_CREATE)}>
        <Route
          path='biomedical/quotes/new'
          element={gated(<QuoteEditorPage />)}
        />
      </Route>

      <Route element={guard(PERMISSIONS.BIOMEDICAL_QUOTE_UPDATE)}>
        <Route
          path='biomedical/quotes/:quoteId/edit'
          element={gated(<QuoteEditorPage />)}
        />
      </Route>

      <Route element={guard(PERMISSIONS.BIOMEDICAL_SERVICE_VIEW)}>
        <Route path='biomedical/services' element={gated(<ServicesPage />)} />
      </Route>

      <Route element={guard(PERMISSIONS.BIOMEDICAL_CONFIG_MANAGE)}>
        <Route path='biomedical/settings' element={gated(<SettingsPage />)} />
      </Route>
    </>
  )
}

export default BiomedicalRoutes
