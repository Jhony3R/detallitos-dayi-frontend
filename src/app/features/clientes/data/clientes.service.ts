import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { idDesdeLocation } from '../../../core/api/api-error';
import { Persona, PersonaRequest } from '../../../shared/models/comun.models';
import { Cliente, ClienteRequest } from './clientes.models';

/** Clientes y personas (requiere rol ADMIN). */
@Injectable({ providedIn: 'root' })
export class ClientesService {
  private readonly http = inject(HttpClient);

  listar(): Observable<Cliente[]> {
    return this.http.get<Cliente[]>('/api/cliente');
  }

  obtener(id: number): Observable<Cliente> {
    return this.http.get<Cliente>(`/api/cliente/${id}`);
  }

  /** El backend responde 201 sin cuerpo; el id llega en la cabecera Location. */
  crear(dto: ClienteRequest): Observable<number | null> {
    return this.http
      .post<void>('/api/cliente', dto, { observe: 'response' })
      .pipe(map((r) => idDesdeLocation(r.headers.get('Location'))));
  }

  /**
   * Ojo: el backend reemplaza TODAS las direcciones con las que se envían
   * (ver revisión de lógica, punto 24). Por eso siempre se manda la lista completa.
   */
  actualizar(id: number, dto: ClienteRequest): Observable<Cliente> {
    return this.http.put<Cliente>(`/api/cliente/${id}`, dto);
  }

  crearPersona(dto: PersonaRequest): Observable<number | null> {
    return this.http
      .post<void>('/api/persona', dto, { observe: 'response' })
      .pipe(map((r) => idDesdeLocation(r.headers.get('Location'))));
  }

  personas(): Observable<Persona[]> {
    return this.http.get<Persona[]>('/api/persona');
  }
}
