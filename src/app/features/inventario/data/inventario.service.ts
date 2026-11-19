import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AlertaStock,
  FiltrosInsumo,
  FiltrosMovimiento,
  Insumo,
  InsumoRequest,
  Movimiento,
  MovimientoRequest,
  ResumenInventario,
  UnidadMedida,
} from './inventario.models';

/** Insumos, kardex, alertas y unidades de medida (requiere rol ADMIN). */
@Injectable({ providedIn: 'root' })
export class InventarioService {
  private readonly http = inject(HttpClient);

  resumen(): Observable<ResumenInventario> {
    return this.http.get<ResumenInventario>('/api/inventario/resumen');
  }

  // ---------- insumos ----------
  insumos(f: FiltrosInsumo = {}): Observable<Insumo[]> {
    let params = new HttpParams();
    if (f.activo !== null && f.activo !== undefined) {
      params = params.set('activo', f.activo);
    }
    if (f.idUnidad) {
      params = params.set('idUnidad', f.idUnidad);
    }
    if (f.texto?.trim()) {
      params = params.set('texto', f.texto.trim());
    }
    if (f.bajoStock) {
      params = params.set('bajoStock', true);
    }
    return this.http.get<Insumo[]>('/api/insumo', { params });
  }

  guardarInsumo(id: number | null, dto: InsumoRequest): Observable<Insumo> {
    return id
      ? this.http.put<Insumo>(`/api/insumo/${id}`, dto)
      : this.http.post<Insumo>('/api/insumo', dto);
  }

  cambiarEstadoInsumo(id: number, activar: boolean): Observable<unknown> {
    return activar
      ? this.http.patch(`/api/insumo/${id}/activar`, {})
      : this.http.delete(`/api/insumo/${id}`);
  }

  // ---------- kardex ----------
  movimientos(f: FiltrosMovimiento = {}): Observable<Movimiento[]> {
    let params = new HttpParams();
    if (f.idInsumo) {
      params = params.set('idInsumo', f.idInsumo);
    }
    if (f.idPedido) {
      params = params.set('idPedido', f.idPedido);
    }
    if (f.tipo) {
      params = params.set('tipo', f.tipo);
    }
    if (f.desde) {
      params = params.set('desde', f.desde);
    }
    if (f.hasta) {
      params = params.set('hasta', f.hasta);
    }
    return this.http.get<Movimiento[]>('/api/movimiento-inventario', { params });
  }

  registrarMovimiento(dto: MovimientoRequest): Observable<Movimiento> {
    return this.http.post<Movimiento>('/api/movimiento-inventario', dto);
  }

  // ---------- alertas ----------
  alertas(estado: 'PENDIENTE' | 'ATENDIDA' | null = null): Observable<AlertaStock[]> {
    const params = estado ? new HttpParams().set('estado', estado) : new HttpParams();
    return this.http.get<AlertaStock[]>('/api/alerta-stock', { params });
  }

  atenderAlerta(id: number): Observable<AlertaStock> {
    return this.http.patch<AlertaStock>(`/api/alerta-stock/${id}/atender`, {});
  }

  // ---------- unidades de medida ----------
  unidades(soloActivos = false): Observable<UnidadMedida[]> {
    return this.http.get<UnidadMedida[]>('/api/unidad-medida', {
      params: new HttpParams().set('soloActivos', soloActivos),
    });
  }

  guardarUnidad(id: number | null, dto: { nombre: string; abreviatura: string }): Observable<UnidadMedida> {
    return id
      ? this.http.put<UnidadMedida>(`/api/unidad-medida/${id}`, dto)
      : this.http.post<UnidadMedida>('/api/unidad-medida', dto);
  }

  cambiarEstadoUnidad(id: number, activar: boolean): Observable<unknown> {
    return activar
      ? this.http.patch(`/api/unidad-medida/${id}/activar`, {})
      : this.http.delete(`/api/unidad-medida/${id}`);
  }
}
