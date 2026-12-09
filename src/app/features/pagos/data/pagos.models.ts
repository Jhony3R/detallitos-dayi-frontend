export type TipoPago = 'ADELANTO' | 'SALDO';
export type EstadoRevisionPago = 'PENDIENTE_REVISION' | 'APROBADO' | 'OBSERVADO';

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
  estadoRevision?: EstadoRevisionPago | null;
  observacionRevision?: string | null;
  fechaRevision?: string | null;
  idUsuarioRevisor?: number | null;
}

export function estadoRevisionPago(pago: Pick<Pago, 'estadoRevision'>): EstadoRevisionPago {
  return pago.estadoRevision ?? 'APROBADO';
}

export type RevisionPagoRequest =
  | { estadoRevision: 'APROBADO' }
  | { estadoRevision: 'OBSERVADO'; observacion: string };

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
