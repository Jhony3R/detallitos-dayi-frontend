import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { mensajeError } from '../../../../core/api/api-error';
import { ToastService } from '../../../../core/ui/toast.service';
import { SolesPipe } from '../../../../shared/pipes/soles.pipe';
import { EstadoVacio } from '../../../../shared/ui/estado-vacio';
import { Complemento, ProductoAdmin } from '../../../catalogo-productos/data/catalogo.models';
import { ProductosAdminService } from '../../../catalogo-productos/data/productos-admin.service';
import { Cliente } from '../../../clientes/data/clientes.models';
import { ClientesService } from '../../../clientes/data/clientes.service';
import { DetallePedidoRequest } from '../../data/pedidos.models';
import { PedidosService } from '../../data/pedidos.service';
import { LegalService, Terminos } from '../../../legal/data/legal.service';

interface Linea {
  producto: ProductoAdmin;
  cantidad: number;
  numeroRosas: number | null;
  idColor: number | null;
  complementos: Complemento[];
  especificaciones: string;
}

/** Registro manual de un pedido (por ejemplo, los que llegan por WhatsApp). */
@Component({
  selector: 'app-admin-pedido-nuevo',
  imports: [FormsModule, RouterLink, SolesPipe, EstadoVacio],
  templateUrl: './admin-pedido-nuevo.html',
})
export class AdminPedidoNuevo implements OnInit {
  private readonly clientesApi = inject(ClientesService);
  private readonly productosApi = inject(ProductosAdminService);
  private readonly pedidosApi = inject(PedidosService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly legal = inject(LegalService);

  protected readonly clientes = signal<Cliente[]>([]);
  protected readonly productos = signal<ProductoAdmin[]>([]);
  protected readonly complementos = signal<Complemento[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly guardando = signal(false);
  protected readonly terminos = signal<Terminos | null>(null);

  protected readonly busquedaCliente = signal('');
  protected readonly idCliente = signal<number | null>(null);
  protected readonly lineas = signal<Linea[]>([]);
  protected observaciones = '';

  // Formulario de la línea en edición
  protected idProducto: number | null = null;
  protected cantidad = 1;
  protected idColor: number | null = null;
  protected readonly elegidos = signal<Set<number>>(new Set());
  protected especificaciones = '';
  protected numeroRosas: number | null = null;

  protected readonly clientesFiltrados = computed(() => {
    const t = this.busquedaCliente().trim().toLowerCase();
    const activos = this.clientes().filter((c) => c.activo);
    if (!t) {
      return activos.slice(0, 8);
    }
    return activos
      .filter((c) => c.persona.nombreCompleto.toLowerCase().includes(t) || (c.persona.telefono ?? '').includes(t))
      .slice(0, 8);
  });

  protected readonly clienteElegido = computed(
    () => this.clientes().find((c) => c.idCliente === this.idCliente()) ?? null,
  );

  protected readonly total = computed(() => this.lineas().reduce((s, l) => s + this.subtotal(l), 0));

  ngOnInit(): void {
    forkJoin({
      clientes: this.clientesApi.listar(),
      productos: this.productosApi.buscar({ activo: true, size: 50 }),
      complementos: this.productosApi.complementos(),
      terminos: this.legal.terminosVigentes(),
    }).subscribe({
      next: (r) => {
        this.clientes.set(r.clientes);
        this.productos.set(r.productos.contenido);
        this.complementos.set(r.complementos.filter((c) => c.activo));
        this.terminos.set(r.terminos);
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(mensajeError(e, 'No se pudieron cargar los datos'));
        this.cargando.set(false);
      },
    });
  }

  protected productoSeleccionado(): ProductoAdmin | null {
    return this.productos().find((p) => p.idProducto === this.idProducto) ?? null;
  }

  protected maximoCantidad(producto: ProductoAdmin): number {
    return producto.stockDisponible ?? (producto.disponible ? 99 : 0);
  }

  protected esRamoRosas(nombre: string): boolean { return /ramo.*rosa|rosa.*ramo/i.test(nombre); }

  protected alternar(id: number): void {
    this.elegidos.update((s) => {
      const n = new Set(s);
      if (n.has(id)) {
        n.delete(id);
      } else {
        n.add(id);
      }
      return n;
    });
  }

  protected agregarLinea(): void {
    const producto = this.productoSeleccionado();
    if (!producto || !producto.disponible || !Number.isInteger(this.cantidad) || this.cantidad < 1) {
      this.toast.info('Elige un producto y una cantidad válida.');
      return;
    }
    const cantidadExistente = this.lineas()
      .filter((linea) => linea.producto.idProducto === producto.idProducto)
      .reduce((total, linea) => total + linea.cantidad, 0);
    if (cantidadExistente + this.cantidad > this.maximoCantidad(producto)) {
      this.toast.info(`La cantidad total supera el stock disponible de ${producto.nombre}.`);
      return;
    }
    if (producto.productoColor.length > 0 && !this.idColor) {
      this.toast.info('Elige el color del producto.');
      return;
    }
    if (this.esRamoRosas(producto.nombre) && (!this.numeroRosas || !Number.isInteger(this.numeroRosas) || this.numeroRosas < 1 || this.numeroRosas > 999)) { this.toast.info('Indica entre 1 y 999 rosas para el ramo.'); return; }
    this.lineas.update((l) => [
      ...l,
      {
        producto,
        cantidad: Math.floor(this.cantidad),
        numeroRosas: this.esRamoRosas(producto.nombre) ? this.numeroRosas : null,
        idColor: this.idColor,
        complementos: this.complementos().filter((c) => this.elegidos().has(c.idComplemento)),
        especificaciones: this.especificaciones.trim(),
      },
    ]);
    this.idProducto = null;
    this.cantidad = 1;
    this.idColor = null;
    this.elegidos.set(new Set());
    this.especificaciones = '';
    this.numeroRosas = null;
  }

  protected quitarLinea(i: number): void {
    this.lineas.update((l) => l.filter((_, j) => j !== i));
  }

  protected subtotal(l: Linea): number {
    return (l.numeroRosas ? 5 * l.numeroRosas : l.producto.precio) * l.cantidad + l.complementos.reduce((s, c) => s + c.precio * l.cantidad, 0);
  }

  protected nombreColor(l: Linea): string | null {
    return l.producto.productoColor.find((c) => c.idColor === l.idColor)?.nombre ?? null;
  }

  protected registrar(): void {
    const idCliente = this.idCliente();
    if (!idCliente || this.lineas().length === 0) {
      this.toast.info('Elige un cliente y agrega al menos un producto.');
      return;
    }
    const detalles: DetallePedidoRequest[] = this.lineas().map((l) => ({
      idProducto: l.producto.idProducto,
      cantidad: l.cantidad,
      ...(l.numeroRosas ? { numeroRosas: l.numeroRosas } : {}),
      caracteristicas: null,
      complementos: l.complementos.map((c) => ({ idComplemento: c.idComplemento, cantidad: l.cantidad })),
      personalizacion:
        l.idColor || l.especificaciones ? { idColor: l.idColor, especificaciones: l.especificaciones || null } : null,
    }));
    this.guardando.set(true);
    this.pedidosApi.crear({ idCliente, observaciones: this.observaciones.trim() || null, detalles, versionTerminosAceptada: this.terminos()?.version ?? '' }).subscribe({
      next: (p) => {
        this.toast.exito(`Pedido ${p.codigoPedido} registrado. Ahora registra el adelanto y programa la entrega.`);
        void this.router.navigate(['/admin/pedidos', p.idPedido]);
      },
      error: (e) => {
        this.guardando.set(false);
        this.toast.error(e, 'No se pudo registrar el pedido');
      },
    });
  }
}
