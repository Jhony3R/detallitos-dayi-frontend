// Modelos de pedidos (tbl_pedido, tbl_detalle_pedido, personalización, historial, imágenes de referencia).

export type NombreEstadoPedido = 'PENDIENTE' | 'EN_PREPARACION' | 'LISTO' | 'ENTREGADO' | 'CANCELADO';

/** Orden del flujo normal del pedido (CANCELADO queda fuera de la línea de tiempo). */
export const FLUJO_PEDIDO: NombreEstadoPedido[] = ['PENDIENTE', 'EN_PREPARACION', 'LISTO', 'ENTREGADO'];

export interface EstadoPedido {
  idEstadoPedido: number;
  nombre: NombreEstadoPedido | string;
  descripcion: string | null;
  orden: number | null;
  activo: boolean;
}

export interface ImagenReferencia {
  idImagenReferencia: number;
  nombreArchivo: string;
  rutaArchivo: string;
  tipoMime: string;
  tamanoBytes: number;
  fechaSubida: string;
}

export interface Personalizacion {
  idPersonalizacionDetalle: number;
  idColor: number | null;
  nombreColor: string | null;
  especificaciones: string | null;
  imagenes: ImagenReferencia[];
}

export interface DetalleComplemento {
  idDetallePedidoComplemento: number;
  idComplemento: number;
  nombreComplemento: string;
  cantidad: number;
  precioUnitario: number;
}

export interface DetallePedido {
  idDetallePedido: number;
  idProducto: number;
  nombreProducto: string;
  cantidad: number;
  numeroRosas: number | null;
  precioUnitario: number;
  caracteristicas: string | null;
  subtotal: number;
  complementos: DetalleComplemento[];
  personalizacion: Personalizacion | null;
}

export interface Pedido {
  idPedido: number;
  codigoPedido: string;
  idCliente: number;
  nombreCliente: string;
  estado: EstadoPedido;
  idUsuario: number | null;
  fechaPedido: string;
  total: number;
  montoAdelanto: number;
  saldoPendiente: number;
  observaciones: string | null;
  detalles: DetallePedido[];
  terminosVersionAceptada?: string;
  terminosAceptadosEn?: string;
  estadoCancelacion?: string | null;
  montoReembolso?: number | null;
}

export interface CancelacionPedido {
  idCancelacion: number; idPedido: number; codigoPedido: string; solicitadoPor: string; motivoSolicitud: string;
  fechaSolicitud: string; estado: 'PENDIENTE' | 'REEMBOLSO_PENDIENTE' | 'CERRADA' | 'RECHAZADA';
  montoReembolso: number | null; motivoDecision: string | null; fechaDecision: string | null;
  reembolsoRealizadoEn: string | null; referenciaReembolso: string | null; observacionReembolso: string | null;
}

export interface HistorialEstado {
  idHistorialEstadoPedido: number;
  idPedido: number;
  estado: EstadoPedido;
  idUsuario: number | null;
  username: string | null;
  observacion: string | null;
  fechaCambio: string;
}

export interface DetallePedidoRequest {
  idProducto: number;
  cantidad: number;
  numeroRosas?: number | null;
  caracteristicas: string | null;
  complementos: { idComplemento: number; cantidad: number }[];
  personalizacion: { idColor: number | null; especificaciones: string | null } | null;
}

export interface PedidoRequest {
  idCliente: number;
  observaciones: string | null;
  versionTerminosAceptada: string;
  detalles: DetallePedidoRequest[];
}

export interface FiltrosPedido {
  idCliente?: number | null;
  idEstado?: number | null;
  desde?: string | null;
  hasta?: string | null;
}
