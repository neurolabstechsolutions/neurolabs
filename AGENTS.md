# AGENTS.md — Guía Obligatoria de Arquitectura y Modificación para Agentes

**Lee este archivo completo antes de editar cualquier código en este repositorio.**  
Este proyecto es un ERP contable y de facturación electrónica DIAN en producción interna para **NEUROLABS TECH SOLUTIONS S.A.S.**, con datos reales, contabilidad de partida doble y empaquetado Electron Windows.

---

## 1. Principios Innegociables

1. **Nunca dupliques lógica contable ni rompas la partida doble:**
   - Todo movimiento financiero nuevo (ventas, compras, caja menor, aportes, nómina, ingresos rápidos) **debe** generar su `AsientoContable` balanceado (`totalDebito === totalCredito`) en `src/services/accounting/doubleEntry.ts`.
   - Toda lectura de saldos de tesorería, balances o impuestos debe derivarse de `asientos` + `puc` (y vales `PENDIENTE_REEMBOLSO` en `gastosCajaMenor`), no de contadores paralelos desconectados.
2. **No borres ni sobreescribas datos reales del usuario:**
   - Revisa siempre `cargarEstadoInicial()` en `src/db/store.ts` antes de cambiar `STORAGE_KEY` (`neurolabs_erp_state_v2`) o la estructura de `AppState`.
   - Preserva siempre el asiento de apertura, los accionistas constituyentes (`ACCIONISTAS_INICIALES`), las cuentas PUC base (`PUC_COLOMBIA_BASE`) y las credenciales base en `usuarios`.
3. **Respalda toda nueva entidad en Supabase sin romper tablas actuales:**
   - `src/services/supabase/supabaseClient.ts` usa columnas `datos JSONB` para hidratar objetos completos (`row.datos || fallback`).
   - Si agregas campos nuevos a un tipo existente (`EscenarioSimulador`, `ActaAsambleaResumen`, `Factura`, etc.), hazlos **opcionales** en `src/types/index.ts` para que registros guardados previamente en `localStorage` o Supabase sigan cargando sin errores.
   - Si agregas una tabla nueva, actualiza **4 sitios**: `SupabaseConfigView.tsx` (SQL), `SupabaseService.pushAllData`, `SupabaseService.pullAllData` y (si es transaccional) `clearTransactionalTables`.

---

## 2. Mapa Crítico de Arquitectura (Qué Tocar según la Tarea)

| Si vas a modificar... | Archivos exactos que debes revisar primero |
| :--- | :--- |
| **Conexión / Firma DIAN** | `electron/dianClient.js`, `electron/main.js`, `electron/preload.js`, `src/services/dian/dianBridge.ts`, `src/services/dian/dianSoap.ts`, `src/services/dian/dianSimulator.ts`, `src/services/dian/signer.ts`, `src/services/dian/cufe.ts` |
| **Builders XML DIAN** | `src/services/dian/ublBuilder.ts`, `creditNoteBuilder.ts`, `debitNoteBuilder.ts`, `documentoSoporteBuilder.ts`, `radianEventsBuilder.ts`, `payrollBuilder.ts` |
| **Estado Global y Flujos** | `src/db/store.ts`, `src/db/initialData.ts`, `src/types/index.ts` |
| **Contabilidad y Reportes** | `src/services/accounting/doubleEntry.ts`, `reports.ts`, `profitProjection.ts`, `financialForensics.ts`, `taxFormsEngine.ts`, `exogenaExport.ts` |
| **Planeación e Inversión** | `src/services/accounting/investmentSimulator.ts`, `src/components/simulator/InvestmentSimulatorView.tsx`, `src/services/pdf/investmentPlanPdf.ts` |
| **Informes PDF de Dependencias** | `src/services/pdf/pdfExecutiveTheme.ts` + el archivo PDF específico en `src/services/pdf/` |
| **Diseño, Tipografía y Shell** | `index.html`, `src/index.css`, `tailwind.config.js`, `src/App.tsx`, `src/components/layout/Sidebar.tsx`, `src/components/layout/Header.tsx` |

---

## 3. Reglas Críticas y Trampas Conocidas ("Gotchas")

### A. Proceso Electron Main vs Renderer (DIAN y Archivos)
- **NO uses `fetch()` desde el navegador/React para enviar SOAP a la DIAN** (`vpfe.dian.gov.co` / `vpfe-hab.dian.gov.co`): falla por CORS y carece de firma WS-Security con el `.p12`. Toda llamada SOAP real pasa por `window.electronAPI.dian` → `electron/main.js` → `electron/dianClient.js`.
- **`electron/dianClient.js` DEBE mantenerse en CommonJS (`require` / `module.exports`)**: el proceso principal de Electron lo carga directamente sin pasar por Vite.
- Si agregas un nuevo método IPC en `electron/main.js`, expónlo también en `electron/preload.js` y tipéalo en `src/services/dian/dianBridge.ts`.
- `<sts:SoftwareSecurityCode>` en XML UBL 2.1 debe calcularse con `calcularSoftwareSecurityCode(softwareId, softwarePin, numeroCompleto)` (`SHA-384`), nunca con el CUFE/CUDE.

### B. Propiedades Opcionales en `AppState`
- Campos como `fondoCajaMenor`, `actasAsamblea`, `escenariosSimulador`, `ventasRapidas`, `gastosCajaMenor`, `movimientosTesoreria` pueden venir `undefined` al leer backups antiguos de `localStorage`. Usa siempre valores por defecto (`= []` o `FONDO_CAJA_MENOR_INICIAL` / `ACCIONISTAS_INICIALES`).

### C. Sistema Visual y PDFs Ejecutivos
- La aplicación usa superficies cálidas (`#F6F5F1`, `#FAF9F6`), bordes `#E6E3DC`, acento verde bosque `#0F5132` y tipografía `Plus Jakarta Sans` + `JetBrains Mono` (`tabular-nums`). Evita volver a bordes gruesos negros, emojis decorativos en encabezados o textos técnicos tipo "Modo Datos Reales" / "Sandbox" visibles al usuario final.
- Todo informe PDF nuevo de cualquier dependencia **debe** usar los helpers de `src/services/pdf/pdfExecutiveTheme.ts` (`drawExecutiveHeader`, `drawExecutiveKpis`, `EXEC_TABLE_STYLES`, `drawExecutiveSignatures`, `drawExecutiveFooter`) para mantener identidad institucional y evitar colisiones de firmas entre páginas.

### D. Reglas de Compilación y Empaquetado en Windows
1. **Siempre** ejecuta `npx.cmd tsc --noEmit` y `npm run build` antes de empaquetar.
2. Antes de correr `npx.cmd electron-builder --win`:
   - Cierra cualquier proceso `NeuroLabs*` abierto (`Stop-Process`) y elimina `release\win-unpacked`, o `electron-builder` fallará por bloqueo `EPERM`/`EBUSY` sobre `app.asar`.
   - En sandbox restringido de Windows, `electron-builder --win` puede requerir ejecutarse sin sandbox para descargar/empaquetar binarios o acceder al registro de usuario.
3. Si cambias de versión: actualiza `version` en `package.json`, el título de ventana en `electron/main.js`, y los badges de versión en `LoginView.tsx`, `Header.tsx` y `Sidebar.tsx`.

---

## 4. Checklist Antes de Finalizar Cualquier Cambio

- [ ] `npx.cmd tsc --noEmit` finaliza con código `0` (cero errores de tipos).
- [ ] `npm run build` genera `dist/` sin errores.
- [ ] Si tocaste lógica DIAN o Electron, probaste `node` sobre `electron/dianClient.js` o verificaste la carga en Electron.
- [ ] Si agregaste un campo a `AppState`, es compatible hacia atrás con backups JSON y registros `datos JSONB` existentes en Supabase.
- [ ] Si generaste instaladores nuevos, ambos `Setup <version>.exe` y `<version>.exe` existen en `release/`.
