import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ToastService } from '../../../core/ui/toast.service';
import { SolesPipe } from '../../../shared/pipes/soles.pipe';
import { estadoRevisionPago, Pago } from '../../pagos/data/pagos.models';
import { PagosService } from '../../pagos/data/pagos.service';
import { CancelacionPedido, Pedido } from '../data/pedidos.models';
import { PedidosService } from '../data/pedidos.service';

interface CancelacionAdmin extends CancelacionPedido {
  nombreCliente: string;
}

@Component({
  selector: 'app-admin-cancelaciones',
  imports: [FormsModule, RouterLink, DatePipe, SolesPipe],
  template: `
    <a routerLink="/admin/pedidos" class="btn-texto">← Volver a pedidos</a>
    <h1 class="mt-2 text-3xl font-semibold">Solicitudes de cancelación</h1>

    <div class="mt-6 space-y-4">
      @for (c of cancelaciones(); track c.idCancelacion) {
        <article class="tarjeta p-5">
          <div class="flex flex-wrap justify-between gap-2">
            <a [routerLink]="['/admin/pedidos', c.idPedido]" class="font-semibold text-primario">
              Pedido {{ c.codigoPedido }}
            </a>
            <span class="insignia bg-crema">{{ c.estado }}</span>
          </div>
          <p class="mt-2 text-sm"><strong>Cliente:</strong> {{ c.nombreCliente }}</p>
          <p class="mt-1 text-sm">{{ c.motivoSolicitud }}</p>
          <p class="text-xs text-tenue">
            Solicitado por {{ c.solicitadoPor }} · {{ c.fechaSolicitud | date: 'dd/MM/yyyy HH:mm' }}
          </p>

          @if (c.estado === 'PENDIENTE') {
            <div class="mt-4 grid gap-2 md:grid-cols-[1fr_10rem_auto_auto]">
              <input
                class="campo"
                [(ngModel)]="motivos[c.idCancelacion]"
                placeholder="Motivo de decisión"
                [attr.aria-label]="'Motivo de decisión para el pedido ' + c.codigoPedido"
              />
              <label>
                <span class="etiqueta">Monto a reembolsar</span>
                <input
                  class="campo"
                  type="number"
                  min="0"
                  step="0.01"
                  [(ngModel)]="montos[c.idCancelacion]"
                  [attr.aria-label]="'Monto de reembolso para el pedido ' + c.codigoPedido"
                />
              </label>
              <button class="btn-primario" (click)="resolver(c)">Aprobar</button>
              <button class="btn-secundario" (click)="rechazar(c)">Rechazar</button>
            </div>
          }

          @if (c.estado === 'REEMBOLSO_PENDIENTE') {
            <p class="mt-3 text-sm">Reembolso aprobado: {{ c.montoReembolso ?? 0 | soles }}</p>
            <div class="mt-3 grid gap-2 md:grid-cols-[1fr_1fr_auto]">
              <input
                class="campo"
                [(ngModel)]="referencias[c.idCancelacion]"
                placeholder="Referencia de transferencia"
              />
              <input
                class="campo"
                [(ngModel)]="observaciones[c.idCancelacion]"
                placeholder="Observación"
              />
              <button class="btn-primario" (click)="reembolsar(c)">Registrar transferencia</button>
            </div>
          }
        </article>
      } @empty {
        <div class="tarjeta p-6 text-sm text-tenue">No hay solicitudes de cancelación registradas.</div>
      }
    </div>
  `,
})
export class AdminCancelaciones implements OnInit {
  private readonly api = inject(PedidosService);
  private readonly pagosApi = inject(PagosService);
  private readonly toast = inject(ToastService);

  protected readonly cancelaciones = signal<CancelacionAdmin[]>([]);
  protected motivos: Record<number, string> = {};
  protected montos: Record<number, number> = {};
  protected referencias: Record<number, string> = {};
  protected observaciones: Record<number, string> = {};

  ngOnInit(): void {
    this.cargar();
  }

  private cargar(): void {
    let pagosDisponibles = true;
    forkJoin({
      cancelaciones: this.api.cancelaciones(),
      pedidos: this.api.listar().pipe(
        catchError((error) => {
          this.toast.error(error, 'No se pudieron cargar los clientes de las cancelaciones');
          return of([] as Pedido[]);
        }),
      ),
      pagos: this.pagosApi.listar().pipe(
        catchError((error) => {
          pagosDisponibles = false;
          this.toast.error(error, 'No se pudieron cargar los pagos para sugerir los reembolsos');
          return of([] as Pago[]);
        }),
      ),
    }).subscribe({
      next: ({ cancelaciones, pedidos, pagos }) => {
        const pedidosPorId = new Map(pedidos.map((pedido) => [pedido.idPedido, pedido]));
        const pagosPorPedido = new Map<number, number>();
        for (const pago of pagos) {
          if (estadoRevisionPago(pago) === 'APROBADO') {
            pagosPorPedido.set(pago.idPedido, (pagosPorPedido.get(pago.idPedido) ?? 0) + pago.monto);
          }
        }

        this.cancelaciones.set(
          cancelaciones.map((cancelacion) => {
            const pedido = pedidosPorId.get(cancelacion.idPedido);
            const montoPagado = pagosPorPedido.get(cancelacion.idPedido) ?? 0;
            const montoSugerido =
              cancelacion.montoReembolso ??
              (pedido
                ? pagosDisponibles
                  ? montoPagado
                  : Math.max(0, pedido.total - pedido.saldoPendiente)
                : 0);

            if (this.montos[cancelacion.idCancelacion] === undefined) {
              this.montos[cancelacion.idCancelacion] = Math.round(montoSugerido * 100) / 100;
            }

            return {
              ...cancelacion,
              nombreCliente: pedido?.nombreCliente ?? cancelacion.solicitadoPor,
            };
          }),
        );
      },
      error: (error) => this.toast.error(error, 'No se pudieron cargar las cancelaciones'),
    });
  }

  protected resolver(cancelacion: CancelacionAdmin): void {
    const motivo = this.motivos[cancelacion.idCancelacion]?.trim();
    const monto = Number(this.montos[cancelacion.idCancelacion]);
    if (!motivo || !Number.isFinite(monto) || monto < 0) {
      this.toast.info('Indica el motivo y un monto de reembolso válido.');
      return;
    }

    this.api.resolverCancelacion(cancelacion.idCancelacion, monto, motivo).subscribe({
      next: () => {
        this.toast.exito('Cancelación aprobada; queda pendiente realizar la transferencia.');
        this.cargar();
      },
      error: (error) => this.toast.error(error, 'No se pudo aprobar la solicitud'),
    });
  }

  protected rechazar(cancelacion: CancelacionAdmin): void {
    const motivo = this.motivos[cancelacion.idCancelacion]?.trim();
    if (!motivo) {
      this.toast.info('Indica el motivo del rechazo.');
      return;
    }

    this.api.rechazarCancelacion(cancelacion.idCancelacion, motivo).subscribe({
      next: () => {
        this.toast.exito('Solicitud rechazada.');
        this.cargar();
      },
      error: (error) => this.toast.error(error, 'No se pudo rechazar la solicitud'),
    });
  }

  protected reembolsar(cancelacion: CancelacionAdmin): void {
    const referencia = this.referencias[cancelacion.idCancelacion]?.trim();
    if (!referencia) {
      this.toast.info('Indica la referencia de la transferencia.');
      return;
    }

    this.api
      .registrarReembolso(
        cancelacion.idCancelacion,
        referencia,
        this.observaciones[cancelacion.idCancelacion]?.trim() ?? '',
      )
      .subscribe({
        next: () => {
          this.toast.exito('Transferencia registrada.');
          this.cargar();
        },
        error: (error) => this.toast.error(error, 'No se pudo registrar el reembolso'),
      });
  }
}
