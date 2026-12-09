import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { mensajeError } from '../../../../core/api/api-error';
import { horaCorta, hoyIso, sumarDias } from '../../../../core/util/fechas';
import { EstadoVacio } from '../../../../shared/ui/estado-vacio';
import { InsigniaEstado } from '../../../../shared/ui/insignia-estado';
import { Modal } from '../../../../shared/ui/modal';
import { elementosPagina, Paginacion } from '../../../../shared/ui/paginacion';
import { EntregaPanel } from '../../components/entrega-panel';
import { Entrega, EstadoEntrega, Repartidor } from '../../data/entregas.models';
import { EntregasService } from '../../data/entregas.service';

type Rango = 'hoy' | 'manana' | 'semana' | 'todas';

/** Programación y seguimiento de entregas (R6.1, R6.2, R6.3). */
@Component({
  selector: 'app-admin-delivery',
  imports: [FormsModule, RouterLink, DatePipe, EstadoVacio, InsigniaEstado, Modal, EntregaPanel, Paginacion],
  templateUrl: './admin-delivery.html',
})
export class AdminDelivery implements OnInit {
  private readonly api = inject(EntregasService);

  protected readonly horaCorta = horaCorta;
  protected readonly entregas = signal<Entrega[]>([]);
  protected readonly estados = signal<EstadoEntrega[]>([]);
  protected readonly repartidores = signal<Repartidor[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly gestionando = signal<Entrega | null>(null);

  protected readonly rango = signal<Rango>('hoy');
  protected readonly estadoFiltro = signal<string | null>(null);
  protected idRepartidor: number | null = null;
  protected readonly texto = signal('');
  protected readonly pagina = signal(0);

  protected readonly visibles = computed(() => {
    const t = this.texto().trim().toLowerCase();
    const e = this.estadoFiltro();
    return this.entregas().filter(
      (x) =>
        (!e || x.estado.nombre === e) &&
        (!t ||
          x.codigoPedido.toLowerCase().includes(t) ||
          x.nombreCliente.toLowerCase().includes(t) ||
          ((x.direccion?.direccion ?? '') + (x.puntoEntrega ?? '')).toLowerCase().includes(t) ||
          (x.repartidor?.persona.nombreCompleto ?? '').toLowerCase().includes(t)),
    );
  });
  protected readonly entregasPaginadas = computed(() => elementosPagina(this.visibles(), this.pagina()));

  protected readonly conteo = computed(() => {
    const c: Record<string, number> = {};
    for (const e of this.entregas()) {
      c[e.estado.nombre] = (c[e.estado.nombre] ?? 0) + 1;
    }
    return c;
  });

  protected readonly sinRepartidor = computed(
    () => this.entregas().filter((e) => !e.repartidor && !['ENTREGADA', 'CANCELADA'].includes(e.estado.nombre)).length,
  );

  ngOnInit(): void {
    this.api.estados(true).subscribe({ next: (e) => this.estados.set(e) });
    this.api.repartidores(false).subscribe({ next: (r) => this.repartidores.set(r) });
    this.cargar();
  }

  protected elegirRango(r: Rango): void {
    this.rango.set(r);
    this.pagina.set(0);
    this.cargar();
  }

  protected buscarTexto(texto: string): void {
    this.texto.set(texto);
    this.pagina.set(0);
  }

  protected filtrarEstado(estado: string | null): void {
    this.estadoFiltro.set(estado);
    this.pagina.set(0);
  }

  protected cargar(): void {
    this.pagina.set(0);
    const hoy = hoyIso();
    const rangos: Record<Rango, { desde: string | null; hasta: string | null }> = {
      hoy: { desde: hoy, hasta: hoy },
      manana: { desde: sumarDias(hoy, 1), hasta: sumarDias(hoy, 1) },
      semana: { desde: hoy, hasta: sumarDias(hoy, 7) },
      todas: { desde: null, hasta: null },
    };
    this.cargando.set(true);
    this.error.set(null);
    this.api.listar({ ...rangos[this.rango()], idRepartidor: this.idRepartidor }).subscribe({
      next: (lista) => {
        this.entregas.set(
          [...lista].sort(
            (a, b) => a.fechaEntrega.localeCompare(b.fechaEntrega) || a.horaAproximada.localeCompare(b.horaAproximada),
          ),
        );
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(mensajeError(e, 'No se pudieron cargar las entregas'));
        this.cargando.set(false);
      },
    });
  }

  protected actualizada(e: Entrega): void {
    this.entregas.update((lista) => lista.map((x) => (x.idEntrega === e.idEntrega ? e : x)));
    this.gestionando.set(e);
  }
}
