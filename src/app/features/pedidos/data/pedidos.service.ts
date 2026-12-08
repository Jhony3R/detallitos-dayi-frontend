import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  EstadoPedido,
  FiltrosPedido,
  HistorialEstado,
  ImagenReferencia,
  Pedido,
  PedidoRequest,
  CancelacionPedido,
} from './pedidos.models';

/** Pedidos para la administradora (requiere rol ADMIN). */
@Injectable({ providedIn: 'root' })
export class PedidosService {
  private readonly http = inject(HttpClient);

  listar(f: FiltrosPedido = {}): Observable<Pedido[]> {
    let params = new HttpParams();
    if (f.idCliente) {
      params = params.set('idCliente', f.idCliente);
    }
    if (f.idEstado) {
      params = params.set('idEstado', f.idEstado);
    }
    if (f.desde) {
      params = params.set('desde', f.desde);
    }
    if (f.hasta) {
      params = params.set('hasta', f.hasta);
    }
    return this.http.get<Pedido[]>('/api/pedido', { params });
  }

  obtener(id: number): Observable<Pedido> {
    return this.http.get<Pedido>(`/api/pedido/${id}`);
  }

  porCliente(idCliente: number): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(`/api/pedido/cliente/${idCliente}`);
  }

  crear(dto: PedidoRequest): Observable<Pedido> {
    return this.http.post<Pedido>('/api/pedido', dto);
  }

  cancelaciones(): Observable<CancelacionPedido[]> { return this.http.get<CancelacionPedido[]>('/api/pedido/cancelaciones'); }
  cancelarPorNegocio(id: number, motivo: string): Observable<CancelacionPedido> { return this.http.post<CancelacionPedido>(`/api/pedido/${id}/cancelacion`, { motivo }); }
  resolverCancelacion(id: number, montoReembolso: number, motivoDecision: string): Observable<CancelacionPedido> { return this.http.patch<CancelacionPedido>(`/api/pedido/cancelaciones/${id}/resolver`, { montoReembolso, motivoDecision }); }
  rechazarCancelacion(id: number, motivoDecision: string): Observable<CancelacionPedido> { return this.http.patch<CancelacionPedido>(`/api/pedido/cancelaciones/${id}/rechazar`, { motivoDecision }); }
  registrarReembolso(id: number, referencia: string, observacion: string): Observable<CancelacionPedido> { return this.http.patch<CancelacionPedido>(`/api/pedido/cancelaciones/${id}/reembolso-realizado`, { referencia, observacion }); }

  cambiarEstado(id: number, idEstadoPedido: number, observacion: string | null): Observable<Pedido> {
    return this.http.patch<Pedido>(`/api/pedido/${id}/estado`, { idEstadoPedido, observacion });
  }

  historial(id: number): Observable<HistorialEstado[]> {
    return this.http.get<HistorialEstado[]>(`/api/pedido/${id}/historial`);
  }

  estados(): Observable<EstadoPedido[]> {
    return this.http.get<EstadoPedido[]>('/api/estado-pedido');
  }

  subirImagenReferencia(idPedido: number, idDetalle: number, archivo: File): Observable<ImagenReferencia> {
    const datos = new FormData();
    datos.append('archivo', archivo);
    return this.http.post<ImagenReferencia>(
      `/api/pedido/${idPedido}/detalle/${idDetalle}/imagen-referencia`,
      datos,
    );
  }

  eliminarImagenReferencia(idPedido: number, idDetalle: number, idImagen: number): Observable<void> {
    return this.http.delete<void>(
      `/api/pedido/${idPedido}/detalle/${idDetalle}/imagen-referencia/${idImagen}`,
    );
  }
}
