import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { ToastService } from '../../../../core/ui/toast.service';
import { UnidadMedida } from '../../../inventario/data/inventario.models';
import { InventarioService } from '../../../inventario/data/inventario.service';
import { MedioPago } from '../../../pagos/data/pagos.models';
import { PagosService } from '../../../pagos/data/pagos.service';

/** Ajustes: contraseña, unidades de medida y medios de pago. */
@Component({
  selector: 'app-ajustes',
  imports: [ReactiveFormsModule, FormsModule],
  templateUrl: './ajustes.html',
})
export class Ajustes implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly inventario = inject(InventarioService);
  private readonly pagos = inject(PagosService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly unidades = signal<UnidadMedida[]>([]);
  protected readonly medios = signal<MedioPago[]>([]);
  protected readonly guardandoPass = signal(false);

  // Edición en línea
  protected unidadId: number | null = null;
  protected unidadNombre = '';
  protected unidadAbrev = '';
  protected medioId: number | null = null;
  protected medioNombre = '';

  protected readonly formPass = this.fb.nonNullable.group({
    passwordActual: ['', Validators.required],
    passwordNueva: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirmar: ['', Validators.required],
  });

  ngOnInit(): void {
    this.cargarUnidades();
    this.cargarMedios();
  }

  private cargarUnidades(): void {
    this.inventario.unidades(false).pipe(catchError(() => of([] as UnidadMedida[]))).subscribe((u) => this.unidades.set(u));
  }

  private cargarMedios(): void {
    this.pagos.medios(false).pipe(catchError(() => of([] as MedioPago[]))).subscribe((m) => this.medios.set(m));
  }

  protected cambiarPassword(): void {
    const v = this.formPass.getRawValue();
    if (this.formPass.invalid) {
      this.formPass.markAllAsTouched();
      this.toast.info('La nueva contraseña debe tener entre 8 y 72 caracteres.');
      return;
    }
    if (v.passwordNueva !== v.confirmar) {
      this.toast.info('Las contraseñas nuevas no coinciden.');
      return;
    }
    this.guardandoPass.set(true);
    this.auth.cambiarPassword({ passwordActual: v.passwordActual, passwordNueva: v.passwordNueva }).subscribe({
      next: () => {
        this.guardandoPass.set(false);
        this.formPass.reset();
        this.toast.exito('Contraseña actualizada.');
      },
      error: (e) => {
        this.guardandoPass.set(false);
        this.toast.error(e, 'No se pudo cambiar la contraseña');
      },
    });
  }

  // ---------- unidades ----------
  protected editarUnidad(u: UnidadMedida | null): void {
    this.unidadId = u?.idUnidadMedida ?? null;
    this.unidadNombre = u?.nombre ?? '';
    this.unidadAbrev = u?.abreviatura ?? '';
  }

  protected guardarUnidad(): void {
    if (!this.unidadNombre.trim() || !this.unidadAbrev.trim()) {
      this.toast.info('Nombre y abreviatura son obligatorios.');
      return;
    }
    this.inventario
      .guardarUnidad(this.unidadId, { nombre: this.unidadNombre.trim(), abreviatura: this.unidadAbrev.trim() })
      .subscribe({
        next: () => {
          this.toast.exito('Unidad guardada.');
          this.editarUnidad(null);
          this.cargarUnidades();
        },
        error: (e) => this.toast.error(e, 'No se pudo guardar la unidad'),
      });
  }

  protected estadoUnidad(u: UnidadMedida): void {
    this.inventario.cambiarEstadoUnidad(u.idUnidadMedida, !u.activo).subscribe({
      next: () => {
        this.toast.exito(`Unidad ${u.activo ? 'desactivada' : 'activada'}.`);
        this.cargarUnidades();
      },
      error: (e) => this.toast.error(e),
    });
  }

  // ---------- medios de pago ----------
  protected editarMedio(m: MedioPago | null): void {
    this.medioId = m?.idMedioPago ?? null;
    this.medioNombre = m?.nombre ?? '';
  }

  protected guardarMedio(): void {
    if (!this.medioNombre.trim()) {
      this.toast.info('El nombre es obligatorio.');
      return;
    }
    this.pagos.guardarMedio(this.medioId, this.medioNombre.trim().toUpperCase()).subscribe({
      next: () => {
        this.toast.exito('Medio de pago guardado.');
        this.editarMedio(null);
        this.cargarMedios();
      },
      error: (e) => this.toast.error(e, 'No se pudo guardar el medio de pago'),
    });
  }

  protected estadoMedio(m: MedioPago): void {
    this.pagos.cambiarEstadoMedio(m.idMedioPago, !m.activo).subscribe({
      next: () => {
        this.toast.exito(`Medio de pago ${m.activo ? 'desactivado' : 'activado'}.`);
        this.cargarMedios();
      },
      error: (e) => this.toast.error(e),
    });
  }
}
