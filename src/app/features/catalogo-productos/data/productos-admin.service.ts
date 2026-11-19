import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Pagina } from '../../../shared/models/comun.models';
import {
  Categoria,
  Color,
  Complemento,
  DisponibilidadProducto,
  ProductoAdmin,
  ProductoImagen,
  ProductoRequest,
  RecetaItem,
} from './catalogo.models';

export interface FiltrosProductoAdmin {
  activo?: boolean | null;
  idCategoria?: number | null;
  texto?: string | null;
  page?: number;
  size?: number;
}

/** Gestión del catálogo para la administradora (requiere rol ADMIN). */
@Injectable({ providedIn: 'root' })
export class ProductosAdminService {
  private readonly http = inject(HttpClient);

  // ---------- productos ----------
  buscar(f: FiltrosProductoAdmin): Observable<Pagina<ProductoAdmin>> {
    let params = new HttpParams().set('page', f.page ?? 0).set('size', f.size ?? 20);
    if (f.activo !== null && f.activo !== undefined) {
      params = params.set('activo', f.activo);
    }
    if (f.idCategoria) {
      params = params.set('idCategoria', f.idCategoria);
    }
    if (f.texto?.trim()) {
      params = params.set('texto', f.texto.trim());
    }
    return this.http.get<Pagina<ProductoAdmin>>('/api/producto', { params });
  }

  obtener(id: number): Observable<ProductoAdmin> {
    return this.http.get<ProductoAdmin>(`/api/producto/${id}`);
  }

  crear(dto: ProductoRequest): Observable<ProductoAdmin> {
    return this.http.post<ProductoAdmin>('/api/producto', dto);
  }

  actualizar(id: number, dto: ProductoRequest): Observable<ProductoAdmin> {
    return this.http.put<ProductoAdmin>(`/api/producto/${id}`, dto);
  }

  desactivar(id: number): Observable<void> {
    return this.http.delete<void>(`/api/producto/${id}`);
  }

  activar(id: number): Observable<ProductoAdmin> {
    return this.http.patch<ProductoAdmin>(`/api/producto/${id}/activar`, {});
  }

  actualizarStock(id: number, stockDisponible: number): Observable<ProductoAdmin> {
    return this.http.patch<ProductoAdmin>(`/api/producto/${id}/stock`, { stockDisponible });
  }

  // ---------- imágenes del producto ----------
  imagenes(idProducto: number): Observable<ProductoImagen[]> {
    return this.http.get<ProductoImagen[]>(`/api/producto/${idProducto}/imagen`);
  }

  subirImagen(idProducto: number, archivo: File, principal: boolean): Observable<ProductoImagen> {
    const datos = new FormData();
    datos.append('archivo', archivo);
    return this.http.post<ProductoImagen>(`/api/producto/${idProducto}/imagen`, datos, {
      params: new HttpParams().set('principal', principal),
    });
  }

  marcarPrincipal(idProducto: number, idImagen: number): Observable<ProductoImagen> {
    return this.http.patch<ProductoImagen>(`/api/producto/${idProducto}/imagen/${idImagen}/principal`, {});
  }

  eliminarImagen(idProducto: number, idImagen: number): Observable<void> {
    return this.http.delete<void>(`/api/producto/${idProducto}/imagen/${idImagen}`);
  }

  // ---------- receta ----------
  receta(idProducto: number): Observable<RecetaItem[]> {
    return this.http.get<RecetaItem[]>(`/api/receta-producto/producto/${idProducto}`);
  }

  guardarInsumoReceta(idProducto: number, idInsumo: number, cantidadRequerida: number): Observable<RecetaItem> {
    return this.http.post<RecetaItem>(`/api/receta-producto/producto/${idProducto}`, {
      idInsumo,
      cantidadRequerida,
    });
  }

  quitarInsumoReceta(idProducto: number, idInsumo: number): Observable<void> {
    return this.http.delete<void>(`/api/receta-producto/producto/${idProducto}/insumo/${idInsumo}`);
  }

  disponibilidad(idProducto: number): Observable<DisponibilidadProducto> {
    return this.http.get<DisponibilidadProducto>(`/api/receta-producto/disponibilidad/${idProducto}`);
  }

  // ---------- categorías ----------
  categorias(): Observable<Categoria[]> {
    return this.http.get<Categoria[]>('/api/categoria-producto');
  }
  guardarCategoria(id: number | null, dto: { nombre: string; descripcion: string | null }): Observable<Categoria> {
    return id
      ? this.http.put<Categoria>(`/api/categoria-producto/${id}`, dto)
      : this.http.post<Categoria>('/api/categoria-producto', dto);
  }
  cambiarEstadoCategoria(id: number, activar: boolean): Observable<unknown> {
    return activar
      ? this.http.patch(`/api/categoria-producto/${id}/activar`, {})
      : this.http.delete(`/api/categoria-producto/${id}`);
  }

  // ---------- colores ----------
  colores(): Observable<Color[]> {
    return this.http.get<Color[]>('/api/color');
  }
  guardarColor(id: number | null, dto: { nombre: string; codigoHex: string | null }): Observable<Color> {
    return id ? this.http.put<Color>(`/api/color/${id}`, dto) : this.http.post<Color>('/api/color', dto);
  }
  cambiarEstadoColor(id: number, activar: boolean): Observable<unknown> {
    return activar ? this.http.patch(`/api/color/${id}/activar`, {}) : this.http.delete(`/api/color/${id}`);
  }

  // ---------- complementos ----------
  complementos(): Observable<Complemento[]> {
    return this.http.get<Complemento[]>('/api/complemento');
  }
  guardarComplemento(
    id: number | null,
    dto: { idInsumo: number | null; nombre: string; descripcion: string | null; precio: number },
  ): Observable<Complemento> {
    return id
      ? this.http.put<Complemento>(`/api/complemento/${id}`, dto)
      : this.http.post<Complemento>('/api/complemento', dto);
  }
  cambiarEstadoComplemento(id: number, activar: boolean): Observable<unknown> {
    return activar
      ? this.http.patch(`/api/complemento/${id}/activar`, {})
      : this.http.delete(`/api/complemento/${id}`);
  }
}
