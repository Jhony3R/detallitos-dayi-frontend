import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Cliente, Direccion, DireccionRequest } from '../../clientes/data/clientes.models';
import { Entrega } from '../../entregas/data/entregas.models';
import { MedioPago, Pago, TipoPago } from '../../pagos/data/pagos.models';
import { DetallePedidoRequest, HistorialEstado, ImagenReferencia, Pedido } from './pedidos.models';

export interface EntregaClienteRequest {
  idDireccionCliente: number;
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

/**
 * Todo lo que hace el cliente con su cuenta (rol CLIENTE).
 *
 * PENDIENTE EN BACKEND: hoy SecurityConfig exige ADMIN para todo, así que estos endpoints
 * no existen todavía. El contrato completo está en BACKEND_PENDIENTE.md. Cada endpoint
 * toma el cliente del token JWT, nunca de la URL ni del cuerpo.
 * Si el grupo decide otras rutas, solo hay que cambiar este archivo.
 */
@Injectable({ providedIn: 'root' })
export class CuentaClienteService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/mi-cuenta';

  perfil(): Observable<Cliente> {
    return this.http.get<Cliente>(this.base);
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

  crearPedido(observaciones: string | null, detalles: DetallePedidoRequest[]): Observable<Pedido> {
    return this.http.post<Pedido>(`${this.base}/pedidos`, { observaciones, detalles });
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

  entrega(idPedido: number): Observable<Entrega> {
    return this.http.get<Entrega>(`${this.base}/pedidos/${idPedido}/entrega`);
  }

  programarEntrega(idPedido: number, dto: EntregaClienteRequest): Observable<Entrega> {
    return this.http.post<Entrega>(`${this.base}/pedidos/${idPedido}/entrega`, dto);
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
