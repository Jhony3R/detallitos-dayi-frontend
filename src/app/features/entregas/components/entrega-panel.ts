import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, OnInit, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../../core/ui/toast.service';
import { SolesPipe } from '../../../shared/pipes/soles.pipe';
import { HORAS_ENTREGA, horaCorta, horaParaApi, hoyIso } from '../../../core/util/fechas';
import { InsigniaEstado } from '../../../shared/ui/insignia-estado';
import { ApiAssetDirective } from '../../../shared/ui/api-asset.directive';
import { Entrega, EstadoEntrega, Notificacion, Repartidor, TRANSICIONES_ENTREGA } from '../data/entregas.models';
import { EntregasService } from '../data/entregas.service';

/**
 * Ficha de una entrega con sus acciones: asignar repartidor, cambiar estado,
 * reprogramar y ver las notificaciones enviadas al repartidor (R6.1–R6.3).
 */
@Component({
  selector: 'app-entrega-panel',
  imports: [FormsModule, DatePipe, RouterLink, InsigniaEstado, SolesPipe, ApiAssetDirective],
  templateUrl: './entrega-panel.html',
})
export class EntregaPanel implements OnInit {
  readonly entrega = input.required<Entrega>();
  /** Estado del pedido: EN_RUTA exige que esté LISTO. */
  readonly estadoPedido = input<string | null>(null);
  readonly mostrarEnlacePedido = input(false);
  readonly actualizada = output<Entrega>();

  private readonly api = inject(EntregasService);
  private readonly toast = inject(ToastService);

  protected readonly horas = HORAS_ENTREGA;
  protected readonly hoy = hoyIso();
  protected readonly horaCorta = horaCorta;

  protected readonly repartidores = signal<Repartidor[]>([]);
  protected readonly estados = signal<EstadoEntrega[]>([]);
  protected readonly notificaciones = signal<Notificacion[]>([]);
  protected readonly ocupado = signal(false);
  protected readonly reprogramando = signal(false);
  protected readonly subiendoFoto = signal(false);

  protected idRepartidor: number | null = null;
  protected puntoConfirmado = '';
  protected costoCotizacion: number | null = null;
  protected detalleCotizacion = '';
  protected nuevaFecha = hoyIso();
  protected nuevaHora = '13:00';
  protected motivo = '';

  protected readonly modificable = computed(() =>
    ['PROGRAMADA', 'REPROGRAMADA'].includes(this.entrega().estado.nombre),
  );
  protected readonly cerrada = computed(() => ['ENTREGADA', 'CANCELADA'].includes(this.entrega().estado.nombre));
  protected readonly siguientes = computed(() => {
    const permitidos: string[] = TRANSICIONES_ENTREGA[this.entrega().estado.nombre] ?? [];
    return this.estados().filter((e) => permitidos.includes(e.nombre));
  });

  constructor() {
    // Al cambiar la entrega mostrada se recargan sus notificaciones
    effect(() => {
      const e = this.entrega();
      untracked(() => {
        this.idRepartidor = e.repartidor?.idRepartidor ?? null;
        this.puntoConfirmado = e.puntoEntrega ?? '';
        this.costoCotizacion = e.costoEnvio;
        this.detalleCotizacion = e.detalleCotizacion ?? '';
        this.nuevaFecha = e.fechaEntrega < this.hoy ? this.hoy : e.fechaEntrega;
        this.nuevaHora = horaCorta(e.horaAproximada) || '13:00';
        this.cargarNotificaciones(e.idEntrega);
      });
    });
  }

  ngOnInit(): void {
    this.api.repartidores(true).subscribe({ next: (r) => this.repartidores.set(r) });
    this.api.estados(true).subscribe({ next: (e) => this.estados.set(e) });
  }

  private cargarNotificaciones(idEntrega: number): void {
    this.api.notificaciones(idEntrega).subscribe({
      next: (n) => this.notificaciones.set([...n].sort((a, b) => (b.fechaCreacion ?? '').localeCompare(a.fechaCreacion ?? ''))),
      error: () => this.notificaciones.set([]),
    });
  }

  protected asignar(): void {
    if (!this.idRepartidor) {
      return;
    }
    this.ejecutar(this.api.asignarRepartidor(this.entrega().idEntrega, this.idRepartidor), 'Repartidor asignado.');
  }

  protected cambiarEstado(estado: EstadoEntrega): void {
    if (estado.nombre === 'EN_RUTA' && this.estadoPedido() && this.estadoPedido() !== 'LISTO') {
      this.toast.info('El pedido debe estar LISTO antes de salir en ruta.');
      return;
    }
    if (estado.nombre === 'CANCELADA' && !confirm('¿Cancelar esta entrega? No se podrá reabrir.')) {
      return;
    }
    this.ejecutar(
      this.api.cambiarEstado(this.entrega().idEntrega, estado.idEstadoEntrega, this.motivo.trim() || null),
      `Entrega: ${estado.nombre.replace('_', ' ').toLowerCase()}.`,
    );
  }

  protected reprogramar(): void {
    if (!this.nuevaFecha || this.nuevaFecha < this.hoy) {
      this.toast.info('La nueva fecha no puede ser anterior a hoy.');
      return;
    }
    this.ejecutar(
      this.api.reprogramar(this.entrega().idEntrega, this.nuevaFecha, horaParaApi(this.nuevaHora), this.motivo.trim() || null),
      'Entrega reprogramada.',
      () => this.reprogramando.set(false),
    );
  }

  protected confirmarPunto(): void {
    const punto = this.puntoConfirmado.trim();
    if (!punto) {
      this.toast.info('Indica el punto de entrega confirmado.');
      return;
    }
    this.ejecutar(
      this.api.confirmarPunto(this.entrega().idEntrega, punto),
      'Punto de entrega confirmado.',
    );
  }

  protected enviarCotizacion(): void {
    const costo = this.costoCotizacion;
    const detalle = this.detalleCotizacion.trim();
    if (costo === null || !Number.isFinite(costo) || costo < 0 || !detalle) {
      this.toast.info('Ingresa un costo válido y el detalle de la cotización.');
      return;
    }
    this.ejecutar(
      this.api.cotizar(this.entrega().idEntrega, { costoEnvio: costo, detalleCotizacion: detalle }),
      'Cotización de envío enviada.',
    );
  }

  protected cargarFoto(evento: Event): void {
    const input = evento.target as HTMLInputElement; const file = input.files?.[0] ?? null; input.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 5 * 1024 * 1024) { this.toast.error('La imagen debe ser JPG o PNG y pesar como máximo 5 MB.'); return; }
    this.subiendoFoto.set(true);
    this.api.subirFotoArmado(this.entrega().idEntrega, file).subscribe({
      next: (e) => { this.subiendoFoto.set(false); this.toast.exito('Foto del pedido armado cargada.'); this.actualizada.emit(e); },
      error: (err) => { this.subiendoFoto.set(false); this.toast.error(err, 'No se pudo cargar la foto'); },
    });
  }

  private ejecutar(
    peticion: Observable<Entrega>,
    mensaje: string,
    alTerminar?: () => void,
  ): void {
    this.ocupado.set(true);
    peticion.subscribe({
      next: (e) => {
        this.ocupado.set(false);
        this.motivo = '';
        this.toast.exito(mensaje);
        alTerminar?.();
        this.actualizada.emit(e);
      },
      error: (err) => {
        this.ocupado.set(false);
        this.toast.error(err, 'No se pudo actualizar la entrega');
      },
    });
  }
}
