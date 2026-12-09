import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { mensajeError } from '../../../../core/api/api-error';
import { ToastService } from '../../../../core/ui/toast.service';
import { ahoraIsoLocal, HORAS_ENTREGA, horaParaApi, hoyIso, sumarDias } from '../../../../core/util/fechas';
import { SolesPipe } from '../../../../shared/pipes/soles.pipe';
import { ApiAssetDirective } from '../../../../shared/ui/api-asset.directive';
import { EstadoVacio } from '../../../../shared/ui/estado-vacio';
import { InsigniaEstado } from '../../../../shared/ui/insignia-estado';
import { Modal } from '../../../../shared/ui/modal';
import { elementosPagina, Paginacion } from '../../../../shared/ui/paginacion';
import { Cliente } from '../../../clientes/data/clientes.models';
import { ClientesService } from '../../../clientes/data/clientes.service';
import { EntregaPanel } from '../../../entregas/components/entrega-panel';
import { Entrega, Repartidor } from '../../../entregas/data/entregas.models';
import { EntregasService } from '../../../entregas/data/entregas.service';
import { Movimiento } from '../../../inventario/data/inventario.models';
import { InventarioService } from '../../../inventario/data/inventario.service';
import { EstadoRevisionPago, estadoRevisionPago, MedioPago, Pago, RevisionPagoRequest, TipoPago } from '../../../pagos/data/pagos.models';
import { PagosService } from '../../../pagos/data/pagos.service';
import { CambiarEstadoPedido } from '../../components/cambiar-estado-pedido';
import { DetallePedido, EstadoPedido, HistorialEstado, Pedido } from '../../data/pedidos.models';
import { PedidosService } from '../../data/pedidos.service';

/** Detalle del pedido para la administradora (pantalla que no estaba en los bocetos). */
@Component({
  selector: 'app-admin-pedido-detalle',
  imports: [
    ReactiveFormsModule,
    FormsModule,
    RouterLink,
    DatePipe,
    SolesPipe,
    ApiAssetDirective,
    Modal,
    EstadoVacio,
    InsigniaEstado,
    CambiarEstadoPedido,
    EntregaPanel,
    Paginacion,
  ],
  templateUrl: './admin-pedido-detalle.html',
})
export class AdminPedidoDetalle implements OnInit {
  readonly id = input.required<string>();

  private readonly pedidosApi = inject(PedidosService);
  private readonly pagosApi = inject(PagosService);
  private readonly entregasApi = inject(EntregasService);
  private readonly clientesApi = inject(ClientesService);
  private readonly inventarioApi = inject(InventarioService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly horas = HORAS_ENTREGA;
  protected readonly hoy = hoyIso();

  protected readonly pedido = signal<Pedido | null>(null);
  protected readonly historial = signal<HistorialEstado[]>([]);
  protected readonly pagos = signal<Pago[]>([]);
  protected readonly pagoObservando = signal<number | null>(null);
  protected readonly observacionRevision = signal('');
  protected readonly revisandoPago = signal<number | null>(null);
  protected readonly entrega = signal<Entrega | null>(null);
  protected readonly movimientos = signal<Movimiento[]>([]);
  protected readonly paginaMovimientos = signal(0);
  protected readonly movimientosPaginados = computed(() => elementosPagina(this.movimientos(), this.paginaMovimientos()));
  protected readonly estados = signal<EstadoPedido[]>([]);
  protected readonly medios = signal<MedioPago[]>([]);
  protected readonly cliente = signal<Cliente | null>(null);
  protected readonly repartidores = signal<Repartidor[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly cambiandoEstado = signal(false);
  protected readonly guardandoPago = signal(false);
  protected readonly guardandoEntrega = signal(false);
  protected readonly comprobanteAbierto = signal<string | null>(null);
  protected modalidad: 'DOMICILIO' | 'PUNTO_ACORDADO' = 'DOMICILIO';
  protected readonly subiendo = signal<number | null>(null);
  protected motivoCancelacion = '';
  protected cancelandoPedido = signal(false);

  protected readonly tieneAdelanto = computed(() =>
    this.pagos().some((p) => p.tipoPago === 'ADELANTO' && estadoRevisionPago(p) === 'APROBADO'),
  );
  protected readonly pagado = computed(() =>
    this.pagos().filter((p) => estadoRevisionPago(p) === 'APROBADO').reduce((s, p) => s + p.monto, 0),
  );
  protected readonly hayPagoSinAprobar = computed(() => this.pagos().some((p) => estadoRevisionPago(p) !== 'APROBADO'));
  protected readonly cerrado = computed(() => ['ENTREGADO', 'CANCELADO'].includes(this.pedido()?.estado.nombre ?? ''));
  protected readonly direccionesActivas = computed(() => (this.cliente()?.direcciones ?? []).filter((d) => d.activo));
  protected readonly nombreMedio = computed(() => {
    const mapa = new Map(this.medios().map((m) => [m.idMedioPago, m.nombre]));
    return (id: number) => mapa.get(id) ?? `#${id}`;
  });
  protected revisionDe(pago: Pago): EstadoRevisionPago {
    return estadoRevisionPago(pago);
  }

  protected readonly formPago = this.fb.nonNullable.group({
    tipoPago: ['ADELANTO' as TipoPago, Validators.required],
    idMedioPago: [0, Validators.min(1)],
    monto: [0, [Validators.required, Validators.min(0.01)]],
    fechaPago: [ahoraIsoLocal().slice(0, 16), Validators.required],
    numeroOperacion: ['', Validators.maxLength(50)],
    observaciones: ['', Validators.maxLength(255)],
  });

  protected readonly formEntrega = this.fb.nonNullable.group({
    idDireccionCliente: [0],
    puntoEntrega: ['', Validators.maxLength(255)],
    fechaEntrega: [sumarDias(hoyIso(), 1), Validators.required],
    horaAproximada: ['13:00', Validators.required],
    idRepartidor: [0],
    observaciones: ['', Validators.maxLength(255)],
  });

  ngOnInit(): void {
    this.pedidosApi.estados().subscribe({ next: (e) => this.estados.set(e) });
    this.pagosApi.medios(true).subscribe({ next: (m) => this.medios.set(m) });
    this.entregasApi.repartidores(true).subscribe({ next: (r) => this.repartidores.set(r) });
    this.cargar();
  }

  protected cargar(): void {
    const id = Number(this.id());
    this.cargando.set(this.pedido() === null);
    forkJoin({
      pedido: this.pedidosApi.obtener(id),
      historial: this.pedidosApi.historial(id).pipe(catchError(() => of([] as HistorialEstado[]))),
      pagos: this.pagosApi.porPedido(id).pipe(catchError(() => of([] as Pago[]))),
      entrega: this.entregasApi.porPedido(id).pipe(catchError(() => of(null))),
      movimientos: this.inventarioApi.movimientos({ idPedido: id }).pipe(catchError(() => of([] as Movimiento[]))),
    }).subscribe({
      next: (r) => {
        this.pedido.set(r.pedido);
        this.historial.set([...r.historial].sort((a, b) => b.fechaCambio.localeCompare(a.fechaCambio)));
        this.pagos.set(r.pagos);
        this.entrega.set(r.entrega);
        this.movimientos.set(r.movimientos);
        this.paginaMovimientos.set(0);
        this.cargando.set(false);
        this.prepararFormPago();
        if (!r.entrega && !this.cliente()) {
          this.clientesApi.obtener(r.pedido.idCliente).subscribe({
            next: (c) => {
              this.cliente.set(c);
              const principal = c.direcciones.find((d) => d.activo && d.esPrincipal) ?? c.direcciones.find((d) => d.activo);
              this.formEntrega.patchValue({ idDireccionCliente: principal?.idDireccionCliente ?? 0 });
            },
          });
        }
      },
      error: (e) => {
        this.error.set(mensajeError(e, 'No se pudo cargar el pedido'));
        this.cargando.set(false);
      },
    });
  }

  /** Propone tipo y monto según lo que falta cobrar. */
  private prepararFormPago(): void {
    const p = this.pedido();
    if (!p) {
      return;
    }
    const tipo: TipoPago = this.tieneAdelanto() ? 'SALDO' : 'ADELANTO';
    const monto = tipo === 'ADELANTO' ? Math.min(p.montoAdelanto, p.saldoPendiente) : p.saldoPendiente;
    this.formPago.patchValue({ tipoPago: tipo, monto, fechaPago: ahoraIsoLocal().slice(0, 16) });
  }

  protected cambiarTipoPago(tipo: TipoPago): void {
    const p = this.pedido();
    if (!p) {
      return;
    }
    this.formPago.patchValue({
      tipoPago: tipo,
      monto: tipo === 'ADELANTO' ? Math.min(p.montoAdelanto, p.saldoPendiente) : p.saldoPendiente,
    });
  }

  protected registrarPago(): void {
    const p = this.pedido();
    const v = this.formPago.getRawValue();
    if (this.hayPagoSinAprobar()) {
      this.toast.info('Resuelve primero los pagos pendientes u observados antes de registrar otro pago.');
      return;
    }
    if (!p || this.formPago.invalid || !v.idMedioPago) {
      this.formPago.markAllAsTouched();
      this.toast.info('Completa el medio de pago y el monto.');
      return;
    }
    if (v.monto > p.saldoPendiente) {
      this.toast.info(`El monto supera el saldo pendiente (S/ ${p.saldoPendiente.toFixed(2)}).`);
      return;
    }
    this.guardandoPago.set(true);
    this.pagosApi
      .registrar({
        idPedido: p.idPedido,
        idMedioPago: v.idMedioPago,
        tipoPago: v.tipoPago,
        monto: Math.round(v.monto * 100) / 100,
        fechaPago: v.fechaPago.length === 16 ? `${v.fechaPago}:00` : v.fechaPago,
        numeroOperacion: v.numeroOperacion.trim() || null,
        comprobanteRuta: null,
        observaciones: v.observaciones.trim() || null,
      })
      .subscribe({
        next: () => {
          this.guardandoPago.set(false);
          this.toast.exito('Pago registrado.');
          this.formPago.patchValue({ numeroOperacion: '', observaciones: '' });
          this.cargar();
        },
        error: (e) => {
          this.guardandoPago.set(false);
          this.toast.error(e, 'No se pudo registrar el pago');
        },
      });
  }

  protected aprobarPago(pago: Pago): void {
    this.revisarPago(pago, { estadoRevision: 'APROBADO' });
  }

  protected iniciarObservacion(pago: Pago): void {
    this.pagoObservando.set(pago.idPago);
    this.observacionRevision.set('');
  }

  protected cancelarObservacion(): void {
    this.pagoObservando.set(null);
    this.observacionRevision.set('');
  }

  protected confirmarObservacion(pago: Pago): void {
    const observacion = this.observacionRevision().trim();
    if (!observacion) {
      this.toast.info('Escribe una explicación para solicitar la corrección.');
      return;
    }
    this.revisarPago(pago, { estadoRevision: 'OBSERVADO', observacion });
  }

  private revisarPago(pago: Pago, dto: RevisionPagoRequest): void {
    this.revisandoPago.set(pago.idPago);
    this.pagosApi.revisar(pago.idPago, dto).subscribe({
      next: (actualizado) => {
        this.revisandoPago.set(null);
        this.pagos.update((lista) => lista.map((item) => item.idPago === actualizado.idPago ? actualizado : item));
        this.cancelarObservacion();
        this.toast.exito(dto.estadoRevision === 'APROBADO' ? 'Pago aprobado.' : 'Se solicitó la corrección del pago.');
        this.cargar();
      },
      error: (e) => {
        this.revisandoPago.set(null);
        this.toast.error(e, 'No se pudo revisar el pago');
      },
    });
  }

  protected programarEntrega(): void {
    const p = this.pedido();
    const v = this.formEntrega.getRawValue();
    if (
      !p ||
      this.formEntrega.invalid ||
      (this.modalidad === 'DOMICILIO' && !v.idDireccionCliente) ||
      (this.modalidad === 'PUNTO_ACORDADO' && !v.puntoEntrega.trim()) ||
      v.fechaEntrega < this.hoy
    ) {
      this.formEntrega.markAllAsTouched();
      this.toast.info('Elige la dirección y una fecha desde hoy.');
      return;
    }
    this.guardandoEntrega.set(true);
    this.entregasApi
      .crear({
        idPedido: p.idPedido,
        modalidad: this.modalidad,
        idDireccionCliente: this.modalidad === 'DOMICILIO' ? v.idDireccionCliente : null,
        puntoEntrega: this.modalidad === 'PUNTO_ACORDADO' ? v.puntoEntrega.trim() : null,
        fechaEntrega: v.fechaEntrega,
        horaAproximada: horaParaApi(v.horaAproximada),
        idRepartidor: v.idRepartidor || null,
        observaciones: v.observaciones.trim() || null,
      })
      .subscribe({
        next: (e) => {
          this.guardandoEntrega.set(false);
          this.entrega.set(e);
          this.toast.exito('Entrega programada.');
        },
        error: (e) => {
          this.guardandoEntrega.set(false);
          this.toast.error(e, 'No se pudo programar la entrega');
        },
      });
  }

  protected cancelarPorNegocio(): void {
    const p=this.pedido(); const motivo=this.motivoCancelacion.trim();
    if(!p||!motivo)return;
    this.cancelandoPedido.set(true);
    this.pedidosApi.cancelarPorNegocio(p.idPedido,motivo).subscribe({next:()=>{this.cancelandoPedido.set(false);this.motivoCancelacion='';this.toast.exito('Cancelación registrada. Revisa el reembolso en Cancelaciones.');this.cargar();},error:e=>{this.cancelandoPedido.set(false);this.toast.error(e,'No se pudo registrar la cancelación')}});
  }

  protected estadoCambiado(p: Pedido): void {
    this.cambiandoEstado.set(false);
    this.pedido.set(p);
    this.cargar();
  }

  protected subirImagen(detalle: DetallePedido, evento: Event): void {
    const p = this.pedido();
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0] ?? null;
    entrada.value = '';
    if (!p || !archivo) {
      return;
    }
    if (!['image/jpeg', 'image/png'].includes(archivo.type) || archivo.size > 5 * 1024 * 1024) {
      this.toast.error('La imagen debe ser JPG o PNG y pesar como máximo 5 MB.');
      return;
    }
    this.subiendo.set(detalle.idDetallePedido);
    this.pedidosApi.subirImagenReferencia(p.idPedido, detalle.idDetallePedido, archivo).subscribe({
      next: () => {
        this.subiendo.set(null);
        this.toast.exito('Imagen de referencia agregada.');
        this.cargar();
      },
      error: (e) => {
        this.subiendo.set(null);
        this.toast.error(e, 'No se pudo subir la imagen');
      },
    });
  }

  protected eliminarImagen(detalle: DetallePedido, idImagen: number): void {
    const p = this.pedido();
    if (!p || !confirm('¿Eliminar esta imagen de referencia?')) {
      return;
    }
    this.pedidosApi.eliminarImagenReferencia(p.idPedido, detalle.idDetallePedido, idImagen).subscribe({
      next: () => {
        this.toast.exito('Imagen eliminada.');
        this.cargar();
      },
      error: (e) => this.toast.error(e, 'No se pudo eliminar la imagen'),
    });
  }
}
