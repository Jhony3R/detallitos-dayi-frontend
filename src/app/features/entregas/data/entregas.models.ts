import { Persona } from '../../../shared/models/comun.models';
import { Direccion } from '../../clientes/data/clientes.models';

export type NombreEstadoEntrega =
  | 'PUNTO_PENDIENTE_CONFIRMACION'
  | 'COTIZACION_PENDIENTE'
  | 'COTIZACION_ENVIADA'
  | 'PROGRAMADA'
  | 'REPROGRAMADA'
  | 'EN_RUTA'
  | 'ENTREGADA'
  | 'CANCELADA';
export type ModalidadEntrega = 'DOMICILIO' | 'PUNTO_ACORDADO';

/** Transiciones que acepta PATCH /api/entrega/{id}/estado (copiadas de EntregaServiceImpl). */
export const TRANSICIONES_ENTREGA: Record<string, NombreEstadoEntrega[]> = {
  PROGRAMADA: ['EN_RUTA', 'CANCELADA'],
  REPROGRAMADA: ['EN_RUTA', 'CANCELADA'],
  EN_RUTA: ['ENTREGADA', 'CANCELADA'],
};

export interface EstadoEntrega {
  idEstadoEntrega: number;
  nombre: NombreEstadoEntrega | string;
  descripcion: string | null;
  activo: boolean;
}

export interface Repartidor {
  idRepartidor: number;
  persona: Persona;
  activo: boolean;
}

export interface Entrega {
  idEntrega: number;
  idPedido: number;
  codigoPedido: string;
  nombreCliente: string;
  estado: EstadoEntrega;
  repartidor: Repartidor | null;
  direccion: Direccion | null;
  modalidad: ModalidadEntrega;
  costoEnvio: number | null;
  puntoEntrega: string | null;
  detalleCotizacion: string | null;
  cotizadaEn: string | null;
  costoAceptadoEn: string | null;
  puntoConfirmadoEn: string | null;
  fotoArmadoRuta: string | null;
  fechaEntrega: string;
  horaAproximada: string;
  fechaEntregaReal: string | null;
  observaciones: string | null;
  fechaCreacion: string | null;
  fechaActualizacion: string | null;
}

export interface EntregaRequest {
  idPedido: number;
  idRepartidor: number | null;
  modalidad: ModalidadEntrega;
  idDireccionCliente: number | null;
  puntoEntrega: string | null;
  fechaEntrega: string;
  horaAproximada: string;
  observaciones: string | null;
}

export interface EntregaActualizarRequest {
  idRepartidor: number | null;
  fechaEntrega: string;
  horaAproximada: string;
  observaciones: string | null;
}

export interface CotizacionEntregaRequest {
  costoEnvio: number;
  detalleCotizacion: string;
}

export interface ConfirmarPuntoEntregaRequest {
  puntoEntrega: string;
}

export interface Notificacion {
  idNotificacionRepartidor: number;
  idEntrega: number;
  idRepartidor: number;
  mensaje: string;
  canal: 'WHATSAPP' | 'SMS' | 'SISTEMA';
  estadoEnvio: 'PENDIENTE' | 'ENVIADA' | 'FALLIDA';
  fechaEnvio: string | null;
  fechaCreacion: string | null;
}

export interface FiltrosEntrega {
  idEstadoEntrega?: number | null;
  idRepartidor?: number | null;
  desde?: string | null;
  hasta?: string | null;
}
