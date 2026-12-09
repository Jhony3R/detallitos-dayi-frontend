import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface Terminos { version: string; contenido?: string; texto?: string; fechaVigencia: string; }
export interface TerminosRequest { version: string; contenido: string; }
export type TipoReclamo = 'RECLAMO' | 'QUEJA';
export interface ConsultaDniResponse {
  numeroDocumento: string;
  nombres: string;
  apellidos: string;
  fuente: 'BASE_DATOS' | 'FACTILIZA';
}
export interface ReclamoRequest {
  tipo: TipoReclamo;
  nombres: string;
  apellidos: string;
  tipoDocumento: string;
  numeroDocumento: string;
  domicilio: string;
  correo: string;
  detalle: string;
  pedidoConsumidor: string;
  menorEdad: boolean;
  telefono?: string | null;
  bienServicio?: string | null;
  montoReclamado?: number | null;
  idPedido?: number | null;
}
export interface Reclamo {
  idReclamo: number; codigoSeguimiento: string; tipo: TipoReclamo; estado: string; respuesta?: string | null;
  nombreConsumidor: string; documentoConsumidor: string; descripcion: string; fechaRegistro?: string;
}

@Injectable({ providedIn: 'root' })
export class LegalService {
  private readonly http = inject(HttpClient);
  terminosVigentes(): Observable<Terminos> { return this.http.get<Terminos>('/api/terminos/vigentes'); }
  publicarTerminos(dto: TerminosRequest): Observable<Terminos> { return this.http.post<Terminos>('/api/terminos', dto); }
  consultarDni(numeroDni: string): Observable<ConsultaDniResponse> {
    return this.http.post<ConsultaDniResponse>('/api/reclamos/consulta-dni', { numeroDni });
  }
  registrarReclamo(dto: ReclamoRequest): Observable<Reclamo> { return this.http.post<Reclamo>('/api/reclamos', dto); }
  estadoReclamo(codigo: string): Observable<Reclamo> { return this.http.get<Reclamo>(`/api/reclamos/codigo/${encodeURIComponent(codigo)}/estado`); }
  listarReclamos(): Observable<Reclamo[]> { return this.http.get<Reclamo[]>('/api/reclamos'); }
  obtenerReclamo(id: number): Observable<Reclamo> { return this.http.get<Reclamo>(`/api/reclamos/${id}`); }
  responderReclamo(id: number, respuesta: string): Observable<Reclamo> { return this.http.patch<Reclamo>(`/api/reclamos/${id}/respuesta`, { respuesta }); }
}
