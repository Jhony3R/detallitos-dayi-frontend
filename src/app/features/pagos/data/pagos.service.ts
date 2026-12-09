import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MedioPago, MedioPagoRequest, Pago, PagoRequest, RevisionPagoRequest } from './pagos.models';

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

  revisar(idPago: number, dto: RevisionPagoRequest): Observable<Pago> {
    return this.http.patch<Pago>(`/api/pago/${idPago}/revision`, dto);
  }

  medios(soloActivos = false): Observable<MedioPago[]> {
    return this.http.get<MedioPago[]>('/api/medio-pago', {
      params: new HttpParams().set('soloActivos', soloActivos),
    });
  }

  guardarMedio(id: number | null, dto: MedioPagoRequest): Observable<MedioPago> {
    return id
      ? this.http.put<MedioPago>(`/api/medio-pago/${id}`, dto)
      : this.http.post<MedioPago>('/api/medio-pago', dto);
  }

  subirQr(id: number, archivo: File): Observable<MedioPago> {
    const datos = new FormData();
    datos.append('archivo', archivo);
    return this.http.put<MedioPago>(`/api/medio-pago/${id}/qr`, datos);
  }

  eliminarQr(id: number): Observable<void> {
    return this.http.delete<void>(`/api/medio-pago/${id}/qr`);
  }

  cambiarEstadoMedio(id: number, activar: boolean): Observable<unknown> {
    return activar
      ? this.http.patch(`/api/medio-pago/${id}/activar`, {})
      : this.http.delete(`/api/medio-pago/${id}`);
  }
}
