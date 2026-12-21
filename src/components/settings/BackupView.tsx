import React, { useState } from 'react';
import { Database, Download, Upload, RefreshCw, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { useAppStore } from '../../db/store';
import { AppState } from '../../types';

export const BackupView: React.FC = () => {
  const { state, restaurarDatos, reiniciarDatosPorDefecto } = useAppStore();
  const [mensaje, setMensaje] = useState<{ tipo: 'exito' | 'error'; texto: string } | null>(null);

  const exportarCopiaSeguridad = () => {
    try {
      const dataStr = JSON.stringify(state, null, 2);
      const nombreArchivo = `backup-neurolabs-erp-${new Date().toISOString().split('T')[0]}.json`;

      // Si está en Electron, usar diálogo nativo si está disponible
      if ((window as any).electronAPI?.exportDialog) {
        (window as any).electronAPI.exportDialog({
          defaultName: nombreArchivo,
          content: dataStr,
          title: 'Guardar Respaldo Neurolabs ERP',
        }).then((res: any) => {
          if (res.success) {
            setMensaje({ tipo: 'exito', texto: `Respaldo guardado exitosamente en: ${res.filePath}` });
          }
        });
        return;
      }

      // Descarga por navegador
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = nombreArchivo;
      a.click();
      URL.revokeObjectURL(url);

      setMensaje({ tipo: 'exito', texto: 'Copia de seguridad descargada exitosamente en formato JSON.' });
    } catch (err: any) {
      setMensaje({ tipo: 'error', texto: `Error al exportar: ${err.message}` });
    }
  };

  const restaurarDesdeArchivo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string) as AppState;
        if (!json.empresa || !json.dianConfig || !json.puc) {
          throw new Error('El archivo no contiene un esquema válido de respaldo de Neurolabs ERP.');
        }

        if (confirm('¿Deseas restaurar esta copia de seguridad? Se reemplazarán los datos actuales del sistema.')) {
          restaurarDatos(json);
          setMensaje({ tipo: 'exito', texto: 'Base de datos restaurada correctamente.' });
        }
      } catch (err: any) {
        setMensaje({ tipo: 'error', texto: `Error al restaurar: ${err.message}` });
      }
    };
    reader.readAsText(file);
  };

  const handleReiniciar = () => {
    if (confirm('¿Restablecer el sistema con los datos iniciales de fábrica de Neurolabs Tech Solutions S.A.S.?')) {
      reiniciarDatosPorDefecto();
      setMensaje({ tipo: 'exito', texto: 'Sistema restablecido a los valores predeterminados.' });
    }
  };

  return (
    <div className="max-w-2xl space-y-6 text-xs">
      <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Database className="w-5 h-5 text-slate-900" />
          Copias de Seguridad & Respaldo Local (100% Offline)
        </h3>
        <p className="text-slate-500 text-xs mt-1">
          Tus datos se almacenan de forma local en tu computadora. Exporta respaldos periódicos para total tranquilidad y seguridad.
        </p>
      </div>

      {mensaje && (
        <div className={`p-4 rounded-xl border flex items-center gap-2.5 ${
          mensaje.tipo === 'exito'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          {mensaje.tipo === 'exito' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertTriangle className="w-5 h-5 shrink-0" />}
          <span className="font-medium text-xs">{mensaje.texto}</span>
        </div>
      )}

      {/* Tarjeta de Exportación */}
      <div className="p-6 rounded-xl bg-white border border-slate-200 shadow-sm space-y-3">
        <h4 className="font-bold text-slate-900 text-sm">Exportar Copia de Seguridad</h4>
        <p className="text-slate-600 text-xs">
          Genera un archivo completo con todas las facturas, clientes, catálogo de productos, asientos contables del PUC y configuraciones de Neurolabs Tech Solutions.
        </p>
        <button
          onClick={exportarCopiaSeguridad}
          className="px-5 py-2.5 bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold rounded-lg shadow-sm flex items-center gap-2 transition"
        >
          <Download className="w-4 h-4" />
          <span>Descargar Respaldo Completo (.JSON)</span>
        </button>
      </div>

      {/* Tarjeta de Restauración */}
      <div className="p-6 rounded-xl bg-white border border-slate-200 shadow-sm space-y-3">
        <h4 className="font-bold text-slate-900 text-sm">Restaurar Respaldo</h4>
        <p className="text-slate-600 text-xs">
          Recupera toda tu información contable y facturas a partir de un archivo de respaldo previamente exportado.
        </p>
        <label className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg cursor-pointer border border-slate-300 transition">
          <Upload className="w-4 h-4 text-slate-700" />
          <span>Seleccionar Archivo de Respaldo (.json)</span>
          <input
            type="file"
            accept=".json"
            onChange={restaurarDesdeArchivo}
            className="hidden"
          />
        </label>
      </div>

      {/* Zona de Peligro: Reiniciar */}
      <div className="p-6 rounded-xl bg-rose-50/60 border border-rose-200 space-y-3">
        <h4 className="font-bold text-rose-900 text-sm">Restablecer Valores Iniciales</h4>
        <p className="text-rose-700 text-xs">
          Reinicia la base de datos a los valores de fábrica de Neurolabs Tech Solutions S.A.S. (conservando el NIT 902100749-9 y el PUC colombiano completo).
        </p>
        <button
          onClick={handleReiniciar}
          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg transition flex items-center gap-2 shadow-sm"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Restablecer Datos Iniciales</span>
        </button>
      </div>
    </div>
  );
};
