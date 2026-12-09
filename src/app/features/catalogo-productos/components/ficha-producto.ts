import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, forkJoin, of } from 'rxjs';
import { ToastService } from '../../../core/ui/toast.service';
import { ApiAssetDirective } from '../../../shared/ui/api-asset.directive';
import { Modal } from '../../../shared/ui/modal';
import { elementosPagina, Paginacion } from '../../../shared/ui/paginacion';
import { Insumo } from '../../inventario/data/inventario.models';
import { InventarioService } from '../../inventario/data/inventario.service';
import {
  Categoria,
  Color,
  DisponibilidadProducto,
  ProductoAdmin,
  ProductoImagen,
  RecetaItem,
} from '../data/catalogo.models';
import { ProductosAdminService } from '../data/productos-admin.service';

type Pestana = 'datos' | 'imagenes' | 'receta';

/** Ficha de producto: datos generales, imágenes y receta con disponibilidad (R2.1, R5.1). */
@Component({
  selector: 'app-ficha-producto',
  imports: [ReactiveFormsModule, FormsModule, DecimalPipe, Modal, ApiAssetDirective, Paginacion],
  templateUrl: './ficha-producto.html',
})
export class FichaProducto implements OnInit {
  /** null = producto nuevo. */
  readonly producto = input<ProductoAdmin | null>(null);
  readonly categorias = input.required<Categoria[]>();
  readonly colores = input.required<Color[]>();
  readonly cambiado = output<ProductoAdmin>();
  readonly cerrar = output<void>();

  private readonly api = inject(ProductosAdminService);
  private readonly inventario = inject(InventarioService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly actual = signal<ProductoAdmin | null>(null);
  protected readonly pestana = signal<Pestana>('datos');
  protected readonly guardando = signal(false);
  protected readonly coloresElegidos = signal<Set<number>>(new Set());

  protected readonly imagenes = signal<ProductoImagen[]>([]);
  protected readonly subiendo = signal(false);

  protected readonly receta = signal<RecetaItem[]>([]);
  protected readonly paginaReceta = signal(0);
  protected readonly recetaPaginada = computed(() => elementosPagina(this.receta(), this.paginaReceta()));
  protected readonly disponibilidad = signal<DisponibilidadProducto | null>(null);
  protected readonly insumos = signal<Insumo[]>([]);
  protected idInsumo: number | null = null;
  protected cantidadInsumo = 1;
  protected nuevoStock = 0;

  protected readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(120)]],
    idCategoriaProducto: [0, Validators.min(1)],
    precio: [0, [Validators.required, Validators.min(0)]],
    stockDisponible: [0, [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)]],
    descripcion: ['', Validators.maxLength(5000)],
    caracteristicas: ['', Validators.maxLength(5000)],
  });

  ngOnInit(): void {
    const p = this.producto();
    this.actual.set(p);
    if (p) {
      this.llenar(p);
      this.cargarExtras(p.idProducto);
    }
  }

  private llenar(p: ProductoAdmin): void {
    this.form.reset({
      nombre: p.nombre,
      idCategoriaProducto: p.idCategoriaProducto,
      precio: p.precio,
      stockDisponible: p.stockDisponible ?? 0,
      descripcion: p.descripcion ?? '',
      caracteristicas: p.caracteristicas ?? '',
    });
    this.coloresElegidos.set(new Set(p.productoColor.map((c) => c.idColor)));
    this.imagenes.set(p.productoImagen);
    this.nuevoStock = p.stockDisponible ?? 0;
  }

  private cargarExtras(id: number): void {
    forkJoin({
      imagenes: this.api.imagenes(id).pipe(catchError(() => of(this.imagenes()))),
      receta: this.api.receta(id).pipe(catchError(() => of([] as RecetaItem[]))),
      disponibilidad: this.api.disponibilidad(id).pipe(catchError(() => of(null))),
      insumos: this.inventario.insumos({ activo: true }).pipe(catchError(() => of([] as Insumo[]))),
    }).subscribe((r) => {
      this.imagenes.set(r.imagenes);
      this.receta.set(r.receta);
      this.paginaReceta.set(0);
      this.disponibilidad.set(r.disponibilidad);
      this.insumos.set(r.insumos);
    });
  }

  protected alternarColor(id: number): void {
    this.coloresElegidos.update((s) => {
      const n = new Set(s);
      if (n.has(id)) {
        n.delete(id);
      } else {
        n.add(id);
      }
      return n;
    });
  }

  protected guardar(): void {
    const v = this.form.getRawValue();
    if (this.form.invalid || !v.idCategoriaProducto) {
      this.form.markAllAsTouched();
      return;
    }
    const dto = {
      idCategoriaProducto: v.idCategoriaProducto,
      nombre: v.nombre.trim(),
      descripcion: v.descripcion.trim() || null,
      caracteristicas: v.caracteristicas.trim() || null,
      precio: Math.round(v.precio * 100) / 100,
      stockDisponible: Math.floor(v.stockDisponible),
      idsColores: [...this.coloresElegidos()],
    };
    const p = this.actual();
    this.guardando.set(true);
    (p ? this.api.actualizar(p.idProducto, dto) : this.api.crear(dto)).subscribe({
      next: (guardado) => {
        this.guardando.set(false);
        this.toast.exito(p ? 'Producto actualizado.' : 'Producto creado. Agrega sus imágenes y su receta.');
        this.actual.set(guardado);
        this.llenar(guardado);
        this.cambiado.emit(guardado);
        if (!p) {
          this.cargarExtras(guardado.idProducto);
          this.pestana.set('imagenes');
        }
      },
      error: (e) => {
        this.guardando.set(false);
        this.toast.error(e, 'No se pudo guardar el producto');
      },
    });
  }

  protected guardarStock(): void {
    const p = this.actual();
    if (!p || !Number.isInteger(this.nuevoStock) || this.nuevoStock < 0) {
      this.toast.info('El stock debe ser un número entero igual o mayor que cero.');
      return;
    }
    this.api.actualizarStock(p.idProducto, this.nuevoStock).subscribe({
      next: (g) => {
        this.toast.exito('Stock actualizado.');
        this.actual.set(g);
        this.form.patchValue({ stockDisponible: g.stockDisponible ?? 0 });
        this.cambiado.emit(g);
        this.cargarExtras(g.idProducto);
      },
      error: (e) => this.toast.error(e, 'No se pudo actualizar el stock'),
    });
  }

  // ---------- imágenes ----------
  protected subir(evento: Event): void {
    const p = this.actual();
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0] ?? null;
    entrada.value = '';
    if (!p || !archivo) {
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type) || archivo.size > 5 * 1024 * 1024) {
      this.toast.error('La imagen debe ser JPG, PNG o WEBP y pesar como máximo 5 MB.');
      return;
    }
    this.subiendo.set(true);
    this.api.subirImagen(p.idProducto, archivo, this.imagenes().length === 0).subscribe({
      next: () => {
        this.subiendo.set(false);
        this.recargarImagenes(p.idProducto);
      },
      error: (e) => {
        this.subiendo.set(false);
        this.toast.error(e, 'No se pudo subir la imagen');
      },
    });
  }

  protected marcarPrincipal(img: ProductoImagen): void {
    const idProducto = this.actual()?.idProducto;
    if (!idProducto) {
      this.toast.error('No se encontró el producto para actualizar la imagen.');
      return;
    }
    this.api.marcarPrincipal(idProducto, img.idProductoImagen).subscribe({
      next: () => this.recargarImagenes(idProducto),
      error: (e) => this.toast.error(e),
    });
  }

  protected eliminarImagen(img: ProductoImagen): void {
    if (!confirm('¿Eliminar esta imagen?')) {
      return;
    }
    const idProducto = this.actual()?.idProducto;
    if (!idProducto) {
      this.toast.error('No se encontró el producto para eliminar la imagen.');
      return;
    }
    this.api.eliminarImagen(idProducto, img.idProductoImagen).subscribe({
      next: () => this.recargarImagenes(idProducto),
      error: (e) => this.toast.error(e),
    });
  }

  private recargarImagenes(idProducto: number): void {
    this.api.imagenes(idProducto).subscribe({
      next: (i) => {
        this.imagenes.set(i);
        const p = this.actual();
        if (p) {
          this.cambiado.emit({ ...p, productoImagen: i });
        }
      },
    });
  }

  // ---------- receta ----------
  protected agregarInsumo(): void {
    const p = this.actual();
    if (!p || !this.idInsumo || this.cantidadInsumo <= 0) {
      this.toast.info('Elige un insumo y una cantidad mayor que 0.');
      return;
    }
    this.api.guardarInsumoReceta(p.idProducto, this.idInsumo, this.cantidadInsumo).subscribe({
      next: () => {
        this.idInsumo = null;
        this.cantidadInsumo = 1;
        this.cargarExtras(p.idProducto);
      },
      error: (e) => this.toast.error(e, 'No se pudo guardar el insumo de la receta'),
    });
  }

  protected quitarInsumo(r: RecetaItem): void {
    this.api.quitarInsumoReceta(r.idProducto, r.idInsumo).subscribe({
      next: () => this.cargarExtras(r.idProducto),
      error: (e) => this.toast.error(e),
    });
  }

  protected dispDe(idInsumo: number) {
    return this.disponibilidad()?.detallesReceta.find((d) => d.idInsumo === idInsumo) ?? null;
  }

  protected unidadDe(idInsumo: number | null): string {
    return this.insumos().find((i) => i.idInsumo === idInsumo)?.unidadMedida?.abreviatura ?? '';
  }
}
