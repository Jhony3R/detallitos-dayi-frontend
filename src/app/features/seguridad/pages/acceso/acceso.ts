import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { mensajeError } from '../../../../core/api/api-error';
import { AuthService } from '../../../../core/auth/auth.service';
import { ToastService } from '../../../../core/ui/toast.service';
import { FiltroCaracteresDirective } from '../../../../shared/ui/filtro-caracteres.directive';
import { PATRON_NOMBRE_PERSONA, PATRON_TELEFONO, PATRON_USUARIO } from '../../../../shared/validators/validacion-campos';

type Modo = 'login' | 'registro';

/** Pantalla "Acceso al sistema": iniciar sesión (todos) y crear cuenta (clientes, R0.3). */
@Component({
  selector: 'app-acceso',
  imports: [ReactiveFormsModule, RouterLink, FiltroCaracteresDirective],
  templateUrl: './acceso.html',
})
export class Acceso implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);

  protected readonly modo = signal<Modo>('login');
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly verPassword = signal(false);

  protected readonly login = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.maxLength(50)]],
    password: ['', Validators.required],
  });

  protected readonly registro = this.fb.nonNullable.group({
    nombres: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(PATRON_NOMBRE_PERSONA)]],
    apellidoPaterno: ['', [Validators.required, Validators.maxLength(60), Validators.pattern(PATRON_NOMBRE_PERSONA)]],
    apellidoMaterno: ['', [Validators.maxLength(60), Validators.pattern(PATRON_NOMBRE_PERSONA)]],
    telefono: ['', [Validators.required, Validators.pattern(PATRON_TELEFONO)]],
    correo: ['', [Validators.email, Validators.maxLength(120)]],
    username: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(50), Validators.pattern(PATRON_USUARIO)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirmar: ['', Validators.required],
  });

  ngOnInit(): void {
    const q = this.ruta.snapshot.queryParamMap;
    if (q.get('modo') === 'registro') {
      this.modo.set('registro');
    }
    if (q.get('expirada')) {
      this.aviso.set('Tu sesión expiró. Vuelve a iniciar sesión.');
    } else if (q.get('volver') === '/checkout') {
      this.aviso.set('Para confirmar tu pedido necesitas iniciar sesión o crear una cuenta. Tu carrito se conservará.');
    }
  }

  protected cambiarModo(modo: Modo): void {
    this.modo.set(modo);
    this.error.set(null);
  }

  protected ingresar(): void {
    if (this.login.invalid) {
      this.login.markAllAsTouched();
      return;
    }
    const { username, password } = this.login.getRawValue();
    this.enviando.set(true);
    this.error.set(null);
    this.auth.login(username.trim(), password).subscribe({
      next: () => {
        this.toast.exito(`¡Bienvenido${this.auth.nombreCorto() ? `, ${this.auth.nombreCorto()}` : ''}!`);
        this.redirigir();
      },
      error: (e) => {
        this.enviando.set(false);
        this.error.set(
          e?.status === 401 ? 'Usuario o contraseña incorrectos.' : mensajeError(e, 'No se pudo iniciar sesión'),
        );
      },
    });
  }

  protected crearCuenta(): void {
    const v = this.registro.getRawValue();
    if (this.registro.invalid || v.password !== v.confirmar) {
      this.registro.markAllAsTouched();
      if (v.password !== v.confirmar) {
        this.error.set('Las contraseñas no coinciden.');
      }
      return;
    }
    this.enviando.set(true);
    this.error.set(null);
    this.auth
      .registrarCliente({
        username: v.username.trim(),
        password: v.password,
        persona: {
          nombres: v.nombres.trim(),
          apellidoPaterno: v.apellidoPaterno.trim(),
          apellidoMaterno: v.apellidoMaterno.trim() || null,
          telefono: v.telefono.trim(),
          correo: v.correo.trim() || null,
        },
      })
      .subscribe({
        next: () => {
          this.toast.exito('¡Tu cuenta está lista! Bienvenido a Detallitos Dayi.');
          this.redirigir();
        },
        error: (e) => {
          this.enviando.set(false);
          this.error.set(mensajeError(e, 'No se pudo crear la cuenta'));
        },
      });
  }

  protected invalido(grupo: Modo, campo: string): boolean {
    const formulario: FormGroup = grupo === 'login' ? this.login : this.registro;
    const control = formulario.get(campo);
    return !!control && control.invalid && control.touched;
  }

  private redirigir(): void {
    const volver = this.ruta.snapshot.queryParamMap.get('volver');
    const destino =
      volver && (this.auth.esAdmin() ? volver.startsWith('/admin') : !volver.startsWith('/admin'))
        ? volver
        : this.auth.rutaInicio();
    void this.router.navigateByUrl(destino);
  }
}
