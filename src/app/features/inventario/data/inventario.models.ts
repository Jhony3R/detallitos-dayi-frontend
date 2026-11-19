export interface UnidadMedida {
  idUnidadMedida: number;
  nombre: string;
  abreviatura: string;
  activo: boolean;
}

export interface Insumo {
  idInsumo: number;
  nombre: string;
  unidadMedida: UnidadMedida | null;
  stockActual: number;
  stockMinimo: number;
  activo: boolean;
}

export interface InsumoRequest {
  nombre: string;
  idUnidadMedida: number;
  stockMinimo: number;
}

export type TipoMovimiento = 'ENTRADA' | 'SALIDA' | 'AJUSTE';

export interface Movimiento {
  idMovimientoInventario: number;
  idInsumo: number;
  nombreInsumo: string;
  idPedido: number | null;
  codigoPedido: string | null;
  idUsuario: number | null;
  username: string | null;
  tipoMovimiento: TipoMovimiento;
  cantidad: number;
  stockResultante: number;
  motivo: string | null;
  fechaMovimiento: string;
}

export interface MovimientoRequest {
  idInsumo: number;
  idPedido: number | null;
  tipoMovimiento: TipoMovimiento;
  /** En AJUSTE, la cantidad es el nuevo stock (el backend lo reemplaza). */
  cantidad: number;
  motivo: string | null;
}

export interface AlertaStock {
  idAlertaStock: number;
  idInsumo: number;
  nombreInsumo: string;
  stockAlGenerar: number;
  stockMinimo: number;
  estado: 'PENDIENTE' | 'ATENDIDA';
  fechaGeneracion: string;
  fechaAtencion: string | null;
}

export interface ResumenInventario {
  totalInsumos: number;
  totalInsumosActivos: number;
  insumosBajoStock: number;
  alertasPendientes: number;
  productosSinStock: number;
}

export interface FiltrosInsumo {
  activo?: boolean | null;
  idUnidad?: number | null;
  texto?: string | null;
  bajoStock?: boolean | null;
}

export interface FiltrosMovimiento {
  idInsumo?: number | null;
  idPedido?: number | null;
  tipo?: TipoMovimiento | null;
  desde?: string | null;
  hasta?: string | null;
}
