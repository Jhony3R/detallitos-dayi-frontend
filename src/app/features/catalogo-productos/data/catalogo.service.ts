import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Pagina } from '../../../shared/models/comun.models';
import {
  Categoria,
  Color,
  ComplementoPublico,
  FiltrosCatalogo,
  ProductoDetalle,
  ProductoResumen,
} from './catalogo.models';

/** Catálogo público (GET /api/catalogo/**, no requiere sesión). */
@Injectable({ providedIn: 'root' })
export class CatalogoService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/catalogo';

  categorias(): Observable<Categoria[]> {
    return this.http.get<Categoria[]>(`${this.base}/categorias`);
  }

  colores(): Observable<Color[]> {
    return this.http.get<Color[]>(`${this.base}/colores`);
  }

  complementos(): Observable<ComplementoPublico[]> {
    return this.http.get<ComplementoPublico[]>(`${this.base}/complementos`);
  }

  productos(f: FiltrosCatalogo): Observable<Pagina<ProductoResumen>> {
    let params = new HttpParams()
      .set('page', f.page ?? 0)
      .set('size', f.size ?? 12)
      .set('orden', f.orden ?? 'recientes')
      .set('soloDisponibles', f.soloDisponibles ?? false);
    if (f.idCategoria) {
      params = params.set('idCategoria', f.idCategoria);
    }
    if (f.precioMin !== null && f.precioMin !== undefined) {
      params = params.set('precioMin', f.precioMin);
    }
    if (f.precioMax !== null && f.precioMax !== undefined) {
      params = params.set('precioMax', f.precioMax);
    }
    if (f.texto?.trim()) {
      params = params.set('texto', f.texto.trim());
    }
    return this.http.get<Pagina<ProductoResumen>>(`${this.base}/productos`, { params });
  }

  producto(id: number): Observable<ProductoDetalle> {
    return this.http.get<ProductoDetalle>(`${this.base}/productos/${id}`);
  }
}
