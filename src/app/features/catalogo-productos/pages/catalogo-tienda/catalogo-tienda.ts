import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { mensajeError } from '../../../../core/api/api-error';
import { SolesPipe } from '../../../../shared/pipes/soles.pipe';
import { ApiAssetDirective } from '../../../../shared/ui/api-asset.directive';
import { EstadoVacio } from '../../../../shared/ui/estado-vacio';
import { Categoria, OrdenCatalogo, ProductoResumen } from '../../data/catalogo.models';
import { CatalogoService } from '../../data/catalogo.service';

/** Catálogo público con filtros por categoría, precio y texto (R2.1, R2.2). */
@Component({
  selector: 'app-catalogo-tienda',
  imports: [FormsModule, RouterLink, SolesPipe, EstadoVacio, ApiAssetDirective],
  templateUrl: './catalogo-tienda.html',
})
export class CatalogoTienda implements OnInit {
  private readonly catalogo = inject(CatalogoService);

  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly productos = signal<ProductoResumen[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly pagina = signal(0);
  protected readonly totalPaginas = signal(0);
  protected readonly totalElementos = signal(0);

  // Filtros (ligados con ngModel)
  protected texto = '';
  protected idCategoria: number | null = null;
  protected precioMin: number | null = null;
  protected precioMax: number | null = null;
  protected soloDisponibles = false;
  protected orden: OrdenCatalogo = 'recientes';

  protected readonly ordenes: { valor: OrdenCatalogo; texto: string }[] = [
    { valor: 'recientes', texto: 'Novedades' },
    { valor: 'precio_asc', texto: 'Precio: menor a mayor' },
    { valor: 'precio_desc', texto: 'Precio: mayor a menor' },
    { valor: 'nombre', texto: 'Nombre (A–Z)' },
  ];

  ngOnInit(): void {
    this.catalogo.categorias().subscribe({ next: (c) => this.categorias.set(c) });
    this.buscar();
  }

  protected elegirCategoria(id: number | null): void {
    this.idCategoria = id;
    this.buscar();
  }

  protected limpiar(): void {
    this.texto = '';
    this.idCategoria = null;
    this.precioMin = null;
    this.precioMax = null;
    this.soloDisponibles = false;
    this.orden = 'recientes';
    this.buscar();
  }

  protected buscar(pagina = 0): void {
    if (this.precioMin !== null && this.precioMax !== null && this.precioMin > this.precioMax) {
      this.error.set('El precio mínimo no puede ser mayor que el máximo.');
      return;
    }
    this.cargando.set(true);
    this.error.set(null);
    this.catalogo
      .productos({
        texto: this.texto,
        idCategoria: this.idCategoria,
        precioMin: this.precioMin,
        precioMax: this.precioMax,
        soloDisponibles: this.soloDisponibles,
        orden: this.orden,
        page: pagina,
        size: 12,
      })
      .subscribe({
        next: (p) => {
          this.productos.set(p.contenido);
          this.pagina.set(p.pagina);
          this.totalPaginas.set(p.totalPaginas);
          this.totalElementos.set(p.totalElementos);
          this.cargando.set(false);
        },
        error: (e) => {
          this.productos.set([]);
          this.error.set(mensajeError(e, 'No se pudo cargar el catálogo'));
          this.cargando.set(false);
        },
      });
  }
}
