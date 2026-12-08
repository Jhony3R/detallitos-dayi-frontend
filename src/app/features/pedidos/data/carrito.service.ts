import { computed, Injectable, signal } from '@angular/core';
import { DetallePedidoRequest } from './pedidos.models';

export interface ComplementoCarrito {
  idComplemento: number;
  nombre: string;
  precio: number;
}

/** Un arreglo personalizado dentro del carrito. */
export interface ItemCarrito {
  uid: string;
  idProducto: number;
  nombre: string;
  imagen: string | null;
  precioUnitario: number;
  cantidad: number;
  cantidadMaximaPedido: number;
  numeroRosas?: number | null;
  idColor: number | null;
  nombreColor: string | null;
  codigoHexColor: string | null;
  complementos: ComplementoCarrito[];
  /** Dedicatoria e indicaciones para el taller (tbl_personalizacion_detalle.especificaciones). */
  especificaciones: string | null;
  /** Nombre del archivo de referencia elegido (el archivo en sí no se guarda en el navegador). */
  nombreImagenReferencia: string | null;
}

const CLAVE = 'dd.carrito';

function leer(): ItemCarrito[] {
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (!crudo) {
      return [];
    }
    return (JSON.parse(crudo) as ItemCarrito[]).map((item) => {
      const maximo = Number.isFinite(item.cantidadMaximaPedido)
        ? Math.max(0, Math.floor(item.cantidadMaximaPedido))
        : 1;
      return {
        ...item,
        cantidadMaximaPedido: maximo,
        cantidad: Math.min(Math.max(1, Math.floor(item.cantidad)), Math.max(1, maximo)),
      };
    });
  } catch {
    return [];
  }
}

/** Subtotal igual al de DetallePedido.calcularSubtotal() del backend. */
export function subtotalItem(item: ItemCarrito): number {
  const extras = item.complementos.reduce((s, c) => s + c.precio * item.cantidad, 0);
  return item.precioUnitario * item.cantidad + extras;
}

/**
 * Carrito del cliente. Se guarda en localStorage (el backend no tiene tabla de carrito).
 * Las imágenes de referencia se mantienen solo en memoria hasta confirmar el pedido.
 */
@Injectable({ providedIn: 'root' })
export class CarritoService {
  private readonly lista = signal<ItemCarrito[]>(leer());
  private readonly archivos = new Map<string, File>();

  readonly items = this.lista.asReadonly();
  readonly cantidadTotal = computed(() => this.lista().reduce((s, i) => s + i.cantidad, 0));
  readonly total = computed(() => this.lista().reduce((s, i) => s + (/ramo.*rosa|rosa.*ramo/i.test(i.nombre) ? 5 * (i.numeroRosas ?? 12) * i.cantidad : subtotalItem(i)), 0));
  readonly adelanto = computed(() => Math.round(this.total() * 50) / 100);
  readonly vacio = computed(() => this.lista().length === 0);

  agregar(item: Omit<ItemCarrito, 'uid'>, archivo: File | null): boolean {
    const items = this.lista();
    const existentes = items.filter((actual) => actual.idProducto === item.idProducto);
    const cantidadExistente = existentes.reduce((total, actual) => total + actual.cantidad, 0);
    if (item.cantidadMaximaPedido < 1 || cantidadExistente + item.cantidad > item.cantidadMaximaPedido) {
      return false;
    }
    const uid = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    if (archivo) {
      this.archivos.set(uid, archivo);
    }
    this.guardar([
      ...items.map((actual) =>
        actual.idProducto === item.idProducto
          ? { ...actual, cantidadMaximaPedido: item.cantidadMaximaPedido }
          : actual,
      ),
      { ...item, uid },
    ]);
    return true;
  }

  cambiarCantidad(uid: string, cantidad: number): void {
    const actual = this.lista().find((i) => i.uid === uid);
    if (!actual) {
      return;
    }
    const valor = Math.max(1, Math.min(99, Math.round(cantidad)));
    if (valor > actual.cantidad && valor > this.maximoCantidad(uid)) {
      return;
    }
    this.guardar(this.lista().map((i) => (i.uid === uid ? { ...i, cantidad: valor } : i)));
  }

  puedeAumentarCantidad(uid: string): boolean {
    const item = this.lista().find((i) => i.uid === uid);
    return !!item && item.cantidad < this.maximoCantidad(uid);
  }

  actualizarLimitesStock(limites: Array<{ idProducto: number; cantidadMaximaPedido: number }>): void {
    const porProducto = new Map(limites.map((limite) => [limite.idProducto, limite.cantidadMaximaPedido]));
    this.guardar(
      this.lista().map((item) => {
        const maximo = porProducto.get(item.idProducto);
        return maximo === undefined ? item : { ...item, cantidadMaximaPedido: maximo };
      }),
    );
  }

  productosConExcesoStock(): string[] {
    const productos = new Map<number, { nombre: string; cantidad: number; maximo: number }>();
    for (const item of this.lista()) {
      const producto = productos.get(item.idProducto);
      if (producto) {
        producto.cantidad += item.cantidad;
        producto.maximo = Math.min(producto.maximo, item.cantidadMaximaPedido);
      } else {
        productos.set(item.idProducto, {
          nombre: item.nombre,
          cantidad: item.cantidad,
          maximo: item.cantidadMaximaPedido,
        });
      }
    }
    return [...productos.values()].filter((p) => p.cantidad > p.maximo).map((p) => p.nombre);
  }

  cambiarNumeroRosas(uid: string, numeroRosas: number): void {
    const valor = Math.max(1, Math.min(999, Math.round(numeroRosas)));
    this.guardar(this.lista().map((i) => (i.uid === uid ? { ...i, numeroRosas: valor } : i)));
  }

  quitar(uid: string): void {
    this.archivos.delete(uid);
    this.guardar(this.lista().filter((i) => i.uid !== uid));
  }

  vaciar(): void {
    this.archivos.clear();
    this.guardar([]);
  }

  archivoDe(uid: string): File | null {
    return this.archivos.get(uid) ?? null;
  }

  private maximoCantidad(uid: string): number {
    const item = this.lista().find((i) => i.uid === uid);
    if (!item) {
      return 0;
    }
    const cantidadOtros = this.lista()
      .filter((i) => i.idProducto === item.idProducto && i.uid !== uid)
      .reduce((total, actual) => total + actual.cantidad, 0);
    return Math.max(0, item.cantidadMaximaPedido - cantidadOtros);
  }

  /** Vuelve a adjuntar (o cambia) la imagen de referencia de un item. */
  adjuntar(uid: string, archivo: File | null): void {
    if (archivo) {
      this.archivos.set(uid, archivo);
    } else {
      this.archivos.delete(uid);
    }
    this.guardar(
      this.lista().map((i) => (i.uid === uid ? { ...i, nombreImagenReferencia: archivo?.name ?? null } : i)),
    );
  }

  /** Detalles listos para PedidoRequestDTO, en el mismo orden que los items. */
  detallesParaPedido(): DetallePedidoRequest[] {
    return this.lista().map((i) => ({
      idProducto: i.idProducto,
      cantidad: i.cantidad,
      ...(/ramo.*rosa|rosa.*ramo/i.test(i.nombre) ? { numeroRosas: i.numeroRosas ?? 12 } : i.numeroRosas ? { numeroRosas: i.numeroRosas } : {}),
      caracteristicas: null,
      // un complemento por cada arreglo pedido
      complementos: i.complementos.map((c) => ({ idComplemento: c.idComplemento, cantidad: i.cantidad })),
      personalizacion:
        i.idColor || i.especificaciones ? { idColor: i.idColor, especificaciones: i.especificaciones } : null,
    }));
  }

  private guardar(items: ItemCarrito[]): void {
    this.lista.set(items);
    try {
      localStorage.setItem(CLAVE, JSON.stringify(items));
    } catch {
      /* sin almacenamiento: el carrito dura lo que la pestaña */
    }
  }
}
