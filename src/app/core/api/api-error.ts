import { HttpErrorResponse } from '@angular/common/http';
import { ErrorApi } from '../../shared/models/comun.models';

/** Convierte cualquier error HTTP en un mensaje legible para mostrar al usuario. */
export function mensajeError(err: unknown, porDefecto = 'Ocurrió un error inesperado'): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'No se pudo conectar con el servidor. Verifica que el backend esté encendido y que CORS permita este sitio.';
    }
    const cuerpo = err.error as ErrorApi | string | null;
    if (cuerpo && typeof cuerpo === 'object') {
      if (cuerpo.errors?.length) {
        return cuerpo.errors.map((e) => e.message).join(' · ');
      }
      if (cuerpo.message) {
        return cuerpo.message;
      }
    }
    if (typeof cuerpo === 'string' && cuerpo.trim()) {
      return cuerpo;
    }
    if (err.status === 403) {
      return 'No tienes permiso para realizar esta acción.';
    }
    if (err.status === 404) {
      return 'El recurso solicitado no existe (o el endpoint aún no está implementado en el backend).';
    }
    return `${porDefecto} (HTTP ${err.status})`;
  }
  if (err instanceof Error) {
    return err.message;
  }
  return porDefecto;
}

/** Lee el id del recurso creado desde la cabecera Location (POST que responde 201 sin cuerpo). */
export function idDesdeLocation(location: string | null): number | null {
  if (!location) {
    return null;
  }
  const ultimo = location.split('/').filter(Boolean).pop();
  const id = Number(ultimo);
  return Number.isFinite(id) ? id : null;
}
