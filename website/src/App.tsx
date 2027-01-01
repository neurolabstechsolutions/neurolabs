import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { WebDemandTracker } from "./lib/webTelemetry";
import { RouteSeoSync } from "./components/RouteSeoSync";
import Landing from "./pages/Landing";
import SolutionsPage from "./pages/SolutionsPage";
import AboutPage from "./pages/AboutPage";
import Portfolio from "./pages/Portfolio";
import ApiDocs from "./pages/ApiDocs";
import MagdalenaTalentPage from "./pages/MagdalenaTalentPage";
import SeoLandingPage from "./pages/SeoLandingPage";
import NotFound from "./pages/NotFound";
import PersonalAgent from "./pages/admin/PersonalAgent";
import UsagePage from "./app/dashboard/usage/page";
import BillingPage from "./app/dashboard/billing/page";
import AutomationsPage from "./app/dashboard/automations/page";
import AnalyticsPage from "./app/dashboard/analytics/page";
import MarketplacePage from "./app/(marketplace)/[domain]/page";
import ProviderRegistrationPage from "./app/(marketplace)/[domain]/proveedores/registro/page";
import { VentasProvider } from "./context/VentasContext";
import { ProtectedRoute } from "./components/ventas/ProtectedRoute";
import LoginVentas from "./pages/ventas/LoginVentas";
import DashboardVentas from "./pages/ventas/DashboardVentas";
import NuevaVenta from "./pages/ventas/NuevaVenta";
import HistorialVentas from "./pages/ventas/HistorialVentas";
import PendientesVentas from "./pages/ventas/PendientesVentas";
import GastosVentas from "./pages/ventas/GastosVentas";
import BusinessDashboard from "./pages/ventas/BusinessDashboard";

// ── Módulo Contable Core (ERP) ──
import AccountingLayout from "./components/accounting/AccountingLayout";
import AccountingDashboard from "./pages/accounting/AccountingDashboard";
import ChartOfAccounts from "./pages/accounting/ChartOfAccounts";
import PettyCash from "./pages/accounting/PettyCash";
import JournalEntries from "./pages/accounting/JournalEntries";
import EquityDashboard from "./pages/accounting/EquityDashboard";
import Reports from "./pages/accounting/Reports";
import AccountsReceivable from "./pages/accounting/AccountsReceivable";
import AccountsPayable from "./pages/accounting/AccountsPayable";
import Payroll from "./pages/accounting/Payroll";
import AccountingLogin from "./pages/accounting/AccountingLogin";
import TaxCalendar from "./pages/accounting/TaxCalendar";
import BankReconciliation from "./pages/accounting/BankReconciliation";
import TaxCertificates from "./pages/accounting/TaxCertificates";
import FixedAssetsDepreciation from "./pages/accounting/FixedAssetsDepreciation";
import { ProtectedAccountingRoute } from "./components/accounting/ProtectedAccountingRoute";

// ── Extensiones Avanzadas NIIF & DIAN ──
import DashboardContable from "./pages/contabilidad/DashboardContable";
import AsientosPage from "./pages/contabilidad/AsientosPage";
import TercerosPage from "./pages/contabilidad/TercerosPage";
import TesoreriaPage from "./pages/contabilidad/TesoreriaPage";
import ExogenaPage from "./pages/contabilidad/ExogenaPage";
import GestionDocumentalPage from "./pages/contabilidad/GestionDocumentalPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <VentasProvider>
        <BrowserRouter>
          <RouteSeoSync />
          <WebDemandTracker />
          <div className="flex min-h-screen flex-col overflow-x-hidden">
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/soluciones" element={<SolutionsPage />} />
                <Route path="/erp-dian" element={<SeoLandingPage slug="/erp-dian" />} />
                <Route path="/agentes-ia" element={<SeoLandingPage slug="/agentes-ia" />} />
                <Route path="/gestion-documental-ley-594" element={<SeoLandingPage slug="/gestion-documental-ley-594" />} />
                <Route path="/control-patrimonial-cultura" element={<SeoLandingPage slug="/control-patrimonial-cultura" />} />
                <Route path="/neurodoc-tools" element={<SeoLandingPage slug="/neurodoc-tools" />} />
                <Route path="/desarrollo-web-ecommerce" element={<SeoLandingPage slug="/desarrollo-web-ecommerce" />} />
                <Route path="/marketing-digital" element={<SeoLandingPage slug="/marketing-digital" />} />
                <Route path="/nosotros" element={<AboutPage />} />
                <Route path="/portfolio" element={<Portfolio />} />
                <Route path="/talento-magdalena" element={<MagdalenaTalentPage />} />
                <Route path="/alianzas" element={<MagdalenaTalentPage />} />
                <Route path="/docs" element={<ApiDocs />} />
                <Route path="/dashboard/usage" element={<UsagePage />} />
                <Route path="/dashboard/billing" element={<BillingPage />} />
                <Route path="/dashboard/automations" element={<AutomationsPage />} />
                <Route path="/automations" element={<AutomationsPage />} />
                <Route path="/dashboard/analytics" element={<AnalyticsPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/marketplace" element={<MarketplacePage />} />
                <Route path="/marketplace/:domain" element={<MarketplacePage />} />
                <Route path="/admin/core-ai" element={<PersonalAgent />} />
                {/* ── Portal de Proveedores / Marketplace ── */}
                <Route path="/proveedores/registro" element={<ProviderRegistrationPage />} />
                <Route path="/:domain/proveedores/registro" element={<ProviderRegistrationPage />} />
                <Route path="/marketplace/proveedores/registro" element={<ProviderRegistrationPage />} />
                {/* ── Ventas ── */}
                <Route path="/ventas/login" element={<LoginVentas />} />
                <Route
                  path="/ventas"
                  element={
                    <ProtectedRoute>
                      <DashboardVentas />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/ventas/nueva"
                  element={
                    <ProtectedRoute>
                      <NuevaVenta />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/ventas/gastos"
                  element={
                    <ProtectedRoute>
                      <GastosVentas />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/ventas/pendientes"
                  element={
                    <ProtectedRoute>
                      <PendientesVentas />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/ventas/historial"
                  element={
                    <ProtectedRoute>
                      <HistorialVentas />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/ventas/business"
                  element={
                    <ProtectedRoute>
                      <BusinessDashboard />
                    </ProtectedRoute>
                  }
                />
                
                {/* ── Contabilidad (ERP NeuroLabs) ── */}
                <Route path="/contabilidad/login" element={<AccountingLogin />} />
                <Route
                  path="/contabilidad"
                  element={
                    <ProtectedAccountingRoute>
                      <AccountingLayout />
                    </ProtectedAccountingRoute>
                  }
                >
                  <Route index element={<AccountingDashboard />} />
                  <Route path="reportes" element={<Reports />} />
                  <Route path="patrimonio" element={<EquityDashboard />} />
                  <Route path="cuentas" element={<ChartOfAccounts />} />
                  <Route path="asientos" element={<JournalEntries />} />
                  <Route path="activos" element={<FixedAssetsDepreciation />} />
                  <Route path="facturacion" element={<AccountsReceivable />} />
                  <Route path="conciliacion" element={<BankReconciliation />} />
                  <Route path="cxp" element={<AccountsPayable />} />
                  <Route path="caja-menor" element={<PettyCash />} />
                  <Route path="impuestos" element={<TaxCalendar />} />
                  <Route path="certificados" element={<TaxCertificates />} />
                  <Route path="nomina" element={<Payroll />} />

                  {/* Nuevas Extensiones NIIF & DIAN */}
                  <Route path="terceros" element={<TercerosPage />} />
                  <Route path="exogena" element={<ExogenaPage />} />
                  <Route path="tesoreria" element={<TesoreriaPage />} />
                  <Route path="recibos" element={<TesoreriaPage />} />
                  <Route path="egresos" element={<TesoreriaPage />} />
                  <Route path="asientos-niif" element={<AsientosPage />} />
                  <Route path="periodos" element={<DashboardContable />} />
                  <Route path="centros-costos" element={<TercerosPage />} />
                  <Route path="documentos" element={<GestionDocumentalPage />} />
                  <Route path="gestion-documental" element={<GestionDocumentalPage />} />
                </Route>

                {/* ── Módulo Autónomo / Independiente de Gestión Documental & RRHH ── */}
                <Route path="/gestion-documental" element={<GestionDocumentalPage />} />
                <Route path="/documentos" element={<GestionDocumentalPage />} />

                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
          </div>
        </BrowserRouter>
      </VentasProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
