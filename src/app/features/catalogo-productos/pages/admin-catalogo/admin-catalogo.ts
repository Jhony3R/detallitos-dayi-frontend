import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { catchError, Observable, of } from 'rxjs';
import { mensajeError } from '../../../../core/api/api-error';
import { ToastService } from '../../../../core/ui/toast.service';
import { SolesPipe } from '../../../../shared/pipes/soles.pipe';
import { ApiAssetDirective } from '../../../../shared/ui/api-asset.directive';
import { EstadoVacio } from '../../../../shared/ui/estado-vacio';
import { Modal } from '../../../../shared/ui/modal';
import { elementosPagina, Paginacion } from '../../../../shared/ui/paginacion';
import { Insumo } from '../../../inventario/data/inventario.models';
import { InventarioService } from '../../../inventario/data/inventario.service';
import { FichaProducto } from '../../components/ficha-producto';
import { Categoria, Color, Complemento, ProductoAdmin } from '../../data/catalogo.models';
import { ProductosAdminService } from '../../data/productos-admin.service';

type Pestana = 'productos' | 'categorias' | 'colores' | 'complementos';

interface Edicion {
  tipo: 'categoria' | 'color' | 'complemento';
  id: number | null;
  nombre: string;
  descripcion: string;
  codigoHex: string;
  precio: number;
  idInsumo: number | null;
}

/** Catálogo y recetas: productos, categorías, colores y complementos (R2.1–R2.3). */
@Component({
  selector: 'app-admin-catalogo',
  imports: [FormsModule, SolesPipe, EstadoVacio, Modal, FichaProducto, ApiAssetDirective, Paginacion],
  templateUrl: './admin-catalogo.html',
})
export class AdminCatalogo implements OnInit {
  private readonly api = inject(ProductosAdminService);
  private readonly inventario = inject(InventarioService);
  private readonly toast = inject(ToastService);

  protected readonly pestana = signal<Pestana>('productos');

  protected readonly productos = signal<ProductoAdmin[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly pagina = signal(0);
  protected readonly totalPaginas = signal(0);
  protected readonly totalElementos = signal(0);
  protected texto = '';
  protected idCategoria: number | null = null;
  protected filtroActivo: boolean | null = true;

  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly paginaCategorias = signal(0);
  protected readonly colores = signal<Color[]>([]);
  protected readonly complementos = signal<Complemento[]>([]);
  protected readonly paginaComplementos = signal(0);
  protected readonly insumos = signal<Insumo[]>([]);

  /** undefined = cerrada; null = producto nuevo. */
  protected readonly ficha = signal<ProductoAdmin | null | undefined>(undefined);
  protected readonly edicion = signal<Edicion | null>(null);
  protected readonly guardando = signal(false);

  protected readonly categoriasActivas = computed(() => this.categorias().filter((c) => c.activo));
  protected readonly coloresActivos = computed(() => this.colores().filter((c) => c.activo));
  protected readonly categoriasPaginadas = computed(() => elementosPagina(this.categorias(), this.paginaCategorias()));
  protected readonly complementosPaginados = computed(() => elementosPagina(this.complementos(), this.paginaComplementos()));

  ngOnInit(): void {
    this.cargarMaestros();
    this.buscar();
  }

  protected cargarMaestros(): void {
    this.api.categorias().pipe(catchError(() => of([] as Categoria[]))).subscribe((c) => { this.categorias.set(c); this.paginaCategorias.set(0); });
    this.api.colores().pipe(catchError(() => of([] as Color[]))).subscribe((c) => this.colores.set(c));
    this.api.complementos().pipe(catchError(() => of([] as Complemento[]))).subscribe((c) => { this.complementos.set(c); this.paginaComplementos.set(0); });
    this.inventario.insumos({ activo: true }).pipe(catchError(() => of([] as Insumo[]))).subscribe((i) => this.insumos.set(i));
  }

  protected buscar(pagina = 0): void {
    this.cargando.set(true);
    this.error.set(null);
    this.api.buscar({ texto: this.texto, idCategoria: this.idCategoria, activo: this.filtroActivo, page: pagina, size: 20 }).subscribe({
      next: (p) => {
        this.productos.set(p.contenido);
        this.pagina.set(p.pagina);
        this.totalPaginas.set(p.totalPaginas);
        this.totalElementos.set(p.totalElementos);
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(mensajeError(e, 'No se pudieron cargar los productos'));
        this.cargando.set(false);
      },
    });
  }

  protected imagenPrincipal(p: ProductoAdmin): string | null {
    return (p.productoImagen.find((i) => i.esPrincipal) ?? p.productoImagen[0])?.urlImagen ?? null;
  }

  protected productoCambiado(p: ProductoAdmin): void {
    const existe = this.productos().some((x) => x.idProducto === p.idProducto);
    this.productos.update((lista) => (existe ? lista.map((x) => (x.idProducto === p.idProducto ? p : x)) : [p, ...lista]));
  }

  protected cambiarEstadoProducto(p: ProductoAdmin): void {
    if (p.activo && !confirm(`¿Ocultar "${p.nombre}" del catálogo?`)) {
      return;
    }
    const peticion: Observable<unknown> = p.activo ? this.api.desactivar(p.idProducto) : this.api.activar(p.idProducto);
    peticion.subscribe({
      next: () => {
        this.toast.exito(p.activo ? 'Producto desactivado.' : 'Producto activado.');
        this.buscar(this.pagina());
      },
      error: (e) => this.toast.error(e),
    });
  }

  // ---------- maestros ----------
  protected abrirEdicion(tipo: Edicion['tipo'], item: Categoria | Color | Complemento | null): void {
    this.edicion.set({
      tipo,
      id: item ? ('idCategoriaProducto' in item ? item.idCategoriaProducto : 'idColor' in item ? item.idColor : item.idComplemento) : null,
      nombre: item?.nombre ?? '',
      descripcion: (item && 'descripcion' in item ? item.descripcion : null) ?? '',
      codigoHex: (item && 'codigoHex' in item ? item.codigoHex : null) ?? '#F48FB1',
      precio: item && 'precio' in item ? item.precio : 0,
      idInsumo: item && 'idInsumo' in item ? item.idInsumo : null,
    });
  }

  protected guardarEdicion(): void {
    const e = this.edicion();
    if (!e || !e.nombre.trim()) {
      this.toast.info('El nombre es obligatorio.');
      return;
    }
    if (e.tipo === 'complemento' && (!Number.isFinite(e.precio) || e.precio < 0)) {
      this.toast.info('El precio del complemento debe ser un número igual o mayor que cero.');
      return;
    }
    if (e.tipo === 'color' && e.codigoHex && !/^#[0-9A-Fa-f]{6}$/.test(e.codigoHex)) {
      this.toast.info('El código de color debe tener el formato #RRGGBB.');
      return;
    }
    const nombre = e.nombre.trim();
    const descripcion = e.descripcion.trim() || null;
    const peticion: Observable<unknown> =
      e.tipo === 'categoria'
        ? this.api.guardarCategoria(e.id, { nombre, descripcion })
        : e.tipo === 'color'
          ? this.api.guardarColor(e.id, { nombre, codigoHex: e.codigoHex || null })
          : this.api.guardarComplemento(e.id, { nombre, descripcion, precio: e.precio, idInsumo: e.idInsumo });
    this.guardando.set(true);
    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.edicion.set(null);
        this.toast.exito('Guardado.');
        this.cargarMaestros();
      },
      error: (err) => {
        this.guardando.set(false);
        this.toast.error(err, 'No se pudo guardar');
      },
    });
  }

  protected cambiarEstado(tipo: Edicion['tipo'], id: number, activo: boolean): void {
    const peticion =
      tipo === 'categoria'
        ? this.api.cambiarEstadoCategoria(id, !activo)
        : tipo === 'color'
          ? this.api.cambiarEstadoColor(id, !activo)
          : this.api.cambiarEstadoComplemento(id, !activo);
    peticion.subscribe({
      next: () => {
        this.toast.exito(activo ? 'Desactivado.' : 'Activado.');
        this.cargarMaestros();
      },
      error: (e) => this.toast.error(e),
    });
  }

  protected nombreInsumo(id: number | null): string {
    return id ? (this.insumos().find((i) => i.idInsumo === id)?.nombre ?? `#${id}`) : '—';
  }
}
