/** Descarga una tabla como archivo CSV (separador ';' para que Excel en español lo abra bien). */
export function descargarCsv(nombreArchivo: string, encabezados: string[], filas: (string | number | null)[][]): void {
  const escapar = (v: string | number | null) => {
    const texto = v === null || v === undefined ? '' : String(v);
    return /[";\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
  };
  const contenido = [encabezados, ...filas].map((fila) => fila.map(escapar).join(';')).join('\r\n');
  // BOM para que Excel reconozca las tildes
  const blob = new Blob(['﻿' + contenido], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreArchivo;
  enlace.click();
  URL.revokeObjectURL(url);
}
