import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { mensajeError } from '../../../../core/api/api-error';
import { ToastService } from '../../../../core/ui/toast.service';
import { hoyIso } from '../../../../core/util/fechas';
import { EstadoVacio } from '../../../../shared/ui/estado-vacio';
import { InsigniaEstado } from '../../../../shared/ui/insignia-estado';
import { Modal } from '../../../../shared/ui/modal';
import { elementosPagina, Paginacion } from '../../../../shared/ui/paginacion';
import { descargarCsv } from '../../../../shared/util/csv';
import { Pedido } from '../../../pedidos/data/pedidos.models';
import { PedidosService } from '../../../pedidos/data/pedidos.service';
import {
  AlertaStock,
  Insumo,
  Movimiento,
  ResumenInventario,
  TipoMovimiento,
  UnidadMedida,
} from '../../data/inventario.models';
import { InventarioService } from '../../data/inventario.service';

type Pestana = 'insumos' | 'kardex' | 'alertas';
type NivelStock = 'optimo' | 'bajo' | 'critico';

/** Control de inventario: insumos, kardex de movimientos y alertas de stock mínimo (R5.1, R5.2). */
@Component({
  selector: 'app-admin-inventario',
  imports: [ReactiveFormsModule, FormsModule, RouterLink, DatePipe, DecimalPipe, EstadoVacio, InsigniaEstado, Modal, Paginacion],
  templateUrl: './admin-inventario.html',
})
export class AdminInventario implements OnInit {
  private readonly api = inject(InventarioService);
  private readonly pedidosApi = inject(PedidosService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly pestana = signal<Pestana>('insumos');
  protected readonly resumen = signal<ResumenInventario | null>(null);
  protected readonly unidades = signal<UnidadMedida[]>([]);

  // Insumos
  protected readonly insumos = signal<Insumo[]>([]);
  protected readonly cargandoInsumos = signal(true);
  protected readonly errorInsumos = signal<string | null>(null);
  protected textoInsumo = '';
  protected soloBajoStock = false;
  protected verInactivos = false;
  protected readonly paginaInsumos = signal(0);

  // Kardex
  protected readonly movimientos = signal<Movimiento[]>([]);
  protected readonly cargandoKardex = signal(false);
  protected kardexInsumo: number | null = null;
  protected kardexTipo: TipoMovimiento | null = null;
  protected kardexDesde: string | null = null;
  protected kardexHasta: string | null = null;
  protected readonly paginaKardex = signal(0);

  // Alertas
  protected readonly alertas = signal<AlertaStock[]>([]);
  protected readonly alertasPendientes = signal<AlertaStock[]>([]);
  protected readonly cargandoAlertas = signal(false);
  protected filtroAlerta: 'PENDIENTE' | 'ATENDIDA' | null = 'PENDIENTE';
  protected readonly paginaAlertas = signal(0);

  // Modales
  protected readonly editandoInsumo = signal<Insumo | 'nuevo' | null>(null);
  protected readonly registrandoMovimiento = signal(false);
  protected readonly pedidosAbiertos = signal<Pedido[]>([]);
  protected readonly guardando = signal(false);

  protected readonly formInsumo = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(100)]],
    idUnidadMedida: [0, Validators.min(1)],
    stockMinimo: [0, [Validators.required, Validators.min(0)]],
  });

  protected readonly formMovimiento = this.fb.nonNullable.group({
    idInsumo: [0, Validators.min(1)],
    tipoMovimiento: ['ENTRADA' as TipoMovimiento, Validators.required],
    cantidad: [1, [Validators.required, Validators.min(0.01)]],
    idPedido: [0],
    motivo: ['', Validators.maxLength(200)],
  });

  protected readonly insumosActivos = computed(() => this.insumos().filter((i) => i.activo));
  protected readonly insumosPaginados = computed(() => elementosPagina(this.insumos(), this.paginaInsumos()));
  protected readonly movimientosPaginados = computed(() => elementosPagina(this.movimientos(), this.paginaKardex()));
  protected readonly alertasPaginadas = computed(() => elementosPagina(this.alertas(), this.paginaAlertas()));

  ngOnInit(): void {
    const p = this.ruta.snapshot.queryParamMap.get('pestana') as Pestana | null;
    this.api.unidades(true).subscribe({ next: (u) => this.unidades.set(u) });
    this.cargarResumen();
    this.cargarInsumos();
    this.cargarAlertasPendientes();
    this.irA(p && ['insumos', 'kardex', 'alertas'].includes(p) ? p : 'insumos');
  }

  protected irA(p: Pestana): void {
    this.pestana.set(p);
    void this.router.navigate([], { queryParams: { pestana: p }, replaceUrl: true });
    if (p === 'kardex' && this.movimientos().length === 0) {
      this.cargarKardex();
    }
    if (p === 'alertas') {
      this.cargarAlertas();
    }
  }

  // ---------- carga ----------
  private cargarResumen(): void {
    this.api.resumen().pipe(catchError(() => of(null))).subscribe((r) => this.resumen.set(r));
  }

  protected cargarInsumos(): void {
    this.cargandoInsumos.set(true);
    this.errorInsumos.set(null);
    this.paginaInsumos.set(0);
    this.api
      .insumos({ texto: this.textoInsumo, bajoStock: this.soloBajoStock, activo: this.verInactivos ? null : true })
      .subscribe({
        next: (lista) => {
          this.insumos.set([...lista].sort((a, b) => this.prioridad(a) - this.prioridad(b) || a.nombre.localeCompare(b.nombre)));
          this.cargandoInsumos.set(false);
        },
        error: (e) => {
          this.errorInsumos.set(mensajeError(e, 'No se pudieron cargar los insumos'));
          this.cargandoInsumos.set(false);
        },
      });
  }

  protected cargarKardex(): void {
    this.cargandoKardex.set(true);
    this.paginaKardex.set(0);
    this.api
      .movimientos({ idInsumo: this.kardexInsumo, tipo: this.kardexTipo, desde: this.kardexDesde, hasta: this.kardexHasta })
      .subscribe({
        next: (m) => {
          this.movimientos.set([...m].sort((a, b) => b.fechaMovimiento.localeCompare(a.fechaMovimiento)));
          this.cargandoKardex.set(false);
        },
        error: (e) => {
          this.toast.error(e, 'No se pudo cargar el kardex');
          this.cargandoKardex.set(false);
        },
      });
  }

  protected cargarAlertas(): void {
    this.cargandoAlertas.set(true);
    this.paginaAlertas.set(0);
    this.api.alertas(this.filtroAlerta).subscribe({
      next: (a) => {
        this.alertas.set([...a].sort((x, y) => y.fechaGeneracion.localeCompare(x.fechaGeneracion)));
        this.cargandoAlertas.set(false);
      },
      error: (e) => {
        this.toast.error(e, 'No se pudieron cargar las alertas');
        this.cargandoAlertas.set(false);
      },
    });
  }

  private cargarAlertasPendientes(): void {
    this.api.alertas('PENDIENTE').pipe(catchError(() => of([] as AlertaStock[]))).subscribe((a) => this.alertasPendientes.set(a));
  }

  private refrescarTodo(): void {
    this.cargarResumen();
    this.cargarInsumos();
    this.cargarAlertasPendientes();
    if (this.pestana() === 'kardex') {
      this.cargarKardex();
    }
    if (this.pestana() === 'alertas') {
      this.cargarAlertas();
    }
  }

  // ---------- niveles ----------
  protected nivel(i: Insumo): NivelStock {
    if (i.stockActual <= 0 || (i.stockMinimo > 0 && i.stockActual <= i.stockMinimo / 2)) {
      return 'critico';
    }
    return i.stockActual <= i.stockMinimo ? 'bajo' : 'optimo';
  }

  private prioridad(i: Insumo): number {
    return { critico: 0, bajo: 1, optimo: 2 }[this.nivel(i)];
  }

  // ---------- insumos ----------
  protected abrirInsumo(i: Insumo | null): void {
    this.formInsumo.reset({
      nombre: i?.nombre ?? '',
      idUnidadMedida: i?.unidadMedida?.idUnidadMedida ?? 0,
      stockMinimo: i?.stockMinimo ?? 0,
    });
    this.editandoInsumo.set(i ?? 'nuevo');
  }

  protected guardarInsumo(): void {
    const v = this.formInsumo.getRawValue();
    if (this.formInsumo.invalid || !v.idUnidadMedida) {
      this.formInsumo.markAllAsTouched();
      return;
    }
    const actual = this.editandoInsumo();
    const id = actual && actual !== 'nuevo' ? actual.idInsumo : null;
    this.guardando.set(true);
    this.api.guardarInsumo(id, { nombre: v.nombre.trim(), idUnidadMedida: v.idUnidadMedida, stockMinimo: v.stockMinimo }).subscribe({
      next: () => {
        this.guardando.set(false);
        this.editandoInsumo.set(null);
        this.toast.exito(id ? 'Insumo actualizado.' : 'Insumo registrado con stock 0. Registra una ENTRADA para cargar su stock.');
        this.refrescarTodo();
      },
      error: (e) => {
        this.guardando.set(false);
        this.toast.error(e, 'No se pudo guardar el insumo');
      },
    });
  }

  protected cambiarEstadoInsumo(i: Insumo): void {
    if (i.activo && !confirm(`¿Desactivar el insumo "${i.nombre}"?`)) {
      return;
    }
    this.api.cambiarEstadoInsumo(i.idInsumo, !i.activo).subscribe({
      next: () => {
        this.toast.exito(i.activo ? 'Insumo desactivado.' : 'Insumo activado.');
        this.refrescarTodo();
      },
      error: (e) => this.toast.error(e, 'No se pudo cambiar el estado'),
    });
  }

  // ---------- movimientos ----------
  protected abrirMovimiento(i: Insumo | null, tipo: TipoMovimiento = 'ENTRADA'): void {
    this.formMovimiento.reset({ idInsumo: i?.idInsumo ?? 0, tipoMovimiento: tipo, cantidad: 1, idPedido: 0, motivo: '' });
    this.registrandoMovimiento.set(true);
    if (this.pedidosAbiertos().length === 0) {
      this.pedidosApi
        .listar()
        .pipe(catchError(() => of([] as Pedido[])))
        .subscribe((lista) =>
          this.pedidosAbiertos.set(lista.filter((p) => p.estado.nombre !== 'ENTREGADO' && p.estado.nombre !== 'CANCELADO')),
        );
    }
  }

  protected insumoDelMovimiento(): Insumo | null {
    const id = this.formMovimiento.controls.idInsumo.value;
    return this.insumos().find((i) => i.idInsumo === id) ?? null;
  }

  protected guardarMovimiento(): void {
    const v = this.formMovimiento.getRawValue();
    if (this.formMovimiento.invalid || !v.idInsumo) {
      this.formMovimiento.markAllAsTouched();
      return;
    }
    const insumo = this.insumoDelMovimiento();
    if (v.tipoMovimiento === 'SALIDA' && insumo && v.cantidad > insumo.stockActual) {
      this.toast.info(`Stock insuficiente: hay ${insumo.stockActual} ${insumo.unidadMedida?.abreviatura ?? ''}.`);
      return;
    }
    this.guardando.set(true);
    this.api
      .registrarMovimiento({
        idInsumo: v.idInsumo,
        tipoMovimiento: v.tipoMovimiento,
        cantidad: v.cantidad,
        idPedido: v.idPedido || null,
        motivo: v.motivo.trim() || null,
      })
      .subscribe({
        next: (m) => {
          this.guardando.set(false);
          this.registrandoMovimiento.set(false);
          this.toast.exito(`Movimiento registrado. Stock de ${m.nombreInsumo}: ${m.stockResultante}.`);
          this.refrescarTodo();
        },
        error: (e) => {
          this.guardando.set(false);
          this.toast.error(e, 'No se pudo registrar el movimiento');
        },
      });
  }

  // ---------- alertas ----------
  protected atender(a: AlertaStock): void {
    this.api.atenderAlerta(a.idAlertaStock).subscribe({
      next: () => {
        this.toast.exito(`Alerta de ${a.nombreInsumo} atendida.`);
        this.refrescarTodo();
      },
      error: (e) => this.toast.error(e, 'No se pudo atender la alerta'),
    });
  }

  protected reponer(a: AlertaStock): void {
    const insumo = this.insumos().find((i) => i.idInsumo === a.idInsumo) ?? null;
    this.abrirMovimiento(insumo, 'ENTRADA');
  }

  protected exportarKardex(): void {
    descargarCsv(
      `kardex-${hoyIso()}.csv`,
      ['Fecha', 'Insumo', 'Tipo', 'Cantidad', 'Stock resultante', 'Pedido', 'Usuario', 'Motivo'],
      this.movimientos().map((m) => [
        m.fechaMovimiento.replace('T', ' '),
        m.nombreInsumo,
        m.tipoMovimiento,
        m.cantidad,
        m.stockResultante,
        m.codigoPedido,
        m.username,
        m.motivo,
      ]),
    );
  }
}
