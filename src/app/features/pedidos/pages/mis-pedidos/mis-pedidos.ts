import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { mensajeError } from '../../../../core/api/api-error';
import { ToastService } from '../../../../core/ui/toast.service';
import { HORAS_ENTREGA, horaCorta, horaParaApi, hoyIso, sumarDias } from '../../../../core/util/fechas';
import { SolesPipe } from '../../../../shared/pipes/soles.pipe';
import { EstadoVacio } from '../../../../shared/ui/estado-vacio';
import { InsigniaEstado } from '../../../../shared/ui/insignia-estado';
import { Cliente } from '../../../clientes/data/clientes.models';
import { Entrega } from '../../../entregas/data/entregas.models';
import { MedioPago, Pago } from '../../../pagos/data/pagos.models';
import { CuentaClienteService } from '../../data/cuenta-cliente.service';
import { FLUJO_PEDIDO, HistorialEstado, Pedido } from '../../data/pedidos.models';

type Filtro = 'todos' | 'proceso' | 'entregados';

interface PasoLinea {
  estado: string;
  titulo: string;
  icono: string;
  fecha: string | null;
  hecho: boolean;
  actual: boolean;
}

const TITULOS: Record<string, { titulo: string; icono: string }> = {
  PENDIENTE: { titulo: 'Pedido recibido', icono: 'receipt_long' },
  EN_PREPARACION: { titulo: 'En preparación', icono: 'local_florist' },
  LISTO: { titulo: 'Listo para entrega', icono: 'inventory_2' },
  ENTREGADO: { titulo: 'Entregado', icono: 'home_pin' },
};

/** "Mis pedidos": historial y seguimiento del cliente (R3.5, R3.6). */
@Component({
  selector: 'app-mis-pedidos',
  imports: [FormsModule, RouterLink, DatePipe, SolesPipe, EstadoVacio, InsigniaEstado],
  templateUrl: './mis-pedidos.html',
})
export class MisPedidos {
  /** :id opcional de la ruta. */
  readonly id = input<string | undefined>(undefined);

  private readonly cuenta = inject(CuentaClienteService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly horas = HORAS_ENTREGA;
  protected readonly hoy = hoyIso();
  protected readonly horaCorta = horaCorta;

  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly filtro = signal<Filtro>('todos');

  protected readonly detalle = signal<Pedido | null>(null);
  protected readonly historial = signal<HistorialEstado[]>([]);
  protected readonly pagos = signal<Pago[]>([]);
  protected readonly entrega = signal<Entrega | null>(null);
  protected readonly cargandoDetalle = signal(false);

  // Completar pasos pendientes
  protected readonly perfil = signal<Cliente | null>(null);
  protected readonly medios = signal<MedioPago[]>([]);
  protected readonly enviando = signal(false);
  protected idMedio: number | null = null;
  protected numeroOperacion = '';
  protected idDireccion: number | null = null;
  protected fechaEntrega = sumarDias(hoyIso(), 1);
  protected horaEntrega = '10:00';

  protected readonly filtrados = computed(() => {
    const f = this.filtro();
    return this.pedidos().filter((p) => {
      const n = p.estado.nombre;
      if (f === 'entregados') {
        return n === 'ENTREGADO';
      }
      if (f === 'proceso') {
        return n !== 'ENTREGADO' && n !== 'CANCELADO';
      }
      return true;
    });
  });

  protected readonly enProceso = computed(
    () => this.pedidos().filter((p) => p.estado.nombre !== 'ENTREGADO' && p.estado.nombre !== 'CANCELADO').length,
  );

  protected readonly tieneAdelanto = computed(() => this.pagos().some((p) => p.tipoPago === 'ADELANTO'));
  protected readonly totalPagado = computed(() => this.pagos().reduce((s, p) => s + p.monto, 0));

  protected medioElegido(): MedioPago | undefined {
    return this.medios().find((m) => m.idMedioPago === this.idMedio);
  }
  protected esMedioQr(nombre: string): boolean {
    const n = nombre.toUpperCase();
    return n.includes('YAPE') || n.includes('PLIN');
  }
  protected esCuentaBcp(nombre: string): boolean {
    return nombre.toUpperCase().includes('CUENTA BCP');
  }

  protected readonly linea = computed<PasoLinea[]>(() => {
    const p = this.detalle();
    if (!p) {
      return [];
    }
    const actual = p.estado.nombre;
    const indiceActual = FLUJO_PEDIDO.indexOf(actual as (typeof FLUJO_PEDIDO)[number]);
    return FLUJO_PEDIDO.map((estado, i) => {
      const cambio = [...this.historial()].reverse().find((h) => h.estado.nombre === estado);
      return {
        estado,
        titulo: TITULOS[estado].titulo,
        icono: TITULOS[estado].icono,
        fecha: cambio?.fechaCambio ?? null,
        hecho: indiceActual >= i,
        actual: indiceActual === i,
      };
    });
  });

  constructor() {
    this.cuenta.pedidos().subscribe({
      next: (lista) => {
        this.pedidos.set(lista);
        this.cargando.set(false);
        if (!this.id() && lista.length > 0) {
          void this.router.navigate(['/mis-pedidos', lista[0].idPedido], { replaceUrl: true });
        }
      },
      error: (e) => {
        this.error.set(mensajeError(e, 'No se pudieron cargar tus pedidos'));
        this.cargando.set(false);
      },
    });

    // Carga el detalle cada vez que cambia el :id de la ruta
    effect(() => {
      const id = Number(this.id());
      if (id) {
        untracked(() => this.cargarDetalle(id));
      }
    });
  }

  private cargarDetalle(id: number): void {
    this.cargandoDetalle.set(true);
    forkJoin({
      pedido: this.cuenta.pedido(id),
      historial: this.cuenta.historial(id).pipe(catchError(() => of([] as HistorialEstado[]))),
      pagos: this.cuenta.pagos(id).pipe(catchError(() => of([] as Pago[]))),
      // 404 si aún no se programó la entrega
      entrega: this.cuenta.entrega(id).pipe(catchError(() => of(null))),
    }).subscribe({
      next: (r) => {
        this.detalle.set(r.pedido);
        this.historial.set(r.historial);
        this.pagos.set(r.pagos);
        this.entrega.set(r.entrega);
        this.cargandoDetalle.set(false);
        this.prepararPendientes(r.pedido, r.pagos, r.entrega);
      },
      error: (e) => {
        this.detalle.set(null);
        this.cargandoDetalle.set(false);
        this.toast.error(e, 'No se pudo cargar el pedido');
      },
    });
  }

  /** Si falta el adelanto o la entrega, se cargan los datos para completarlos. */
  private prepararPendientes(pedido: Pedido, pagos: Pago[], entrega: Entrega | null): void {
    const activo = pedido.estado.nombre !== 'CANCELADO' && pedido.estado.nombre !== 'ENTREGADO';
    const faltaAdelanto = !pagos.some((p) => p.tipoPago === 'ADELANTO');
    if (!activo || (!faltaAdelanto && entrega)) {
      return;
    }
    if (!this.perfil() || this.medios().length === 0) {
      forkJoin({
        perfil: this.cuenta.perfil(),
        medios: this.cuenta.mediosPago(),
      }).subscribe({
        next: ({ perfil, medios }) => {
          this.perfil.set(perfil);
          this.medios.set(medios.filter((m) => m.activo));
          const principal = perfil.direcciones.find((d) => d.activo && d.esPrincipal) ?? perfil.direcciones.find((d) => d.activo);
          this.idDireccion = principal?.idDireccionCliente ?? null;
        },
        error: () => undefined,
      });
    }
  }

  protected direccionesActivas() {
    return (this.perfil()?.direcciones ?? []).filter((d) => d.activo);
  }

  protected pagarAdelanto(): void {
    const p = this.detalle();
    if (!p || !this.idMedio) {
      this.toast.info('Elige el medio de pago.');
      return;
    }
    this.enviando.set(true);
    this.cuenta
      .registrarPago(p.idPedido, {
        idMedioPago: this.idMedio,
        tipoPago: 'ADELANTO',
        monto: p.montoAdelanto,
        numeroOperacion: this.numeroOperacion.trim() || null,
        comprobanteRuta: null,
        observaciones: null,
      })
      .subscribe({
        next: () => {
          this.enviando.set(false);
          this.toast.exito('Adelanto registrado.');
          this.cargarDetalle(p.idPedido);
        },
        error: (e) => {
          this.enviando.set(false);
          this.toast.error(e, 'No se pudo registrar el adelanto');
        },
      });
  }

  protected programarEntrega(): void {
    const p = this.detalle();
    if (!p || !this.idDireccion || !this.fechaEntrega || this.fechaEntrega < this.hoy) {
      this.toast.info('Elige la dirección y una fecha válida.');
      return;
    }
    this.enviando.set(true);
    this.cuenta
      .programarEntrega(p.idPedido, {
        idDireccionCliente: this.idDireccion,
        fechaEntrega: this.fechaEntrega,
        horaAproximada: horaParaApi(this.horaEntrega),
        observaciones: null,
      })
      .subscribe({
        next: () => {
          this.enviando.set(false);
          this.toast.exito('Entrega programada.');
          this.cargarDetalle(p.idPedido);
        },
        error: (e) => {
          this.enviando.set(false);
          this.toast.error(e, 'No se pudo programar la entrega');
        },
      });
  }
}
