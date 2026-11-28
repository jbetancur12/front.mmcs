import { Suspense, lazy } from 'react'
import { LocalizationProvider } from '@mui/x-date-pickers'
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns'
import { Route, Routes, Outlet } from 'react-router-dom'

// Layout y autenticación
import Layout from './Components/Layout'
import RequireAuth from './Components/Authentication/RequireAuth'
import LmsOnlyGuard from './Components/Authentication/LmsOnlyGuard'

// Error pages
const NotFound = lazy(() => import('./pages/NotFound'))

import { useStore } from '@nanostores/react'
import { userStore } from './store/userStore'

import PublicRoutes from './routes/PublicRoutes'
import FleetRoutes from './routes/FleetRoutes'
import DataSheetRoutes from './routes/DataSheetRoutes'
import ProductCatalogRoutes from './routes/ProductCatalogRoutes'
import CalibrationRoutes from './routes/CalibrationRoutes'
import CustomerRoutes from './routes/CustomerRoutes'
import OtherRoutes from './routes/OtherRoutes'
import ProfileRoutes from './routes/ProfileRoutes'
import PuchasesRoutes from './routes/PurchasesRoutes'
import IotRoutes from './routes/IotRoutes'
import ModulesRoutes from './routes/ModulesRoutes'
import LmsRoutes from './routes/LmsRoutes'
import SignalLoader from './Components/Common/SignalLoader'
import LaboratoryRoutes from './routes/LaboratoryRoutes'
import NonConformRoutes from './routes/NonConformRoutes'
import LibraryRoutes from './routes/LibraryRoutes'
import ReleaseCertificatesRoutes from './routes/ReleaseCertificatesRoutes'
import CertificateCalcRoutes from './routes/CertificateCalcRoutes'
import MaintenanceRoutes from './routes/MaintenanceRoutes'
import RbacRoutes from './routes/RbacRoutes'
import PlatformBillingRoutes from './routes/PlatformBillingRoutes'
import AssetLifeSheetRoutes from './routes/AssetLifeSheetRoutes'
import CalibrationServiceRoutes from './routes/CalibrationServiceRoutes'
import EquipmentSalesRoutes from './routes/EquipmentSalesRoutes'
import BiomedicalRoutes from './routes/BiomedicalRoutes'
import ManagementReportRoutes from './routes/ManagementReportRoutes'

function Router() {
  const $userStore = useStore(userStore)

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Routes>
        {/* Rutas públicas */}
        {PublicRoutes}

        {/* Rutas protegidas */}
        <Route
          path='/'
          element={
            <RequireAuth>
              <LmsOnlyGuard>
                <Layout>
                  <Suspense fallback={<SignalLoader size='large' fullPage />}>
                    <Outlet />
                  </Suspense>
                </Layout>
              </LmsOnlyGuard>
            </RequireAuth>
          }
        >
          {FleetRoutes($userStore.rol)}
          {DataSheetRoutes($userStore.rol)}
          {ProductCatalogRoutes($userStore.rol)}
          {CalibrationRoutes($userStore.rol)}
          {CustomerRoutes($userStore.rol)}
          {ProfileRoutes($userStore.rol)}
          {PuchasesRoutes($userStore.rol)}
          {IotRoutes($userStore.rol)}
          {ModulesRoutes($userStore.rol)}
          {LmsRoutes($userStore.rol)}
          {LaboratoryRoutes($userStore.rol)}
          {NonConformRoutes($userStore.rol)}
          {LibraryRoutes($userStore.rol)}
          {ReleaseCertificatesRoutes($userStore.rol)}
          {CertificateCalcRoutes($userStore.rol)}
          {MaintenanceRoutes($userStore.rol)}
          {RbacRoutes($userStore.rol)}
          {PlatformBillingRoutes($userStore.rol)}
          {AssetLifeSheetRoutes($userStore.rol)}
          {CalibrationServiceRoutes($userStore.rol)}
          {EquipmentSalesRoutes($userStore.rol)}
          {BiomedicalRoutes($userStore.rol)}
          {ManagementReportRoutes($userStore.rol)}
          {OtherRoutes($userStore.rol)}
        </Route>

        {/* Catch-all route for 404 - must be last */}
        <Route path='*' element={<NotFound />} />
      </Routes>
    </LocalizationProvider>
  )
}

export default Router
