# Documentación Completa del Sistema — NeuroLabs ERP (Edición Ejecutiva v3.0.0)

**Empresa Titular:** `NEUROLABS TECH SOLUTIONS S.A.S.` (NIT `902100749-9`)  
**Versión Vigente:** `3.0.0`  
**Plataforma:** Aplicación de Escritorio Windows (Electron 34) + Interfaz Web React 19 / TypeScript + Persistencia Local + Sincronización Cloud Supabase (PostgreSQL REST).

---

## 1. Arquitectura General del Software

NeuroLabs ERP está construido bajo una arquitectura híbrida en **3 capas**:

1. **Capa de Presentación (Frontend React 19 + TypeScript + Tailwind CSS):**
   - Tipografía corporativa **Plus Jakarta Sans** + **JetBrains Mono** (`tabular-nums`) definida en [index.html](index.html), [src/index.css](src/index.css) y [tailwind.config.js](tailwind.config.js).
   - Enrutamiento modular centralizado por pestañas (`TabActiva`) en [src/App.tsx](src/App.tsx) y menú buscable en [src/components/layout/Sidebar.tsx](src/components/layout/Sidebar.tsx).
   - Estado reactivo global único en [src/db/store.ts](src/db/store.ts) respaldado automáticamente en `localStorage` (`neurolabs_erp_state_v2`) y sincronizable con Supabase.

2. **Capa de Servicios de Dominio (Contabilidad, DIAN, PDF y Supabase):**
   - **Contabilidad y Finanzas** ([src/services/accounting/](src/services/accounting/)): Partida doble automática PUC Colombia, Estados Financieros NIIF, Peritaje Forense, Reparto 60/40, Formularios 300/350, Exógena y Simulador/Planificador de Inversión con Inventario Vivo.
   - **Facturación y Documentos DIAN UBL 2.1** ([src/services/dian/](src/services/dian/)): Generadores XML, cálculo SHA-384 de CUFE/CUDE/CUNE/`SoftwareSecurityCode`, código QR, simulador sandbox y puente IPC hacia Electron.
   - **Reportería Ejecutiva PDF** ([src/services/pdf/](src/services/pdf/)): Sistema visual unificado en [pdfExecutiveTheme.ts](src/services/pdf/pdfExecutiveTheme.ts) compartido por los generadores PDF de todas las dependencias.
   - **Sincronización Nube** ([src/services/supabase/supabaseClient.ts](src/services/supabase/supabaseClient.ts)): Cliente REST PostgREST sin dependencias externas (`pushAllData`, `pullAllData`, `deleteRecord`, `clearTransactionalTables`).

3. **Capa Nativa Desktop (Electron 34 / Node.js):**
   - Proceso principal en [electron/main.js](electron/main.js) y puente seguro `contextBridge` en [electron/preload.js](electron/preload.js).
   - Motor criptográfico y SOAP WCF oficial en [electron/dianClient.js](electron/dianClient.js) para conexión directa con la DIAN (XAdES-BES, PKZIP en memoria con `zlib.crc32` y WS-Security SOAP 1.2).

---

## 2. Inventario Completo de Archivos y Responsabilidades

### 2.1 Raíz y Desktop (Electron)
- [package.json](package.json): Dependencias, scripts de desarrollo/compilación y configuración de `electron-builder` (instalador NSIS y ejecutable portátil).
- [electron/main.js](electron/main.js): Ventana principal, manejo de archivos locales, diálogos nativos, logs de depuración y handlers IPC `dian-*`.
- [electron/preload.js](electron/preload.js): Expone `window.electronAPI` (incluyendo `window.electronAPI.dian`).
- [electron/dianClient.js](electron/dianClient.js): Cliente nativo DIAN en Node.js (CommonJS): extracción `.p12`/`.pfx`, firma `XAdES-BES`, compresión `.zip`, sobre `WS-Security` + `WS-Addressing` y llamadas HTTPS a `WcfDianCustomerServices.svc`.

### 2.2 Núcleo de Datos y Tipos
- [src/types/index.ts](src/types/index.ts): Todas las interfaces TypeScript (`AppState`, `Empresa`, `DianConfig`, `Factura`, `NotaCredito`, `NotaDebito`, `EventoRadian`, `DocumentoSoporte`, `LiquidacionNomina`, `MovimientoTesoreria`, `GastoCajaMenor`, `FondoCajaMenor`, `VentaRapida`, `EscenarioSimulador`, `ActaAsambleaResumen`, `Accionista`, `CuentaPuc`, `AsientoContable`, etc.).
- [src/db/initialData.ts](src/db/initialData.ts): Plan Único de Cuentas base (`PUC_COLOMBIA_BASE`), accionistas constituyentes (`ACCIONISTAS_INICIALES`), fondo inicial de caja menor (`FONDO_CAJA_MENOR_INICIAL`), usuarios base y `ESTADO_INICIAL`.
- [src/db/store.ts](src/db/store.ts): Store principal (`useAppStore`) con toda la lógica transaccional, auditoría, persistencia y sincronización.

### 2.3 Motores Contables y Financieros (`src/services/accounting/`)
- [doubleEntry.ts](src/services/accounting/doubleEntry.ts): Generación automática de asientos balanceados por partida doble para ventas, notas crédito/débito, compras, documento soporte, nómina, tesorería, ventas rápidas, reembolsos de caja menor, depreciación y cierre anual.
- [reports.ts](src/services/accounting/reports.ts): Cálculo en tiempo real de `Balance de Comprobación`, `Estado de Resultados (PyG)` y `Balance General` a partir de `puc` y `asientos`.
- [profitProjection.ts](src/services/accounting/profitProjection.ts): Depuración integral de ingresos menos costos/gastos/vales pendientes y cálculo del reparto `60% Empresa / 40% Socios` según participación accionaria.
- [financialForensics.ts](src/services/accounting/financialForensics.ts): Auditoría financiera automática (`ejecutarPeritajeFinanciero`), cálculo de liquidez, razones financieras, trazabilidad de soportes y dictamen general de asamblea.
- [investmentSimulator.ts](src/services/accounting/investmentSimulator.ts): Motor de proyecciones (`simularInversionYAhorro`) con inventario vivo por ítem, recompras automáticas por lote, estrategias (`FIJA`, `CRECIMIENTO_VENTAS`, `REINVERSION_INCREMENTO`), gastos automáticos (`% variable + PUC 51xx real`), comparativa de estrategias (`compararEstrategiasEscenario`), rentabilidad unitaria (`analizarUnitEconomics`) y dictamen automático (`generarDictamenProyeccion`).
- [taxFormsEngine.ts](src/services/accounting/taxFormsEngine.ts): Borradores tributarios DIAN Formulario `300` (IVA), Formulario `350` (Retención en la Fuente) e ICA territorial.
- [exogenaExport.ts](src/services/accounting/exogenaExport.ts): Generación de Medios Magnéticos DIAN (Formatos `1001`, `1007`, `1008`, `1009`).

### 2.4 Servicios DIAN (`src/services/dian/`)
- [cufe.ts](src/services/dian/cufe.ts): `calcularCufe`, `calcularCude` y `calcularSoftwareSecurityCode` (`SHA-384(SoftwareID + PIN + Numero)`).
- [cude.ts](src/services/dian/cude.ts): Cálculo de CUDE y CUNE (Nómina Electrónica).
- [dvCalculator.ts](src/services/dian/dvCalculator.ts): Cálculo oficial del Dígito de Verificación (DV) del NIT en Colombia.
- [qrGenerator.ts](src/services/dian/qrGenerator.ts): Construcción de cadena QR oficial DIAN y generación de imagen QR Base64.
- [ublBuilder.ts](src/services/dian/ublBuilder.ts), [creditNoteBuilder.ts](src/services/dian/creditNoteBuilder.ts), [debitNoteBuilder.ts](src/services/dian/debitNoteBuilder.ts), [documentoSoporteBuilder.ts](src/services/dian/documentoSoporteBuilder.ts), [radianEventsBuilder.ts](src/services/dian/radianEventsBuilder.ts), [payrollBuilder.ts](src/services/dian/payrollBuilder.ts): Generadores XML UBL 2.1.
- [signer.ts](src/services/dian/signer.ts): `inspeccionarCertificadoP12`, `firmarXmlDian` (respaldo local) y `firmarXmlDianReal` (firma XAdES-BES real vía Electron).
- [dianBridge.ts](src/services/dian/dianBridge.ts): Wrapper tipado hacia `window.electronAPI.dian` (`testConnectionDianDirecto`, `signXmlDianDirecto`, `sendDocumentDianDirecto`, `getStatusDianDirecto`, `getNumberingRangeDianDirecto`, `getXmlByKeyDianDirecto`).
- [dianSoap.ts](src/services/dian/dianSoap.ts) y [dianSimulator.ts](src/services/dian/dianSimulator.ts): Enrutamiento automático entre Entorno de Pruebas local (`usarSimuladorDian: true`) y Transmisión Directa WCF DIAN (`usarSimuladorDian: false`).

### 2.5 Generadores de Informes PDF (`src/services/pdf/`)
- [pdfExecutiveTheme.ts](src/services/pdf/pdfExecutiveTheme.ts): Tema gráfico unificado (`drawExecutiveHeader`, `drawExecutiveKpis`, `drawExecutiveSignatures`, `drawExecutiveFooter`, `EXEC_TABLE_STYLES`, `EXEC_COLORS`).
- [invoicePdf.ts](src/services/pdf/invoicePdf.ts): Representación gráfica oficial de Factura Electrónica con QR y CUFE.
- [creditNotePdf.ts](src/services/pdf/creditNotePdf.ts): Nota Crédito Electrónica.
- [quotePdf.ts](src/services/pdf/quotePdf.ts): Cotización comercial.
- [supportDocPdf.ts](src/services/pdf/supportDocPdf.ts): Documento Soporte Electrónico (No Obligados).
- [payrollSlipPdf.ts](src/services/pdf/payrollSlipPdf.ts): Desprendible de Nómina Electrónica.
- [treasuryReceiptPdf.ts](src/services/pdf/treasuryReceiptPdf.ts): Actas de Aporte (`ACT-`), Recibos de Caja (`RC-`), Comprobantes de Egreso (`CE-`) y Traslados (`TR-`).
- [pettyCashPdf.ts](src/services/pdf/pettyCashPdf.ts): Planilla de arqueo y legalización de Caja Menor.
- [adminExpensesReportPdf.ts](src/services/pdf/adminExpensesReportPdf.ts): Reporte consolidado de Gastos Administrativos (Clase 51).
- [quickIncomeReportPdf.ts](src/services/pdf/quickIncomeReportPdf.ts): Reporte interno de ingresos rápidos y participaciones (%).
- [financialStatementsPdf.ts](src/services/pdf/financialStatementsPdf.ts): Balance General y Estado de Resultados Integral (PyG) certificado (Art. 37 Ley 222 de 1995).
- [shareholderLedgerPdf.ts](src/services/pdf/shareholderLedgerPdf.ts): Libro Oficial de Accionistas y composición de capital.
- [profitDistributionPdf.ts](src/services/pdf/profitDistributionPdf.ts): Informe de depuración integral y reparto 60/40.
- [assemblyReportPdf.ts](src/services/pdf/assemblyReportPdf.ts): Acta formal de Asamblea General y Dictamen Pericial.
- [investmentPlanPdf.ts](src/services/pdf/investmentPlanPdf.ts): Dossier ejecutivo multipágina de proyecciones financieras con gráfica vectorial.
- [retentionCertificatePdf.ts](src/services/pdf/retentionCertificatePdf.ts): Certificados de Retención en la Fuente (Art. 381 E.T.).

---

## 3. Catálogo de los 28 Módulos Activos (`TabActiva`)

| Grupo | `TabActiva` | Componente | Función Principal |
| :--- | :--- | :--- | :--- |
| **Ventas** | `dashboard` | `DashboardView.tsx` | Resumen Gerencial, liquidez real y Centro de Informes PDF por dependencia |
| **Ventas** | `facturacion` | `InvoicesListView.tsx` | Emisión, detalle XML/PDF, filtros y sincronización/retransmisión directa DIAN |
| **Ventas** | `notas_credito` | `CreditNotesView.tsx` | Devoluciones/anulaciones con CUDE y reversión contable |
| **Ventas** | `notas_debito` | `DebitNotesView.tsx` | Intereses/ajustes por mayor valor con CUDE |
| **Ventas** | `cotizaciones` | `QuotesView.tsx` | Propuestas comerciales convertibles a factura |
| **Compras** | `compras` | `PurchasesView.tsx` | Facturas de proveedores, CxP, retenciones y abonos |
| **Compras** | `radian` | `RadianEventsView.tsx` | Eventos RADIAN 030, 032, 033 (Res. 000085) |
| **Compras** | `soporte_doc` | `SupportDocView.tsx` | Documento Soporte electrónico a no obligados a facturar |
| **Talento** | `nomina` | `PayrollView.tsx` | Empleados, liquidación salarial, prestaciones, CUNE y desprendible PDF |
| **Finanzas** | `tesoreria` | `TreasuryView.tsx` | Cajas/Bancos, Actas de Aporte, Ingresos Rápidos (%), Gastos Adm. y Caja Menor |
| **Finanzas** | `conciliacion` | `BankReconciliationView.tsx` | Cruce de extractos bancarios contra cuenta `111005` |
| **Finanzas** | `puc` | `PucTreeView.tsx` | Árbol PUC Colombia con saldos en vivo |
| **Finanzas** | `asientos` | `AccountingEntriesView.tsx` | Libro Diario, asientos automáticos y manuales balanceados |
| **Finanzas** | `reportes` | `FinancialReportsView.tsx` | Balance General, PyG, Comprobación, Accionistas y Proyección 60/40 |
| **Finanzas** | `asamblea` | `AssemblyAndForensicsView.tsx` | Quórum, auditoría forense, historial de actas en BD y Acta PDF |
| **Finanzas** | `simulador` | `InvestmentSimulatorView.tsx` | Planeación con stock vivo, crecimiento, gastos auto PUC 51, SVG, Excel y PDF |
| **Finanzas** | `cierre_fiscal` | `FiscalClosingView.tsx` | Cierre contable de cuentas nominales (4, 5, 6) hacia `3605`/`3610` |
| **Impuestos** | `impuestos_dian` | `TaxFormsView.tsx` | Borradores Formulario 300 (IVA), 350 (Retenciones) e ICA |
| **Impuestos** | `exogena` | `ExogenaView.tsx` | Exportación de Medios Magnéticos (1001, 1007, 1008, 1009) |
| **Impuestos** | `certificados_tributarios` | `TaxCertificatesView.tsx` | Generador de Certificados de Retención por tercero |
| **Control** | `terceros` | `ContactsListView.tsx` | Clientes y proveedores con cálculo de DV |
| **Control** | `inventario` | `ProductsListView.tsx` | Catálogo de productos/servicios, IVA y cuentas PUC |
| **Control** | `kardex_activos` | `AssetsAndKardexView.tsx` | Kardex promedio ponderado y depreciación de activos fijos |
| **Control** | `auditoria` | `AuditLogView.tsx` | Bitácora de auditoría y gestión de usuarios/roles |
| **Control** | `config_empresa` | `CompanySettingsView.tsx` | Datos legales, NIT, CIIU y domicilio fiscal |
| **Control** | `config_dian` | `DianSettingsView.tsx` | Certificado `.p12`, SoftwareID/PIN, prueba TLS/WCF, `GetNumberingRange` y `GetStatus` |
| **Control** | `supabase` | `SupabaseConfigView.tsx` | Credenciales PostgreSQL REST, script SQL oficial y sincronización |
| **Control** | `respaldos` | `BackupView.tsx` | Exportación e importación de copias de seguridad JSON |

---

## 4. Base de Datos en la Nube (Supabase)

El esquema SQL oficial se encuentra en [supabase_schema.sql](supabase_schema.sql), [supabase_migration_tesoreria_cajamenor_accionistas.sql](supabase_migration_tesoreria_cajamenor_accionistas.sql) y completo dentro de [SupabaseConfigView.tsx](src/components/database/SupabaseConfigView.tsx).

Tablas principales sincronizadas en `SupabaseService`:
`empresa_config`, `dian_config`, `puc`, `terceros`, `productos`, `facturas`, `notas_credito`, `notas_debito`, `eventos_radian`, `compras`, `documentos_soporte`, `empleados`, `nominas`, `cotizaciones`, `movimientos_tesoreria`, `fondo_caja_menor`, `gastos_caja_menor`, `ventas_rapidas`, `proyectos_inversion`, `actas_asamblea`, `kardex`, `activos_fijos`, `partidas_extracto`, `asientos_contables`, `accionistas`, `movimientos_accionarios`, `usuarios`, `auditoria_logs`.

> **Diseño clave:** La mayoría de tablas incluyen una columna `datos JSONB` que almacena el objeto completo del dominio, permitiendo agregar nuevas propiedades opcionales en TypeScript sin romper compatibilidad con Supabase.

---

## 5. Compilación y Despliegue en Windows

```powershell
# 1. Verificación estricta de tipos y compilación Vite
npx.cmd tsc --noEmit
npm run build

# 2. Empaquetado Desktop (cerrar primero instancias abiertas y limpiar win-unpacked)
Get-Process -Name "NeuroLabs*" -ErrorAction SilentlyContinue | Stop-Process -Force
if (Test-Path "release\win-unpacked") { Remove-Item -Recurse -Force "release\win-unpacked" }
npx.cmd electron-builder --win
```

Los artefactos generados quedan en `release/`:
- `release\NeuroLabs ERP Contable Setup <version>.exe` (Instalador Windows NSIS)
- `release\NeuroLabs ERP Contable <version>.exe` (Ejecutable portátil)
- `release\win-unpacked\` (Binario desempaquetado)
