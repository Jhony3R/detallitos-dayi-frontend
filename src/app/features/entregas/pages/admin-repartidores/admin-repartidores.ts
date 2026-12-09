import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, firstValueFrom, of } from 'rxjs';
import { mensajeError } from '../../../../core/api/api-error';
import { ToastService } from '../../../../core/ui/toast.service';
import { Persona } from '../../../../shared/models/comun.models';
import { EstadoVacio } from '../../../../shared/ui/estado-vacio';
import { InsigniaEstado } from '../../../../shared/ui/insignia-estado';
import { Modal } from '../../../../shared/ui/modal';
import { FiltroCaracteresDirective } from '../../../../shared/ui/filtro-caracteres.directive';
import { elementosPagina, Paginacion } from '../../../../shared/ui/paginacion';
import { PATRON_NOMBRE_PERSONA, PATRON_TELEFONO } from '../../../../shared/validators/validacion-campos';
import { ClientesService } from '../../../clientes/data/clientes.service';
import { Repartidor } from '../../data/entregas.models';
import { EntregasService } from '../../data/entregas.service';

/** Repartidores (R0.2) — pantalla que no estaba en los bocetos. */
@Component({
  selector: 'app-admin-repartidores',
  imports: [ReactiveFormsModule, FormsModule, EstadoVacio, InsigniaEstado, Modal, FiltroCaracteresDirective, Paginacion],
  templateUrl: './admin-repartidores.html',
})
export class AdminRepartidores implements OnInit {
  private readonly api = inject(EntregasService);
  private readonly personasApi = inject(ClientesService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly repartidores = signal<Repartidor[]>([]);
  protected readonly personas = signal<Persona[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly creando = signal(false);
  protected readonly guardando = signal(false);
  protected readonly pagina = signal(0);
  protected readonly modo = signal<'nueva' | 'existente'>('nueva');
  protected idPersonaExistente: number | null = null;

  protected readonly form = this.fb.nonNullable.group({
    nombres: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(PATRON_NOMBRE_PERSONA)]],
    apellidoPaterno: ['', [Validators.required, Validators.maxLength(60), Validators.pattern(PATRON_NOMBRE_PERSONA)]],
    apellidoMaterno: ['', [Validators.maxLength(60), Validators.pattern(PATRON_NOMBRE_PERSONA)]],
    telefono: ['', [Validators.required, Validators.pattern(PATRON_TELEFONO)]],
    correo: ['', [Validators.email, Validators.maxLength(120)]],
  });

  /** Personas que aún no son repartidores. */
  protected readonly personasDisponibles = computed(() => {
    const usadas = new Set(this.repartidores().map((r) => r.persona.idPersona));
    return this.personas().filter((p) => !usadas.has(p.idPersona));
  });
  protected readonly repartidoresPaginados = computed(() => elementosPagina(this.repartidores(), this.pagina()));

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.pagina.set(0);
    this.api.repartidores(false).subscribe({
      next: (r) => {
        this.repartidores.set([...r].sort((a, b) => Number(b.activo) - Number(a.activo)));
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(mensajeError(e, 'No se pudieron cargar los repartidores'));
        this.cargando.set(false);
      },
    });
  }

  protected abrir(): void {
    this.form.reset();
    this.modo.set('nueva');
    this.idPersonaExistente = null;
    this.creando.set(true);
    this.personasApi
      .personas()
      .pipe(catchError(() => of([] as Persona[])))
      .subscribe((p) => this.personas.set(p));
  }

  protected async guardar(): Promise<void> {
    let idPersona: number | null = null;
    if (this.modo() === 'existente') {
      idPersona = this.idPersonaExistente;
      if (!idPersona) {
        this.toast.info('Elige una persona.');
        return;
      }
    } else if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.guardando.set(true);
    try {
      if (!idPersona) {
        const v = this.form.getRawValue();
        idPersona = await firstValueFrom(
          this.personasApi.crearPersona({
            nombres: v.nombres.trim(),
            apellidoPaterno: v.apellidoPaterno.trim(),
            apellidoMaterno: v.apellidoMaterno.trim() || null,
            telefono: v.telefono.trim(),
            correo: v.correo.trim() || null,
          }),
        );
        if (!idPersona) {
          throw new Error('El backend no devolvió el id de la persona creada.');
        }
      }
      await firstValueFrom(this.api.crearRepartidor(idPersona));
      this.toast.exito('Repartidor registrado.');
      this.creando.set(false);
      this.cargar();
    } catch (e) {
      this.toast.error(e, 'No se pudo registrar el repartidor');
    } finally {
      this.guardando.set(false);
    }
  }

  protected cambiarEstado(r: Repartidor): void {
    if (r.activo && !confirm(`¿Desactivar a ${r.persona.nombreCompleto}? No se le podrán asignar nuevas entregas.`)) {
      return;
    }
    this.api.cambiarEstadoRepartidor(r.idRepartidor, !r.activo).subscribe({
      next: () => {
        this.toast.exito(r.activo ? 'Repartidor desactivado.' : 'Repartidor activado.');
        this.cargar();
      },
      error: (e) => this.toast.error(e),
    });
  }

  protected invalido(campo: string): boolean {
    const c = this.form.get(campo);
    return !!c && c.invalid && c.touched;
  }
}
