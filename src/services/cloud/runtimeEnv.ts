/**
 * Detecta en tiempo de ejecución si la suite corre dentro de Electron Desktop
 * o desplegada como aplicación Web Cloud multi-empresa en navegador.
 */
export function isElectronRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean((window as any).electronAPI);
}

export function isWebCloudRuntime(): boolean {
  return !isElectronRuntime();
}
