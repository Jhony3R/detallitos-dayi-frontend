import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Entrega,
  EntregaActualizarRequest,
  EntregaRequest,
  EstadoEntrega,
  FiltrosEntrega,
  CotizacionEntregaRequest,
  ConfirmarPuntoEntregaRequest,
  Notificacion,
  Repartidor,
} from './entregas.models';

/** Entregas, repartidores y notificaciones (requiere rol ADMIN). */
@Injectable({ providedIn: 'root' })
export class EntregasService {
  private readonly http = inject(HttpClient);

  listar(f: FiltrosEntrega = {}): Observable<Entrega[]> {
    let params = new HttpParams();
    if (f.idEstadoEntrega) {
      params = params.set('idEstadoEntrega', f.idEstadoEntrega);
    }
    if (f.idRepartidor) {
      params = params.set('idRepartidor', f.idRepartidor);
    }
    if (f.desde) {
      params = params.set('desde', f.desde);
    }
    if (f.hasta) {
      params = params.set('hasta', f.hasta);
    }
    return this.http.get<Entrega[]>('/api/entrega', { params });
  }

  porPedido(idPedido: number): Observable<Entrega> {
    return this.http.get<Entrega>(`/api/entrega/pedido/${idPedido}`);
  }

  crear(dto: EntregaRequest): Observable<Entrega> {
    return this.http.post<Entrega>('/api/entrega', dto);
  }

  actualizar(id: number, dto: EntregaActualizarRequest): Observable<Entrega> {
    return this.http.put<Entrega>(`/api/entrega/${id}`, dto);
  }

  asignarRepartidor(id: number, idRepartidor: number): Observable<Entrega> {
    return this.http.patch<Entrega>(`/api/entrega/${id}/repartidor`, { idRepartidor });
  }

  cambiarEstado(id: number, idEstadoEntrega: number, observaciones: string | null): Observable<Entrega> {
    return this.http.patch<Entrega>(`/api/entrega/${id}/estado`, { idEstadoEntrega, observaciones });
  }

  subirFotoArmado(id: number, archivo: File): Observable<Entrega> {
    const datos = new FormData(); datos.append('archivo', archivo);
    return this.http.post<Entrega>(`/api/entrega/${id}/foto-armado`, datos);
  }

  reprogramar(
    id: number,
    fechaEntrega: string,
    horaAproximada: string,
    observaciones: string | null,
  ): Observable<Entrega> {
    return this.http.patch<Entrega>(`/api/entrega/${id}/reprogramar`, {
      fechaEntrega,
      horaAproximada,
      observaciones,
    });
  }

  confirmarPunto(id: number, puntoEntrega: string): Observable<Entrega> {
    const dto: ConfirmarPuntoEntregaRequest = { puntoEntrega };
    return this.http.patch<Entrega>(`/api/entrega/${id}/confirmar-punto`, dto);
  }

  cotizar(id: number, dto: CotizacionEntregaRequest): Observable<Entrega> {
    return this.http.patch<Entrega>(`/api/entrega/${id}/cotizacion`, dto);
  }

  estados(soloActivos = true): Observable<EstadoEntrega[]> {
    return this.http.get<EstadoEntrega[]>('/api/estado-entrega', {
      params: new HttpParams().set('soloActivos', soloActivos),
    });
  }

  notificaciones(idEntrega: number | null = null): Observable<Notificacion[]> {
    const params = idEntrega ? new HttpParams().set('idEntrega', idEntrega) : new HttpParams();
    return this.http.get<Notificacion[]>('/api/notificacion-repartidor', { params });
  }

  // ---------- repartidores ----------
  repartidores(soloActivos = false): Observable<Repartidor[]> {
    return this.http.get<Repartidor[]>('/api/repartidor', {
      params: new HttpParams().set('soloActivos', soloActivos),
    });
  }

  crearRepartidor(idPersona: number): Observable<Repartidor> {
    return this.http.post<Repartidor>('/api/repartidor', { idPersona });
  }

  cambiarEstadoRepartidor(id: number, activar: boolean): Observable<unknown> {
    return activar
      ? this.http.patch(`/api/repartidor/${id}/activar`, {})
      : this.http.delete(`/api/repartidor/${id}`);
  }
}
