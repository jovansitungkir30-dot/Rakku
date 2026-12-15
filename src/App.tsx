import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { StoreProvider } from './store/StoreContext.tsx'
import { ToastProvider } from './store/Toast.tsx'
import { Layout } from './components/Layout.tsx'
import { Dashboard } from './pages/Dashboard.tsx'
import { RackPage } from './pages/Rack.tsx'
import { CatalogPage } from './pages/Catalog.tsx'
import { PosPage } from './pages/Pos.tsx'
import { PurchasesPage } from './pages/Purchases.tsx'
import { ReportsPage } from './pages/Reports.tsx'
import { SettingsPage } from './pages/Settings.tsx'
import { RestockPage } from './pages/Restock.tsx'
import { OpnamePage } from './pages/Opname.tsx'
import { AnalyticsPage } from './pages/Analytics.tsx'
import { ExpiryPage } from './pages/Expiry.tsx'

export default function App() {
  return (
    <StoreProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="rak" element={<RackPage />} />
              <Route path="produk" element={<CatalogPage />} />
              <Route path="kasir" element={<PosPage />} />
              <Route path="pembelian" element={<PurchasesPage />} />
              <Route path="restok" element={<RestockPage />} />
              <Route path="opname" element={<OpnamePage />} />
              <Route path="analitik" element={<AnalyticsPage />} />
              <Route path="kedaluwarsa" element={<ExpiryPage />} />
              <Route path="laporan" element={<ReportsPage />} />
              <Route path="pengaturan" element={<SettingsPage />} />
              <Route path="*" element={<Dashboard />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </StoreProvider>
  )
}
