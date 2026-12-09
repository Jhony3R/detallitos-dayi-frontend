export type TipoPago = 'ADELANTO' | 'SALDO';

export interface MedioPago {
  idMedioPago: number;
  nombre: string;
  activo: boolean;
  qrImagenUrl: string | null;
  numeroCuenta: string | null;
}

export interface MedioPagoRequest {
  nombre: string;
  numeroCuenta?: string | null;
}

export interface Pago {
  idPago: number;
  idPedido: number;
  idMedioPago: number;
  idUsuario: number | null;
  tipoPago: TipoPago;
  monto: number;
  fechaPago: string;
  numeroOperacion: string | null;
  comprobanteRuta: string | null;
  observaciones: string | null;
}

export interface PagoRequest {
  idPedido: number;
  idMedioPago: number;
  tipoPago: TipoPago;
  monto: number;
  /** LocalDateTime 'yyyy-MM-ddTHH:mm:ss'. */
  fechaPago: string;
  numeroOperacion: string | null;
  comprobanteRuta: string | null;
  observaciones: string | null;
}
