# 00. NeuroLabs ERP Contable (`v3.4.1`) — Documentación Oficial Técnica y Funcional

> **Documento Maestro del Producto Principal.** Describe la arquitectura real, reglas de negocio, seguridad por roles, motor de partida doble, integración criptográfica DIAN, ecosistema PDF y los **31 módulos** (`TabActiva`) del Software Contable de **NEUROLABS TECH SOLUTIONS S.A.S.**

| Atributo | Valor verificado en código |
| :--- | :--- |
| **Paquete / Versión** | `neurolabs-erp-contable` · `v3.4.1` (`package.json`) |
| **Runtime de escritorio** | Electron `^34.2.0` (`electron/main.js`, `electron/preload.js`, `electron/dianClient.js`) |
| **Frontend UI** | React `^19.0.0` + TypeScript `^5.7.3` + Vite `^6.1.0` + TailwindCSS `^3.4.17` |
| **Librerías clave** | `jspdf ^2.5.2`, `jspdf-autotable ^3.8.4`, `node-forge ^1.3.1`, `fast-xml-parser ^4.5.1`, `qrcode ^1.5.4`, `sql.js ^1.12.0` |
| **Distribución Windows** | `electron-builder` NSIS (`Setup 3.4.1.exe`) y Portable (`3.4.1.exe`) en `release/` (`appId: com.neurolabs.erp`) |
| **Perfiles normativos soportados** | `PRIVADO_PYME` (PUC Colombia + NIIF) y `PUBLICO_ALCALDIA` (CGN Res. 533 + NICSP + CCPET) |

---

## 1. Arquitectura Oficial en 4 Capas Reales

```text
┌────────────────────────────────────────────────────────────────────────────┐
│ CAPA 1: INTERFAZ Y CONTROL DE ACCESO (React Renderer - src/components/)   │
│  LoginView -> App.tsx (Timeout inactividad + Heartbeat Cloud cada 3 min)   │
│  Sidebar.tsx (31 TabActiva filtradas por perfilNormativo y rbac.ts)        │
└───────────────────────────────┬──────────────────────────┬─────────────────┘
                                │                          │ window.electronAPI
┌───────────────────────────────▼──────────┐  ┌────────────▼─────────────────┐
│ CAPA 2: ESTADO Y MOTORES DE NEGOCIO      │  │ CAPA 3: ELECTRON MAIN & DIAN │
│  src/db/store.ts (useAppStore)           │  │  electron/main.js + preload  │
│  - doubleEntry.ts (12 asientos auto)     │  │  electron/dianClient.js:     │
│  - reports.ts / financialForensics.ts    │  │   - parseP12 + XAdES-BES     │
│  - taxFormsEngine.ts / exogenaExport.ts  │  │   - PKZIP + WS-Security SOAP │
│  - investmentSimulator.ts / projection   │  │   - vpfe[-hab].dian.gov.co   │
│  - publicBudgetEngine / publicReports    │  │   - AppData/NeurolabsData    │
│  - 17 generadores PDF (pdfExecutiveTheme)│  │   - Diálogos nativos OS      │
└───────────────────────────────┬──────────┘  └──────────────────────────────┘
                                │
┌───────────────────────────────▼────────────────────────────────────────────┐
│ CAPA 4: PERSISTENCIA HÍBRIDA LOCAL + NUBE 24/7                            │
│  Local inmediato: localStorage ('neurolabs_erp_state_v2') + JSON AppData   │
│  Nube primaria:   NeonWorkerService -> Worker neurolabs-erp-cloud (JWT)    │
│  Nube alterna:    SupabaseService (PostgreSQL JSONB)                       │
└────────────────────────────────────────────────────────────────────────────┘
```

### 1.1 Capa 1 — Interfaz, Sesión y Control de Acceso (RBAC)
- **Autenticación y Sesión (`src/components/auth/LoginView.tsx`, `src/App.tsx`):**
  - Valida credenciales locales o contra `neurolabs-erp-cloud` (`iniciarSesionCloudNeon`), guarda sesión en `localStorage` o `sessionStorage` (`neurolabs_erp_session_v1`).
  - **Cierre automático por inactividad:** temporizador configurable (`inactividadMinutos`, defecto `15` min) con aviso regresivo de 60 segundos antes del cierre automático.
  - **Heartbeat SaaS cada 3 minutos:** consulta `NeonWorkerService.checkSession` para verificar vigencia de licencia, plan, mensajes administrativos y revocación remota de sesión.
- **Matriz de Roles (`src/services/auth/rbac.ts` -> `verificarPermisoModulo`):**
  - **`ADMIN`**: acceso completo a los 31 módulos.
  - **`CONTADOR`**: acceso contable, tributario, nómina, asamblea y reportes; bloqueado en 4 módulos administrativos (`supabase`, `config_empresa`, `config_dian`, `auditoria`).
  - **`AUXILIAR`**: operación diaria (facturación, notas, cotizaciones, compras, RADIAN, documento soporte, terceros, inventario, kardex/activos, PUC, asientos, tesorería, conciliación, rentas municipales `pub_tributario`, respaldos); bloqueado en 15 módulos sensibles/directivos (`supabase`, `config_empresa`, `config_dian`, `auditoria`, `respaldos`, `asamblea`, `simulador`, `cierre_fiscal`, `nomina`, `impuestos_dian`, `exogena`, `certificados_tributarios`, `reportes`, `pub_presupuesto`, `pub_control`).

### 1.2 Capa 2 — Estado Global y Motores Contables/Financieros
- **Store central (`src/db/store.ts` -> `useAppStore`):**
  - Mantiene todo el estado operativo en `AppState` (`src/types/index.ts`), asegurando compatibilidad hacia atrás con respaldos JSON anteriores y preservando cuentas PUC base y accionistas constituyentes (`ACCIONISTAS_INICIALES`).
  - Cada mutación invoca `emitirCambios()`: guarda síncronamente en `localStorage` (`neurolabs_erp_state_v2`), escribe `NeurolabsData/neurolabs_database.json` en Electron y sincroniza en segundo plano con `NEON_WORKER` o `SUPABASE`.
- **Motor de Partida Doble (`src/services/accounting/doubleEntry.ts`):**
  - Garantiza `totalDebito === totalCredito` en cada operación financiera mediante 12 generadores dedicados:
    1. `generarAsientoFacturaVenta`
    2. `generarAsientoNotaCredito`
    3. `generarAsientoNotaDebito`
    4. `generarAsientoCompra`
    5. `generarAsientoNomina`
    6. `generarAsientoCierreAnual`
    7. `generarAsientoDepreciacion`
    8. `generarAsientoDocumentoSoporte`
    9. `generarAsientoTesoreria`
    10. `generarAsientoVentaRapida`
    11. `generarAsientoConsolidacionPos`
    12. `generarAsientoReembolsoCajaMenor`
- **Motores Analíticos y Normativos (`src/services/accounting/`):**
  - `reports.ts`: `calcularBalanceComprobacion`, `calcularEstadoResultados`, `calcularBalanceGeneral`.
  - `financialForensics.ts`: `ejecutarPeritajeFinanciero` (indicadores, puntaje de integridad, hallazgos, trazabilidad pericial por comprobante y reparto 60/40).
  - `profitProjection.ts`: `calcularProyeccionLiquidezYUtilidades`.
  - `investmentSimulator.ts`: `simularInversionYAhorro`, `compararEstrategiasEscenario`, `analizarUnitEconomics`, `generarDictamenProyeccion`.
  - `taxFormsEngine.ts`: `calcularFormulario300Iva`, `calcularFormulario350ReteFuente`, `calcularIcaMunicipal`.
  - `exogenaExport.ts`: formatos `1001`, `1007`, `1008`, `1009` y `exportarAFormatoCsv`.
  - `publicBudgetEngine.ts` y `publicReportsExport.ts`: cadena presupuestal CCPET (CDP/RP/Obligación/OP), asientos NICSP, lector `parsearArchivoAsobancaria`, y archivos planos `CHIP`, `FUT`, `SIA`, `SECOP II` y `PILA`.

### 1.3 Capa 3 — Proceso Electron Main y Motor DIAN Nativo
- **`electron/main.js` y `electron/preload.js`:**
  - Ejecuta `BrowserWindow` con `contextIsolation: true` y `nodeIntegration: false`, exponiendo `window.electronAPI`.
  - Canales IPC generales: `get-app-info`, `save-local-file`, `load-local-file`, `export-dialog`, `import-dialog`, `open-external-url`.
  - Canales IPC DIAN (`window.electronAPI.dian` <-> `src/services/dian/dianBridge.ts`):
    - `dian-test-connection` (`testDianConnection`)
    - `dian-sign-xml` (`signXmlXadesBes`)
    - `dian-send-document` (`sendDocumentToDian`)
    - `dian-get-status` (`getDianStatus`)
    - `dian-get-numbering-range` (`getDianNumberingRange`)
    - `dian-get-xml-by-key` (`getDianXmlByDocumentKey`)
- **Builders XML, Criptografía y Códigos DIAN (`src/services/dian/` + `electron/dianClient.js`):**
  - Generación UBL 2.1: `ublBuilder.ts` (Factura `01`), `creditNoteBuilder.ts` (`91`), `debitNoteBuilder.ts` (`92`), `documentoSoporteBuilder.ts`, `radianEventsBuilder.ts` (`030`/`032`/`033`/`034`), `payrollBuilder.ts` (Nómina Individual).
  - Huellas criptográficas: `calcularCufe`, `calcularCude`, `calcularCune`, `calcularSoftwareSecurityCode` (SHA-384), `construirCadenaQr` + `generarImagenQrBase64`, `calcularDigitoVerificacion`.
  - `electron/dianClient.js`: lee certificado `.p12`/`.pfx` con `node-forge`, firma con **XAdES-BES**, empaqueta ZIP (`buildSingleFileZipBuffer`) y transmite por **SOAP WS-Security** hacia DIAN Habilitación (`vpfe-hab.dian.gov.co`) o Producción (`vpfe.dian.gov.co`) evitando CORS. Incluye modo pruebas local (`dianSimulator.ts`) cuando `usarSimuladorDian` está activo.

### 1.4 Capa 4 — Ecosistema de Reportes PDF Institucionales (`src/services/pdf/`)
Todos los PDF usan el sistema visual compartido de `pdfExecutiveTheme.ts` (`drawExecutiveHeader`, `drawExecutiveKpis`, `drawExecutiveSignatures`, `drawExecutiveFooter`):
- `invoicePdf.ts`, `creditNotePdf.ts`, `quotePdf.ts`, `supportDocPdf.ts`
- `treasuryReceiptPdf.ts`, `pettyCashPdf.ts`, `quickIncomeReportPdf.ts`, `adminExpensesReportPdf.ts`
- `payrollSlipPdf.ts`, `retentionCertificatePdf.ts`
- `financialStatementsPdf.ts`, `shareholderLedgerPdf.ts`, `profitDistributionPdf.ts`, `assemblyReportPdf.ts`, `investmentPlanPdf.ts`
- `publicSectorPdf.ts` (`generarPdfCDP`, `generarPdfRP`, `generarPdfOrdenPagoPublica`)

---

## 2. Catálogo Meticuloso de Módulos (Técnico + Funcional — 31 Módulos)

### A. Ventas y Facturación Electrónica (5 módulos)

| ID (`TabActiva`) | Módulo UI | Archivos clave | Qué hace funcionalmente y qué genera técnicamente |
| :--- | :--- | :--- | :--- |
| `dashboard` | Resumen Gerencial | `DashboardView.tsx`, `reports.ts`, `financialForensics.ts` | Tablero ejecutivo con KPIs de facturación total, IVA recaudado, facturas aceptadas DIAN, cartera pendiente, liquidez, descarga directa de paquetes PDF (Balance/PyG, Asamblea, Caja Menor, Accionistas) y accesos rápidos por módulo. |
| `facturacion` | Facturas Electrónicas | `InvoicesListView.tsx`, `NewInvoiceModal.tsx`, `InvoiceDetailModal.tsx`, `ublBuilder.ts`, `invoicePdf.ts` | Crea facturas de venta con múltiples ítems, cálculo de IVA/retenciones, vencimientos y forma de pago. Genera CUFE, QR, XML UBL 2.1 (`01`), firma XAdES-BES, transmite a DIAN (`SendBillSync`/`SendTestSetAsync`), permite reintentar/consultar `TrackId`, produce PDF y registra `generarAsientoFacturaVenta`. |
| `notas_credito` | Notas Crédito DIAN | `CreditNotesView.tsx`, `creditNoteBuilder.ts`, `creditNotePdf.ts` | Anulación o devolución parcial/total referenciada a una factura existente con motivos DIAN (`1` a `5`). Calcula CUDE, genera XML UBL (`91`), firma y envía a DIAN, exporta PDF y contabiliza reversión vía `generarAsientoNotaCredito`. |
| `notas_debito` | Notas Débito DIAN | `DebitNotesView.tsx`, `debitNoteBuilder.ts` | Ajustes por mayor valor, intereses de mora o cobros adicionales (`MotivoNotaDebitoDian`: `1` a `4`) sobre factura. Genera CUDE y XML UBL (`92`), transmite a DIAN y genera `generarAsientoNotaDebito`. |
| `cotizaciones` | Cotizaciones | `QuotesView.tsx`, `quotePdf.ts` | Gestiona propuestas comerciales con vigencia, términos y PDF corporativo (`generarPdfCotizacion`). Permite convertir una cotización aprobada directamente a factura electrónica (`convertirCotizacionAFactura`). |

### B. Compras, Proveedores y RADIAN (3 módulos)

| ID (`TabActiva`) | Módulo UI | Archivos clave | Qué hace funcionalmente y qué genera técnicamente |
| :--- | :--- | :--- | :--- |
| `compras` | Compras y Gastos (CxP) | `PurchasesView.tsx`, `store.ts` (`registrarCompra`, `pagarCompra`) | Registra facturas recibidas de proveedores, controla saldos pendientes (Cuentas por Pagar), calcula retenciones y permite abonos/pagos. Genera asiento de causación con `generarAsientoCompra`. |
| `radian` | Eventos RADIAN | `RadianEventsView.tsx`, `radianEventsBuilder.ts` | Emite eventos de título valor electrónico sobre facturas de compra a crédito ante la DIAN: Acuse de recibo (`030`), Recibo del bien/servicio (`032`), Aceptación expresa (`033`) o Reclamo (`034`) usando `SendEventUpdateStatus`. |
| `soporte_doc` | Documento Soporte | `SupportDocView.tsx`, `documentoSoporteBuilder.ts`, `supportDocPdf.ts` | Soporta adquisiciones con personas no obligadas a facturar (Resolución DIAN 167). Genera CUDS, XML Documento Soporte, PDF institucional (`generarPdfDocumentoSoporte`) y contabiliza vía `generarAsientoDocumentoSoporte`. |

### C. Talento Humano (1 módulo)

| ID (`TabActiva`) | Módulo UI | Archivos clave | Qué hace funcionalmente y qué genera técnicamente |
| :--- | :--- | :--- | :--- |
| `nomina` | Nómina Electrónica | `PayrollView.tsx`, `payrollBuilder.ts`, `payrollSlipPdf.ts` | Administra colaboradores en dos modalidades: **Nómina Fija** (salario base, auxilio de transporte, horas extras, salud, pensión, ARL, parafiscales y prestaciones) o **Tarifa por Proyecto / Honorarios**. Genera desprendible PDF (`generarPdfDesprendibleNomina`), XML de Nómina Electrónica con CUNE y asiento con `generarAsientoNomina`. |

### D. Finanzas, Contabilidad, Asamblea y Planeación (8 módulos)

| ID (`TabActiva`) | Módulo UI | Archivos clave | Qué hace funcionalmente y qué genera técnicamente |
| :--- | :--- | :--- | :--- |
| `tesoreria` | Tesorería, Cajas y Bancos | `TreasuryView.tsx`, `CashMovementModal.tsx`, `PettyCashExpenseModal.tsx`, `PettyCashConfigModal.tsx`, 4 PDFs | Centraliza saldos reales derivados de `asientos` + `puc` en Caja General (`110505`), Caja Menor (`110510`) y Bancos (`111005`). Posee 4 sub-vistas: **Movimientos** (Recibos de Caja y Comprobantes de Egreso con `generarAsientoTesoreria`), **Ingresos Rápidos / Participación (%)** (`generarAsientoVentaRapida` y consolidación POS), **Gastos Administrativos** (PDF soporte) y **Caja Menor** (vales `PENDIENTE_REEMBOLSO`, conversión a Documento Soporte y reembolso con `generarAsientoReembolsoCajaMenor`). |
| `conciliacion` | Conciliación Bancaria | `BankReconciliationView.tsx`, `store.ts` | Carga/agrega partidas del extracto bancario (`PartidaExtracto`) y las cruza manualmente o por coincidencia contra movimientos registrados en tesorería/contabilidad (`conciliarPartidaExtracto`). |
| `puc` | Plan de Cuentas (PUC) | `PucTreeView.tsx`, `initialData.ts`, `publicCatalogs.ts` | Navegador jerárquico por clases, grupos, cuentas y subcuentas con saldos acumulados en vivo. Cambia automáticamente entre `PUC_COLOMBIA_BASE` (privado) y `CUENTAS_CGN_RES_533` (alcaldía). |
| `asientos` | Libro Diario y Asientos | `AccountingEntriesView.tsx`, `NewEntryModal.tsx` | Visor cronológico y buscador de comprobantes contables manuales y automáticos. Permite crear comprobantes manuales validando estrictamente que `totalDebito === totalCredito` antes de guardar. |
| `reportes` | Estados Financieros (PyG) | `FinancialReportsView.tsx`, `ShareholderMovementModal.tsx`, `ProfitProjectionPanel.tsx`, `reports.ts` | Emite Balance de Comprobación, Balance General, Estado de Resultados (PyG), Libro e historial de Accionistas (aportes, compra de acciones, capital suscrito/pagado) y Proyección de Liquidez/Utilidades, todos exportables a PDF certificado. |
| `asamblea` | Junta de Socios y Auditoría | `AssemblyAndForensicsView.tsx`, `financialForensics.ts`, `assemblyReportPdf.ts` | Consola ejecutiva de gobernanza con 4 sub-pestañas: **Indicadores** (solvencia, endeudamiento, margen), **Peritaje Forense** (`ejecutarPeritajeFinanciero`: clasifica movimientos en DIAN / Interno / Sin soporte, puntaje de integridad %), **Proyección 60/40** (retención empresarial vs distribución societaria) y **Actas de Asamblea** con generación de Dossier PDF y guardado histórico (`actasAsamblea`). |
| `simulador` | Planeación e Inversión | `InvestmentSimulatorView.tsx`, `investmentSimulator.ts`, `investmentPlanPdf.ts` | Modelador financiero multi-período para metas de compra, lotes de inventario/reventa y equipos productivos. Evalúa estrategias de reinversión, prorrateo de gastos fijos reales de contabilidad, unit economics, dictamen de viabilidad y exporta Plan de Inversión en PDF (`escenariosSimulador`). |
| `cierre_fiscal` | Cierre Contable Anual | `FiscalClosingView.tsx`, `doubleEntry.ts` | Ejecuta el cierre de cuentas temporales (clases 4 ingresos, 5 gastos, 6/7 costos) trasladando el resultado neto hacia la utilidad o pérdida del ejercicio (`generarAsientoCierreAnual`). |

### E. Impuestos y Obligaciones DIAN (3 módulos)

| ID (`TabActiva`) | Módulo UI | Archivos clave | Qué hace funcionalmente y qué genera técnicamente |
| :--- | :--- | :--- | :--- |
| `impuestos_dian` | Declaraciones (300 / 350 / ICA) | `TaxFormsView.tsx`, `taxFormsEngine.ts` | Calcula automáticamente borradores tributarios por bimestre o mes desde los asientos y documentos reales: **Formulario 300 IVA**, **Formulario 350 Retención en la Fuente** e **ICA Municipal**. |
| `exogena` | Medios Magnéticos (Exógena) | `ExogenaView.tsx`, `exogenaExport.ts` | Consolida y valida datos por NIT y concepto para los formatos DIAN **1001** (Pagos y retenciones), **1007** (Ingresos recibidos), **1008** (Cuentas por cobrar) y **1009** (Cuentas por pagar), exportables a CSV. |
| `certificados_tributarios` | Certificados de Retención | `TaxCertificatesView.tsx`, `retentionCertificatePdf.ts` | Consolida retenciones practicadas por tercero y año gravable (Art. 381 E.T.) y genera certificado PDF firmado con detalle de bases y montos retenidos. |

### F. Catálogos, Infraestructura y Control (8 módulos)

| ID (`TabActiva`) | Módulo UI | Archivos clave | Qué hace funcionalmente y qué genera técnicamente |
| :--- | :--- | :--- | :--- |
| `terceros` | Clientes y Proveedores | `ContactsListView.tsx`, `ContactModal.tsx`, `dvCalculator.ts` | CRUD unificado de terceros (clientes, proveedores, contratistas, contribuyentes) con cálculo y validación automática de Dígito de Verificación (DV) colombiano (`calcularDigitoVerificacion`) y régimen tributario. |
| `inventario` | Productos y Servicios | `ProductsListView.tsx`, `ProductModal.tsx` | Catálogo maestro de ítems facturables y servicios con SKU, unidad DIAN, precio de venta, costo promedio, tarifa IVA y mapeo de cuentas contables. |
| `kardex_activos` | Kardex y Activos Fijos | `AssetsAndKardexView.tsx`, `store.ts`, `doubleEntry.ts` | Controla entradas/salidas de inventario valuadas por **Costo Promedio Ponderado** (`MovimientoKardex`) y administra activos fijos (`ActivoFijo`) con cálculo y contabilización mensual de depreciación (`generarAsientoDepreciacion`). |
| `auditoria` | Auditoría y Usuarios | `AuditLogView.tsx`, `rbac.ts` | Bitácora cronológica inmutable en sesión de acciones (`CREAR`, `EDITAR`, `ELIMINAR`, `DIAN`, `SISTEMA`), más gestión local de usuarios, roles (`ADMIN`, `CONTADOR`, `AUXILIAR`) y tiempo de inactividad. |
| `config_empresa` | Perfil de Empresa | `CompanySettingsView.tsx` | Configura razón social, NIT/DV, responsabilidades fiscales, domicilio tributario, logos/firmas y cambio entre perfil normativo `PRIVADO_PYME` y `PUBLICO_ALCALDIA` (`activarPerfilPublicoAlcaldia`). |
| `config_dian` | Conexión Directa DIAN | `DianSettingsView.tsx`, `dianBridge.ts`, `signer.ts` | Carga e inspecciona certificado digital `.p12`/`.pfx` (`inspeccionarCertificadoP12`), configura `SoftwareID`, PIN, `TestSetId`, resoluciones autorizadas, prueba conectividad TLS/WS-Security (`testConnectionDianDirecto`), descarga rangos de numeración desde la DIAN y sincroniza documentos pendientes. |
| `supabase` | Respaldo en la Nube | `SupabaseConfigView.tsx`, `neonWorkerClient.ts`, `supabaseClient.ts` | Configura sincronización 24/7 con **Cloudflare Workers + Neon PostgreSQL** (`NEON_WORKER`, login JWT, push/pull de 25 colecciones + sector público, asistente de migración) o con **Supabase** (con generador de SQL de tablas). Incluye herramienta de limpieza de datos de prueba para paso a producción. |
| `respaldos` | Copias de Seguridad | `BackupView.tsx` | Exporta e importa la totalidad de `AppState` en JSON usando diálogos nativos de Windows (`electronAPI.exportDialog`) o descarga web, y permite restablecimiento controlado. |

### G. Modo Sector Público / Entidad Territorial (`PUBLICO_ALCALDIA`, 3 módulos especializados)

Cuando `empresa.perfilNormativo === 'PUBLICO_ALCALDIA'`, el sistema adapta el menú lateral a normatividad pública colombiana (CGN Res. 533 / NICSP) habilitando 3 módulos dedicados junto con contabilidad NICSP, Documento Soporte, Nómina y DIAN:

| ID (`TabActiva`) | Módulo UI | Archivos clave | Qué hace funcionalmente y qué genera técnicamente |
| :--- | :--- | :--- | :--- |
| `pub_presupuesto` | Presupuesto CCPET, CDP/RP & PAC | `PublicBudgetView.tsx`, `publicBudgetEngine.ts`, `publicSectorPdf.ts` | Administra rubros CCPET (ingresos/gastos por fuente de financiación), modificaciones presupuestales (adiciones/reducciones/traslados), cadena presupuestal estricta (**CDP -> RP -> Obligación NICSP -> Orden de Pago**), validación automática de saldos disponibles, PAC mensual y PDFs oficiales de CDP, RP y Orden de Pago, generando asientos NICSP automáticos. |
| `pub_tributario` | Predial IGAC, ICA & Asobancaria | `MunicipalTaxesView.tsx`, `publicBudgetEngine.ts` | Gestiona predios catastrales IGAC (código catastral, matrícula, avalúo, tarifa por mil), liquidación de Predial Unificado (pronto pago, mora, acuerdos), liquidación de otras rentas municipales (ICA + avisos y tableros, estampillas) e importación de archivos planos bancarios **Asobancaria** (`parsearArchivoAsobancaria`) con causación NICSP automática. |
| `pub_control` | SECOP II, CHIP/FUT/SIA & PQRSD | `PublicProcurementAndControlView.tsx`, `publicReportsExport.ts` | Registra contratos estatales vinculados a CDP/RP y etapas SECOP II; genera exportadores planos oficiales **CHIP** (CGN), **FUT** (DNP), **SIA** (Contraloría), **SECOP II** y **PILA**; controla almacén público PPE NICSP con depreciación; y radica/gestiona solicitudes ciudadanas **PQRSD** con control de TRD y vencimientos. |

---

## 3. Comandos Oficiales de Desarrollo, Verificación y Empaquetado

```powershell
# Verificación estricta de tipos TypeScript
npx.cmd tsc --noEmit

# Compilación del frontend Vite hacia dist/
npm run build

# Desarrollo integrado Vite + Electron
npm run app

# Empaquetado instalador Windows NSIS + Portable en release/
npx.cmd electron-builder --win
```
