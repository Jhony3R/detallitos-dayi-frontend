import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { mensajeError } from '../../../../core/api/api-error';
import { ToastService } from '../../../../core/ui/toast.service';
import { SolesPipe } from '../../../../shared/pipes/soles.pipe';
import { ApiAssetDirective } from '../../../../shared/ui/api-asset.directive';
import { EstadoVacio } from '../../../../shared/ui/estado-vacio';
import { CarritoService } from '../../../pedidos/data/carrito.service';
import { Color, ComplementoPublico, maximoPedidoProducto, ProductoDetalle } from '../../data/catalogo.models';
import { CatalogoService } from '../../data/catalogo.service';

const TAMANO_MAXIMO = 5 * 1024 * 1024;
const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png'];
export const MAX_ESPECIFICACIONES = 500;

/**
 * Personalización en dos pasos:
 *  1. color y complementos (R3.3, R2.3)
 *  2. dedicatoria / indicaciones e imagen de referencia (R3.3, R3.4)
 */
@Component({
  selector: 'app-personalizar',
  imports: [FormsModule, RouterLink, SolesPipe, EstadoVacio, ApiAssetDirective],
  templateUrl: './personalizar.html',
})
export class Personalizar implements OnInit {
  /** :id de la ruta (withComponentInputBinding). */
  readonly id = input.required<string>();

  private readonly catalogo = inject(CatalogoService);
  private readonly carrito = inject(CarritoService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly maxEspecificaciones = MAX_ESPECIFICACIONES;
  protected readonly producto = signal<ProductoDetalle | null>(null);
  protected readonly complementos = signal<ComplementoPublico[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly paso = signal<1 | 2>(1);
  protected readonly imagenActiva = signal(0);
  protected readonly cantidad = signal(1);
  protected readonly maximoDisponible = computed(() => {
    const p = this.producto();
    return p ? maximoPedidoProducto(p) : 0;
  });
  protected readonly stockExactoDisponible = computed(() => {
    const maximo = this.producto()?.cantidadMaximaPedido;
    return typeof maximo === 'number' && Number.isFinite(maximo) && maximo >= 0;
  });
  protected readonly color = signal<Color | null>(null);
  protected readonly elegidos = signal<Set<number>>(new Set());
  protected readonly especificaciones = signal('');
  protected readonly archivo = signal<File | null>(null);
  protected readonly vistaPrevia = signal<string | null>(null);
  protected readonly errorArchivo = signal<string | null>(null);

  protected readonly inspiraciones: { titulo: string; texto: string }[] = [
    { titulo: 'Cumpleaños', texto: '¡Feliz cumpleaños! Que este nuevo año te traiga tanta alegría como la que nos regalas.' },
    { titulo: 'Aniversario', texto: 'Feliz aniversario. Gracias por cada día a tu lado; te elegiría una y mil veces.' },
    { titulo: 'Agradecimiento', texto: 'Gracias de corazón por todo lo que haces. Este detalle es para ti.' },
    { titulo: 'Amor', texto: 'Para la persona que ilumina mis días. Con todo mi cariño.' },
  ];

  protected readonly complementosElegidos = computed(() =>
    this.complementos().filter((c) => this.elegidos().has(c.idComplemento)),
  );

  protected readonly subtotal = computed(() => {
    const p = this.producto();
    if (!p) {
      return 0;
    }
    const n = this.cantidad();
    const extras = this.complementosElegidos().reduce((s, c) => s + c.precio * n, 0);
    return p.precio * n + extras;
  });

  protected readonly imagenes = computed(() => {
    const p = this.producto();
    if (!p) {
      return [];
    }
    return [...p.productoImagen].sort(
      (a, b) => Number(b.esPrincipal) - Number(a.esPrincipal) || (a.orden ?? 0) - (b.orden ?? 0),
    );
  });

  ngOnInit(): void {
    const id = Number(this.id());
    forkJoin({ producto: this.catalogo.producto(id), complementos: this.catalogo.complementos() }).subscribe({
      next: ({ producto, complementos }) => {
        this.producto.set(producto);
        this.complementos.set(complementos);
        if (producto.productoColor.length === 1) {
          this.color.set(producto.productoColor[0]);
        }
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(mensajeError(e, 'No se pudo cargar el producto'));
        this.cargando.set(false);
      },
    });
  }

  protected cambiarCantidad(delta: number): void {
    const maximo = this.maximoDisponible();
    if (maximo < 1) {
      return;
    }
    this.cantidad.update((n) => Math.max(1, Math.min(maximo, n + delta)));
  }

  protected alternarComplemento(id: number): void {
    this.elegidos.update((actual) => {
      const nuevo = new Set(actual);
      if (nuevo.has(id)) {
        nuevo.delete(id);
      } else {
        nuevo.add(id);
      }
      return nuevo;
    });
  }

  protected irPaso2(): void {
    const p = this.producto();
    if (p && p.productoColor.length > 0 && !this.color()) {
      this.toast.info('Elige un color para tu arreglo.');
      return;
    }
    this.paso.set(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected usarInspiracion(texto: string): void {
    this.especificaciones.set(texto.slice(0, MAX_ESPECIFICACIONES));
  }

  protected elegirArchivo(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0] ?? null;
    entrada.value = '';
    this.errorArchivo.set(null);
    if (!archivo) {
      return;
    }
    if (!TIPOS_PERMITIDOS.includes(archivo.type)) {
      this.errorArchivo.set('Solo se aceptan imágenes JPG o PNG.');
      return;
    }
    if (archivo.size > TAMANO_MAXIMO) {
      this.errorArchivo.set('La imagen supera los 5 MB.');
      return;
    }
    this.quitarArchivo();
    this.archivo.set(archivo);
    this.vistaPrevia.set(URL.createObjectURL(archivo));
  }

  protected quitarArchivo(): void {
    const url = this.vistaPrevia();
    if (url) {
      URL.revokeObjectURL(url);
    }
    this.archivo.set(null);
    this.vistaPrevia.set(null);
  }

  protected agregarAlCarrito(): void {
    const p = this.producto();
    if (!p) {
      return;
    }
    const maximo = this.maximoDisponible();
    if (maximo < 1 || this.cantidad() > maximo) {
      this.toast.info('La cantidad solicitada supera el stock disponible.');
      return;
    }
    const color = this.color();
    const archivo = this.archivo();
    const agregado = this.carrito.agregar(
      {
        idProducto: p.idProducto,
        nombre: p.nombre,
        imagen: this.imagenes()[0]?.urlImagen ?? null,
        precioUnitario: p.precio,
        cantidad: this.cantidad(),
        cantidadMaximaPedido: maximo,
        idColor: color?.idColor ?? null,
        nombreColor: color?.nombre ?? null,
        codigoHexColor: color?.codigoHex ?? null,
        complementos: this.complementosElegidos().map((c) => ({
          idComplemento: c.idComplemento,
          nombre: c.nombre,
          precio: c.precio,
        })),
        especificaciones: this.especificaciones().trim() || null,
        nombreImagenReferencia: archivo?.name ?? null,
      },
      archivo,
    );
    if (!agregado) {
      this.toast.info('La cantidad acumulada de este producto supera el stock disponible.');
      return;
    }
    this.toast.exito(`${p.nombre} se agregó a tu carrito.`);
    void this.router.navigateByUrl('/carrito');
  }

  protected tamanoLegible(bytes: number): string {
    return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;
  }
}
