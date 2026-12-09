import { Persona, PersonaRequest } from '../../shared/models/comun.models';

export type NombreRol = 'ADMIN' | 'CLIENTE' | string;

export interface Usuario {
  idUsuario: number;
  username: string;
  activo: boolean;
  ultimoAcceso: string | null;
  rol: { idRol: number; nombre: NombreRol };
  persona: Persona | null;
}

/** Respuesta de POST /api/auth/login. */
export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  /** Segundos de vigencia del token. */
  expiresIn: number;
  usuario: Usuario;
}

export interface LoginRequest {
  username: string;
  /** El backend llama así al campo, pero recibe la contraseña en texto plano. */
  passwordHash: string;
}

/**
 * Registro de cliente desde la web (R0.3).
 * PENDIENTE EN BACKEND: POST /api/auth/registro (ver BACKEND_PENDIENTE.md).
 */
export interface RegistroClienteRequest {
  username: string;
  password: string;
  persona: PersonaRequest;
}

export interface CambiarPasswordRequest {
  passwordActual: string;
  passwordNueva: string;
}

export interface ConfirmarRecuperacionPasswordRequest {
  correo: string;
  codigo: string;
  passwordNueva: string;
}

export interface Sesion {
  token: string;
  /** Momento (ms) en que vence el token. */
  venceEn: number;
  usuario: Usuario;
}
