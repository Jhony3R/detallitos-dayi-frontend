import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { mensajeError } from '../../../../core/api/api-error';
import { hoyIso } from '../../../../core/util/fechas';
import { SolesPipe } from '../../../../shared/pipes/soles.pipe';
import { EstadoVacio } from '../../../../shared/ui/estado-vacio';
import { InsigniaEstado } from '../../../../shared/ui/insignia-estado';
import { elementosPagina, Paginacion } from '../../../../shared/ui/paginacion';
import { descargarCsv } from '../../../../shared/util/csv';
import { ResumenInventario } from '../../../inventario/data/inventario.models';
import { InventarioService } from '../../../inventario/data/inventario.service';
import { CambiarEstadoPedido } from '../../components/cambiar-estado-pedido';
import { EstadoPedido, Pedido } from '../../data/pedidos.models';
import { PedidosService } from '../../data/pedidos.service';

/** Dashboard y gestión de pedidos (consola de la administradora). */
@Component({
  selector: 'app-admin-pedidos',
  imports: [FormsModule, RouterLink, DatePipe, SolesPipe, EstadoVacio, InsigniaEstado, CambiarEstadoPedido, Paginacion],
  templateUrl: './admin-pedidos.html',
})
export class AdminPedidos implements OnInit {
  private readonly pedidosApi = inject(PedidosService);
  private readonly inventario = inject(InventarioService);

  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly estados = signal<EstadoPedido[]>([]);
  protected readonly resumenInv = signal<ResumenInventario | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly cambiando = signal<Pedido | null>(null);
  protected readonly pagina = signal(0);

  // Filtros del servidor
  protected idEstado: number | null = null;
  protected desde: string | null = null;
  protected hasta: string | null = null;
  // Filtro local
  protected readonly texto = signal('');

  protected readonly visibles = computed(() => {
    const t = this.texto().trim().toLowerCase();
    if (!t) {
      return this.pedidos();
    }
    return this.pedidos().filter(
      (p) =>
        p.codigoPedido.toLowerCase().includes(t) ||
        p.nombreCliente.toLowerCase().includes(t) ||
        p.detalles.some((d) => d.nombreProducto.toLowerCase().includes(t)),
    );
  });
  protected readonly pedidosPaginados = computed(() => elementosPagina(this.visibles(), this.pagina()));

  protected readonly conteo = computed(() => {
    const c: Record<string, number> = {};
    for (const p of this.pedidos()) {
      c[p.estado.nombre] = (c[p.estado.nombre] ?? 0) + 1;
    }
    return c;
  });

  /** Pedidos pendientes que aún no completan el adelanto. */
  protected readonly sinAdelanto = computed(
    () =>
      this.pedidos().filter((p) => p.estado.nombre === 'PENDIENTE' && p.total - p.saldoPendiente < p.montoAdelanto)
        .length,
  );

  ngOnInit(): void {
    this.pedidosApi.estados().subscribe({ next: (e) => this.estados.set(e) });
    this.inventario
      .resumen()
      .pipe(catchError(() => of(null)))
      .subscribe((r) => this.resumenInv.set(r));
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.pagina.set(0);
    this.pedidosApi.listar({ idEstado: this.idEstado, desde: this.desde, hasta: this.hasta }).subscribe({
      next: (lista) => {
        // Más recientes primero
        this.pedidos.set([...lista].sort((a, b) => b.fechaPedido.localeCompare(a.fechaPedido)));
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(mensajeError(e, 'No se pudieron cargar los pedidos'));
        this.cargando.set(false);
      },
    });
  }

  protected buscarTexto(texto: string): void {
    this.texto.set(texto);
    this.pagina.set(0);
  }

  protected soloHoy(): void {
    this.desde = hoyIso();
    this.hasta = hoyIso();
    this.cargar();
  }

  protected limpiar(): void {
    this.idEstado = null;
    this.desde = null;
    this.hasta = null;
    this.texto.set('');
    this.cargar();
  }

  protected filtrarEstado(nombre: string): void {
    this.idEstado = this.estados().find((e) => e.nombre === nombre)?.idEstadoPedido ?? null;
    this.cargar();
  }

  protected pagado(p: Pedido): number {
    return p.total - p.saldoPendiente;
  }

  protected actualizado(p: Pedido): void {
    this.pedidos.update((lista) => lista.map((x) => (x.idPedido === p.idPedido ? p : x)));
    this.cambiando.set(null);
  }

  protected exportar(): void {
    descargarCsv(
      `pedidos-${hoyIso()}.csv`,
      ['Código', 'Fecha', 'Cliente', 'Productos', 'Estado', 'Total', 'Pagado', 'Saldo'],
      this.visibles().map((p) => [
        p.codigoPedido,
        p.fechaPedido.replace('T', ' '),
        p.nombreCliente,
        p.detalles.map((d) => `${d.nombreProducto} x${d.cantidad}`).join(', '),
        p.estado.nombre,
        p.total,
        this.pagado(p),
        p.saldoPendiente,
      ]),
    );
  }
}
