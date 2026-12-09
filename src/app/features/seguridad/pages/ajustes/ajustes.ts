import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { ToastService } from '../../../../core/ui/toast.service';
import { ApiAssetDirective } from '../../../../shared/ui/api-asset.directive';
import { UnidadMedida } from '../../../inventario/data/inventario.models';
import { InventarioService } from '../../../inventario/data/inventario.service';
import { MedioPago } from '../../../pagos/data/pagos.models';
import { PagosService } from '../../../pagos/data/pagos.service';

/** Ajustes: contraseña, unidades de medida y medios de pago. */
@Component({
  selector: 'app-ajustes',
  imports: [ReactiveFormsModule, FormsModule, ApiAssetDirective],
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
  protected medioNumeroCuenta = '';
  protected readonly guardandoMedio = signal(false);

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
    this.medioNumeroCuenta = m?.numeroCuenta ?? '';
  }

  protected medioActual(): MedioPago | undefined {
    return this.medios().find((m) => m.idMedioPago === this.medioId);
  }

  protected guardarMedio(): void {
    if (!this.medioNombre.trim() || this.medioNombre.trim().length > 40 || this.medioNumeroCuenta.trim().length > 40) {
      this.toast.info('El nombre es obligatorio (máx. 40 caracteres) y el número de cuenta admite hasta 40.');
      return;
    }
    this.guardandoMedio.set(true);
    this.pagos.guardarMedio(this.medioId, {
      nombre: this.medioNombre.trim().toUpperCase(),
      numeroCuenta: this.medioNumeroCuenta.trim() || null,
    }).subscribe({
      next: () => {
        this.guardandoMedio.set(false);
        this.toast.exito('Medio de pago guardado.');
        this.editarMedio(null);
        this.cargarMedios();
      },
      error: (e) => { this.guardandoMedio.set(false); this.toast.error(e, 'No se pudo guardar el medio de pago'); },
    });
  }

  protected elegirQr(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo || !this.medioId) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type) || archivo.size > 5 * 1024 * 1024) {
      this.toast.info('El QR debe ser JPG, PNG o WEBP y pesar máximo 5 MB.');
      return;
    }
    this.pagos.subirQr(this.medioId, archivo).subscribe({
      next: () => { this.toast.exito('QR actualizado.'); this.cargarMedios(); },
      error: (e) => this.toast.error(e, 'No se pudo subir el QR'),
    });
  }

  protected eliminarQr(m: MedioPago): void {
    this.pagos.eliminarQr(m.idMedioPago).subscribe({
      next: () => { this.toast.exito('QR eliminado.'); this.cargarMedios(); },
      error: (e) => this.toast.error(e, 'No se pudo eliminar el QR'),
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
