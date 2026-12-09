import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Cliente, Direccion, DireccionRequest } from '../../clientes/data/clientes.models';
import { Entrega } from '../../entregas/data/entregas.models';
import { MedioPago, Pago, TipoPago } from '../../pagos/data/pagos.models';
import { CancelacionPedido, DetallePedidoRequest, HistorialEstado, ImagenReferencia, Pedido } from './pedidos.models';
import { PersonaRequest } from '../../../shared/models/comun.models';

export interface EntregaClienteRequest {
  modalidad: 'DOMICILIO' | 'PUNTO_ACORDADO';
  idDireccionCliente: number | null;
  puntoEntrega: string | null;
  fechaEntrega: string;
  horaAproximada: string;
  observaciones: string | null;
}

export interface PagoClienteRequest {
  idMedioPago: number;
  tipoPago: TipoPago;
  monto: number;
  numeroOperacion: string | null;
  comprobanteRuta: string | null;
  observaciones: string | null;
}

/** Acciones de la cuenta del cliente; la identidad se obtiene del token, no de la URL ni del cuerpo. */
@Injectable({ providedIn: 'root' })
export class CuentaClienteService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/mi-cuenta';

  perfil(): Observable<Cliente> {
    return this.http.get<Cliente>(this.base);
  }

  actualizarPerfil(dto: PersonaRequest): Observable<Cliente> {
    return this.http.put<Cliente>(`${this.base}/perfil`, dto);
  }

  actualizarDireccion(idDireccion: number, dto: DireccionRequest): Observable<Direccion> {
    return this.http.put<Direccion>(`${this.base}/direcciones/${idDireccion}`, dto);
  }

  eliminarDireccion(idDireccion: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/direcciones/${idDireccion}`);
  }

  agregarDireccion(dto: DireccionRequest): Observable<Direccion> {
    return this.http.post<Direccion>(`${this.base}/direcciones`, dto);
  }

  mediosPago(): Observable<MedioPago[]> {
    return this.http.get<MedioPago[]>(`${this.base}/medios-pago`);
  }

  pedidos(): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(`${this.base}/pedidos`);
  }

  pedido(id: number): Observable<Pedido> {
    return this.http.get<Pedido>(`${this.base}/pedidos/${id}`);
  }

  solicitarCancelacion(idPedido: number, motivo: string): Observable<CancelacionPedido> { return this.http.post<CancelacionPedido>(`${this.base}/pedidos/${idPedido}/cancelacion`, { motivo }); }
  cancelacion(idPedido: number): Observable<CancelacionPedido> { return this.http.get<CancelacionPedido>(`${this.base}/pedidos/${idPedido}/cancelacion`); }

  crearPedido(observaciones: string | null, detalles: DetallePedidoRequest[], versionTerminosAceptada: string): Observable<Pedido> {
    return this.http.post<Pedido>(`${this.base}/pedidos`, { observaciones, detalles, versionTerminosAceptada });
  }

  historial(idPedido: number): Observable<HistorialEstado[]> {
    return this.http.get<HistorialEstado[]>(`${this.base}/pedidos/${idPedido}/historial`);
  }

  pagos(idPedido: number): Observable<Pago[]> {
    return this.http.get<Pago[]>(`${this.base}/pedidos/${idPedido}/pagos`);
  }

  registrarPago(idPedido: number, dto: PagoClienteRequest): Observable<Pago> {
    return this.http.post<Pago>(`${this.base}/pedidos/${idPedido}/pagos`, dto);
  }

  actualizarComprobantePago(idPedido: number, idPago: number, comprobanteRuta: string): Observable<Pago> {
    return this.http.put<Pago>(`${this.base}/pedidos/${idPedido}/pagos/${idPago}/comprobante`, { comprobanteRuta });
  }

  entrega(idPedido: number): Observable<Entrega> {
    return this.http.get<Entrega>(`${this.base}/pedidos/${idPedido}/entrega`);
  }

  programarEntrega(idPedido: number, dto: EntregaClienteRequest): Observable<Entrega> {
    return this.http.post<Entrega>(`${this.base}/pedidos/${idPedido}/entrega`, dto);
  }

  aceptarCotizacion(idPedido: number): Observable<Entrega> {
    return this.http.patch<Entrega>(`${this.base}/pedidos/${idPedido}/entrega/aceptar-cotizacion`, {});
  }

  subirComprobante(archivo: File): Observable<{ ruta: string }> {
    const datos = new FormData();
    datos.append('archivo', archivo);
    return this.http.post<{ ruta: string }>(`${this.base}/comprobantes`, datos);
  }

  subirImagenReferencia(idPedido: number, idDetalle: number, archivo: File): Observable<ImagenReferencia> {
    const datos = new FormData();
    datos.append('archivo', archivo);
    return this.http.post<ImagenReferencia>(
      `${this.base}/pedidos/${idPedido}/detalle/${idDetalle}/imagen-referencia`,
      datos,
    );
  }
}
