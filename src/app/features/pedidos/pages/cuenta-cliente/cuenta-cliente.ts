import { DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { mensajeError } from '../../../../core/api/api-error';
import { ToastService } from '../../../../core/ui/toast.service';
import { SolesPipe } from '../../../../shared/pipes/soles.pipe';
import { EstadoVacio } from '../../../../shared/ui/estado-vacio';
import { InsigniaEstado } from '../../../../shared/ui/insignia-estado';
import { SelectorMapa } from '../../../../shared/ui/selector-mapa';
import { PATRON_CORREO, PATRON_NOMBRE_PERSONA, PATRON_TELEFONO } from '../../../../shared/validators/validacion-campos';
import { Cliente, Direccion, DireccionRequest } from '../../../clientes/data/clientes.models';
import { CuentaClienteService } from '../../data/cuenta-cliente.service';
import { Pedido } from '../../data/pedidos.models';

@Component({
  selector: 'app-cuenta-cliente',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, DecimalPipe, NgTemplateOutlet, SolesPipe, EstadoVacio, InsigniaEstado, SelectorMapa],
  templateUrl: './cuenta-cliente.html',
})
export class CuentaClientePage implements OnInit {
  private readonly cuenta = inject(CuentaClienteService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly perfil = signal<Cliente | null>(null);
  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly guardandoPerfil = signal(false);
  protected readonly guardandoDireccion = signal(false);
  protected readonly guardandoPassword = signal(false);
  protected readonly nuevaDireccion = signal(false);
  protected readonly direccionEditando = signal<number | null>(null);
  protected readonly latitudMapa = signal<number | null>(null);
  protected readonly longitudMapa = signal<number | null>(null);
  protected readonly ubicacionElegida = signal(false);
  protected readonly direcciones = computed(() => (this.perfil()?.direcciones ?? []).filter((d) => d.activo));

  protected readonly formPerfil = this.fb.nonNullable.group({
    nombres: ['', [Validators.required, Validators.maxLength(120)]],
    apellidoPaterno: ['', [Validators.required, Validators.maxLength(120)]],
    apellidoMaterno: ['', Validators.maxLength(120)],
    telefono: ['', Validators.maxLength(15)],
    correo: ['', [Validators.email, Validators.maxLength(120)]],
  });

  protected readonly formDireccion = this.fb.nonNullable.group({
    direccion: ['', [Validators.required, Validators.maxLength(255)]],
    referencia: ['', Validators.maxLength(255)],
    distrito: ['', [Validators.required, Validators.maxLength(80)]],
    esPrincipal: [false],
  });

  protected readonly formPassword = this.fb.nonNullable.group({
    passwordActual: ['', Validators.required],
    passwordNueva: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirmar: ['', Validators.required],
  });

  ngOnInit(): void {
    forkJoin({
      perfil: this.cuenta.perfil(),
      pedidos: this.cuenta.pedidos().pipe(catchError(() => of([] as Pedido[]))),
    }).subscribe({
      next: ({ perfil, pedidos }) => {
        this.perfil.set(perfil);
        this.pedidos.set(pedidos);
        this.cargarFormularioPerfil(perfil.persona.nombreCompleto, perfil.persona.telefono, perfil.persona.correo);
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(mensajeError(e, 'No se pudo cargar tu cuenta.'));
        this.cargando.set(false);
      },
    });
  }

  private cargarFormularioPerfil(nombreCompleto: string, telefono: string | null, correo: string | null): void {
    const partes = nombreCompleto.trim().split(/\s+/).filter(Boolean);
    const apellidoMaterno = partes.length >= 3 ? partes.pop()! : '';
    const apellidoPaterno = partes.length >= 2 ? partes.pop()! : '';
    this.formPerfil.reset({
      nombres: partes.join(' '),
      apellidoPaterno,
      apellidoMaterno,
      telefono: telefono ?? '',
      correo: correo ?? '',
    });
  }

  protected guardarPerfil(): void {
    if (this.formPerfil.invalid) {
      this.formPerfil.markAllAsTouched();
      this.toast.info('Revisa los datos del perfil.');
      return;
    }
    const v = this.formPerfil.getRawValue();
    if (!PATRON_NOMBRE_PERSONA.test(v.nombres.trim()) || !PATRON_NOMBRE_PERSONA.test(v.apellidoPaterno.trim()) ||
        (v.apellidoMaterno.trim() && !PATRON_NOMBRE_PERSONA.test(v.apellidoMaterno.trim()))) {
      this.toast.info('Revisa los nombres y apellidos.');
      return;
    }
    if (v.telefono.trim() && !PATRON_TELEFONO.test(v.telefono.trim())) {
      this.toast.info('Ingresa 9 dígitos o +51 seguido de 9 dígitos.');
      return;
    }
    if (v.correo.trim() && !PATRON_CORREO.test(v.correo.trim())) {
      this.toast.info('Ingresa un correo válido.');
      return;
    }

    this.guardandoPerfil.set(true);
    this.cuenta.actualizarPerfil({
      nombres: v.nombres.trim(),
      apellidoPaterno: v.apellidoPaterno.trim(),
      apellidoMaterno: v.apellidoMaterno.trim() || null,
      telefono: v.telefono.trim() || null,
      correo: v.correo.trim() || null,
    }).subscribe({
      next: (perfil) => {
        this.perfil.set(perfil);
        this.auth.actualizarPersona(perfil.persona);
        this.cargarFormularioPerfil(perfil.persona.nombreCompleto, perfil.persona.telefono, perfil.persona.correo);
        this.guardandoPerfil.set(false);
        this.toast.exito('Tus datos se actualizaron.');
      },
      error: (e) => {
        this.guardandoPerfil.set(false);
        this.toast.error(e, 'No se pudieron actualizar tus datos');
      },
    });
  }

  protected editarDireccion(direccion: Direccion): void {
    this.nuevaDireccion.set(false);
    this.direccionEditando.set(direccion.idDireccionCliente);
    this.latitudMapa.set(direccion.latitud);
    this.longitudMapa.set(direccion.longitud);
    this.ubicacionElegida.set(direccion.latitud !== null && direccion.longitud !== null);
    this.formDireccion.reset({
      direccion: direccion.direccion,
      referencia: direccion.referencia ?? '',
      distrito: direccion.distrito ?? '',
      esPrincipal: direccion.esPrincipal,
    });
  }

  protected agregarDireccion(): void {
    this.direccionEditando.set(null);
    this.nuevaDireccion.set(true);
    this.latitudMapa.set(null);
    this.longitudMapa.set(null);
    this.ubicacionElegida.set(false);
    this.formDireccion.reset({ direccion: '', referencia: '', distrito: '', esPrincipal: this.direcciones().length === 0 });
  }

  protected cancelarDireccion(): void {
    this.nuevaDireccion.set(false);
    this.direccionEditando.set(null);
    this.formDireccion.reset();
    this.latitudMapa.set(null);
    this.longitudMapa.set(null);
    this.ubicacionElegida.set(false);
  }

  protected seleccionarUbicacion(coordenadas: { latitud: number; longitud: number }): void {
    this.latitudMapa.set(coordenadas.latitud);
    this.longitudMapa.set(coordenadas.longitud);
    this.ubicacionElegida.set(true);
  }

  protected invalidarUbicacion(): void {
    this.latitudMapa.set(null);
    this.longitudMapa.set(null);
    this.ubicacionElegida.set(false);
  }

  protected guardarDireccion(): void {
    if (this.formDireccion.invalid) {
      this.formDireccion.markAllAsTouched();
      this.toast.info('Completa la dirección y el distrito.');
      return;
    }
    if (!this.ubicacionElegida() || this.latitudMapa() === null || this.longitudMapa() === null) {
      this.toast.info('Marca en el mapa el punto exacto de esta dirección.');
      return;
    }
    const v = this.formDireccion.getRawValue();
    const id = this.direccionEditando();
    const anterior = this.direcciones().find((d) => d.idDireccionCliente === id);
    const cambioUbicacion = !!anterior && (
      anterior.direccion !== v.direccion.trim() ||
      (anterior.distrito ?? '') !== v.distrito.trim() ||
      anterior.latitud !== this.latitudMapa() ||
      anterior.longitud !== this.longitudMapa()
    );
    const dto: DireccionRequest = {
      direccion: v.direccion.trim(),
      referencia: v.referencia.trim() || null,
      distrito: v.distrito.trim(),
      latitud: this.latitudMapa(),
      longitud: this.longitudMapa(),
      ubicacionVerificada: cambioUbicacion ? false : (anterior?.ubicacionVerificada ?? false),
      esPrincipal: v.esPrincipal,
    };
    this.guardandoDireccion.set(true);
    const solicitud = id ? this.cuenta.actualizarDireccion(id, dto) : this.cuenta.agregarDireccion(dto);
    solicitud.subscribe({
      next: () => {
        this.guardandoDireccion.set(false);
        this.cancelarDireccion();
        this.recargarPerfil();
        this.toast.exito(id ? 'Dirección actualizada.' : 'Dirección agregada.');
      },
      error: (e) => {
        this.guardandoDireccion.set(false);
        this.toast.error(e, 'No se pudo guardar la dirección');
      },
    });
  }

  protected eliminarDireccion(direccion: Direccion): void {
    if (!window.confirm(`¿Quitar la dirección "${direccion.direccion}" de tu cuenta?`)) return;
    this.cuenta.eliminarDireccion(direccion.idDireccionCliente).subscribe({
      next: () => {
        this.recargarPerfil();
        this.toast.exito('Dirección quitada de tu cuenta.');
      },
      error: (e) => this.toast.error(e, 'No se pudo quitar la dirección'),
    });
  }

  protected cambiarPassword(): void {
    if (this.formPassword.invalid) {
      this.formPassword.markAllAsTouched();
      this.toast.info('La nueva contraseña debe tener entre 8 y 72 caracteres.');
      return;
    }
    const v = this.formPassword.getRawValue();
    if (v.passwordNueva !== v.confirmar) {
      this.toast.info('Las contraseñas nuevas no coinciden.');
      return;
    }
    this.guardandoPassword.set(true);
    this.auth.cambiarPassword({ passwordActual: v.passwordActual, passwordNueva: v.passwordNueva }).subscribe({
      next: () => {
        this.guardandoPassword.set(false);
        this.formPassword.reset();
        this.toast.exito('Contraseña actualizada.');
      },
      error: (e) => {
        this.guardandoPassword.set(false);
        this.toast.error(e, 'No se pudo cambiar la contraseña');
      },
    });
  }

  private recargarPerfil(): void {
    this.cuenta.perfil().subscribe({ next: (perfil) => this.perfil.set(perfil), error: () => undefined });
  }
}
