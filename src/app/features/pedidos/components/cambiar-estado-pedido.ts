import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../../core/ui/toast.service';
import { SolesPipe } from '../../../shared/pipes/soles.pipe';
import { InsigniaEstado } from '../../../shared/ui/insignia-estado';
import { Modal } from '../../../shared/ui/modal';
import { EstadoPedido, Pedido } from '../data/pedidos.models';
import { PedidosService } from '../data/pedidos.service';

/**
 * Transiciones que ofrece la interfaz. El backend hoy acepta cualquier cambio salvo desde
 * ENTREGADO/CANCELADO (punto 7 de la revisión); aquí se guía el flujo normal.
 */
export const SIGUIENTES_ESTADOS: Record<string, string[]> = {
  PENDIENTE: ['EN_PREPARACION', 'CANCELADO'],
  EN_PREPARACION: ['LISTO', 'CANCELADO'],
  LISTO: ['ENTREGADO', 'CANCELADO'],
};

@Component({
  selector: 'app-cambiar-estado-pedido',
  imports: [FormsModule, Modal, InsigniaEstado],
  template: `
    <app-modal titulo="Cambiar estado" [sobretitulo]="'Pedido ' + pedido().codigoPedido" (cerrar)="cerrar.emit()">
      <p class="flex items-center gap-2 text-sm text-tenue">
        Estado actual: <app-insignia-estado [estado]="pedido().estado.nombre" />
      </p>

      @if (opciones().length === 0) {
        <p class="mt-4 rounded-lg bg-superficie-baja p-4 text-sm">Un pedido {{ pedido().estado.nombre }} ya no puede cambiar de estado.</p>
      } @else {
        <div class="mt-4 grid gap-2">
          @for (e of opciones(); track e.idEstadoPedido) {
            <label class="flex cursor-pointer items-center gap-3 rounded-xl border p-3"
              [class.border-primario]="elegido()?.idEstadoPedido === e.idEstadoPedido"
              [class.bg-crema-suave]="elegido()?.idEstadoPedido === e.idEstadoPedido"
              [class.border-borde-suave]="elegido()?.idEstadoPedido !== e.idEstadoPedido">
              <input type="radio" name="estado" class="accent-primario" [checked]="elegido()?.idEstadoPedido === e.idEstadoPedido" (change)="elegido.set(e)" />
              <app-insignia-estado [estado]="e.nombre" />
              <span class="text-sm text-tenue">{{ e.descripcion }}</span>
            </label>
          }
        </div>

        @if (advertencia()) {
          <p class="mt-4 flex gap-2 rounded-lg bg-aviso-suave p-3 text-sm text-aviso">
            <span class="material-symbols-outlined">warning</span> {{ advertencia() }}
          </p>
        }

        <label class="etiqueta mt-4" for="obs">Observación</label>
        <input id="obs" class="campo" [(ngModel)]="observacion" maxlength="255" placeholder="Opcional" />

        <div class="mt-6 flex justify-end gap-2">
          <button type="button" class="btn-secundario" (click)="cerrar.emit()">Cancelar</button>
          <button type="button" class="btn-primario" [disabled]="!elegido() || guardando()" (click)="guardar()">Guardar cambio</button>
        </div>
      }
    </app-modal>
  `,
})
export class CambiarEstadoPedido {
  readonly pedido = input.required<Pedido>();
  readonly estados = input.required<EstadoPedido[]>();
  readonly cambiado = output<Pedido>();
  readonly cerrar = output<void>();

  private readonly pedidos = inject(PedidosService);
  private readonly toast = inject(ToastService);
  private readonly soles = new SolesPipe();

  protected readonly elegido = signal<EstadoPedido | null>(null);
  protected readonly guardando = signal(false);
  protected observacion = '';

  protected readonly opciones = computed(() => {
    const permitidos = SIGUIENTES_ESTADOS[this.pedido().estado.nombre] ?? [];
    return this.estados().filter((e) => e.activo !== false && permitidos.includes(e.nombre));
  });

  protected readonly advertencia = computed(() => {
    const e = this.elegido()?.nombre;
    const p = this.pedido();
    const pagado = p.total - p.saldoPendiente;
    if (e === 'EN_PREPARACION' && pagado < p.montoAdelanto) {
      return `Aún no se registra el adelanto completo (${this.soles.transform(p.montoAdelanto)}).`;
    }
    if (e === 'ENTREGADO' && p.saldoPendiente > 0) {
      return `Queda un saldo pendiente de ${this.soles.transform(p.saldoPendiente)}. Registra el pago antes de cerrar el pedido.`;
    }
    if (e === 'CANCELADO' && pagado > 0) {
      return `El pedido tiene ${this.soles.transform(pagado)} pagados. Coordina la devolución con el cliente.`;
    }
    return null;
  });

  protected guardar(): void {
    const e = this.elegido();
    if (!e) {
      return;
    }
    this.guardando.set(true);
    this.pedidos.cambiarEstado(this.pedido().idPedido, e.idEstadoPedido, this.observacion.trim() || null).subscribe({
      next: (p) => {
        this.toast.exito(`Pedido ${p.codigoPedido}: ${e.nombre.replace('_', ' ').toLowerCase()}.`);
        this.cambiado.emit(p);
      },
      error: (err) => {
        this.guardando.set(false);
        this.toast.error(err, 'No se pudo cambiar el estado');
      },
    });
  }
}
