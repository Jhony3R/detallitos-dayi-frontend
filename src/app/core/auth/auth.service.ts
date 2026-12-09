import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { Persona } from '../../shared/models/comun.models';
import {
  AuthResponse,
  CambiarPasswordRequest,
  ConfirmarRecuperacionPasswordRequest,
  RegistroClienteRequest,
  Sesion,
} from './auth.models';

const CLAVE_SESION = 'dd.sesion';

function leerSesion(): Sesion | null {
  try {
    const crudo = localStorage.getItem(CLAVE_SESION);
    if (!crudo) {
      return null;
    }
    const sesion = JSON.parse(crudo) as Sesion;
    return sesion.venceEn > Date.now() ? sesion : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly sesion = signal<Sesion | null>(leerSesion());

  readonly usuario = computed(() => this.sesion()?.usuario ?? null);
  readonly token = computed(() => this.sesion()?.token ?? null);
  readonly rol = computed(() => this.usuario()?.rol?.nombre ?? null);
  readonly autenticado = computed(() => this.sesion() !== null);
  readonly esAdmin = computed(() => this.rol() === 'ADMIN');
  readonly esCliente = computed(() => this.rol() === 'CLIENTE');
  readonly nombreCorto = computed(() => {
    const u = this.usuario();
    if (!u) {
      return '';
    }
    return u.persona?.nombreCompleto?.split(' ')[0] ?? u.username;
  });

  login(username: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>('/api/auth/login', { username, passwordHash: password })
      .pipe(tap((r) => this.guardar(r)));
  }

  /** R0.3 — PENDIENTE EN BACKEND (ver BACKEND_PENDIENTE.md). */
  registrarCliente(datos: RegistroClienteRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>('/api/auth/registro', datos)
      .pipe(tap((r) => this.guardar(r)));
  }

  cambiarPassword(datos: CambiarPasswordRequest): Observable<void> {
    return this.http.put<void>('/api/auth/password', datos);
  }

  solicitarRecuperacionPassword(correo: string): Observable<void> {
    return this.http.post<void>('/api/auth/recuperar-password', { correo });
  }

  confirmarRecuperacionPassword(datos: ConfirmarRecuperacionPasswordRequest): Observable<void> {
    return this.http.post<void>('/api/auth/recuperar-password/confirmar', datos);
  }

  actualizarPersona(persona: Persona): void {
    this.sesion.update((sesion) => sesion ? { ...sesion, usuario: { ...sesion.usuario, persona } } : sesion);
    try {
      const actual = this.sesion();
      if (actual) localStorage.setItem(CLAVE_SESION, JSON.stringify(actual));
    } catch {
      /* La sesiÃ³n en memoria ya queda actualizada. */
    }
  }

  /** Ruta de inicio según el rol del usuario conectado. */
  rutaInicio(): string {
    return this.esAdmin() ? '/admin/pedidos' : '/catalogo';
  }

  cerrarSesion(redirigir = true): void {
    this.sesion.set(null);
    try {
      localStorage.removeItem(CLAVE_SESION);
    } catch {
      /* almacenamiento no disponible */
    }
    if (redirigir) {
      void this.router.navigateByUrl('/acceso');
    }
  }

  /** Se llama cuando el backend responde 401: el token venció o es inválido. */
  sesionExpirada(): void {
    if (!this.sesion()) {
      return;
    }
    this.cerrarSesion(false);
    void this.router.navigate(['/acceso'], { queryParams: { expirada: 1 } });
  }

  private guardar(r: AuthResponse): void {
    const sesion: Sesion = {
      token: r.accessToken,
      venceEn: Date.now() + r.expiresIn * 1000,
      usuario: r.usuario,
    };
    this.sesion.set(sesion);
    try {
      localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
    } catch {
      /* almacenamiento no disponible: la sesión dura lo que la pestaña */
    }
  }
}
