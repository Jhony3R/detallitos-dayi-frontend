import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MedioPago, Pago, PagoRequest } from './pagos.models';

/** Pagos y medios de pago (requiere rol ADMIN). */
@Injectable({ providedIn: 'root' })
export class PagosService {
  private readonly http = inject(HttpClient);

  porPedido(idPedido: number): Observable<Pago[]> {
    return this.http.get<Pago[]>(`/api/pago/pedido/${idPedido}`);
  }

  listar(): Observable<Pago[]> {
    return this.http.get<Pago[]>('/api/pago');
  }

  registrar(dto: PagoRequest): Observable<Pago> {
    return this.http.post<Pago>('/api/pago', dto);
  }

  medios(soloActivos = false): Observable<MedioPago[]> {
    return this.http.get<MedioPago[]>('/api/medio-pago', {
      params: new HttpParams().set('soloActivos', soloActivos),
    });
  }

  guardarMedio(id: number | null, nombre: string): Observable<MedioPago> {
    return id
      ? this.http.put<MedioPago>(`/api/medio-pago/${id}`, { nombre })
      : this.http.post<MedioPago>('/api/medio-pago', { nombre });
  }

  cambiarEstadoMedio(id: number, activar: boolean): Observable<unknown> {
    return activar
      ? this.http.patch(`/api/medio-pago/${id}/activar`, {})
      : this.http.delete(`/api/medio-pago/${id}`);
  }
}
