import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { adaptarPagina, EventoSeguridad, PaginaApi, RegistroAuditoria } from './auditoria.models';

export interface FiltrosAuditoria {
  idUsuario?: number | null;
  recurso?: string | null;
  desde?: string | null;
  hasta?: string | null;
  pagina?: number;
  limite?: number;
}

/** Consultas de auditoría y seguridad para la consola ADMIN. */
@Injectable({ providedIn: 'root' })
export class AuditoriaService {
  private readonly http = inject(HttpClient);

  auditoria(filtros: FiltrosAuditoria = {}): Observable<PaginaApi<RegistroAuditoria>> {
    let params = new HttpParams()
      .set('pagina', filtros.pagina ?? 0)
      .set('limite', filtros.limite ?? 20);
    if (filtros.idUsuario != null) params = params.set('idUsuario', filtros.idUsuario);
    if (filtros.recurso?.trim()) params = params.set('recurso', filtros.recurso.trim());
    if (filtros.desde) params = params.set('desde', filtros.desde);
    if (filtros.hasta) params = params.set('hasta', filtros.hasta);
    return this.http.get<unknown>('/api/auditoria', { params }).pipe(map(adaptarPagina<RegistroAuditoria>));
  }

  eventosSeguridad(pagina = 0, limite = 20): Observable<PaginaApi<EventoSeguridad>> {
    const params = new HttpParams().set('pagina', pagina).set('limite', limite);
    return this.http.get<unknown>('/api/seguridad/eventos', { params }).pipe(map(adaptarPagina<EventoSeguridad>));
  }
}
