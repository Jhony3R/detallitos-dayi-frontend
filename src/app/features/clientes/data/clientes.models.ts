import { Persona, PersonaRequest } from '../../../shared/models/comun.models';

export interface Direccion {
  idDireccionCliente: number;
  direccion: string;
  referencia: string | null;
  distrito: string | null;
  latitud: number | null;
  longitud: number | null;
  ubicacionVerificada?: boolean;
  esPrincipal: boolean;
  activo: boolean;
}

export interface DireccionRequest {
  direccion: string;
  referencia: string | null;
  distrito: string;
  ubicacionVerificada?: boolean;
  latitud: number | null;
  longitud: number | null;
  esPrincipal: boolean;
}

export interface Cliente {
  idCliente: number;
  activo: boolean;
  persona: Persona;
  direcciones: Direccion[];
}

export interface ClienteRequest {
  persona: PersonaRequest;
  direcciones: DireccionRequest[];
}
