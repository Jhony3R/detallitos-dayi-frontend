import { Injectable, signal } from '@angular/core';
import { mensajeError } from '../api/api-error';

export type TipoAviso = 'exito' | 'error' | 'info';

export interface Aviso {
  id: number;
  tipo: TipoAviso;
  texto: string;
}

/** Avisos flotantes (toasts) de toda la aplicación. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private siguienteId = 1;
  readonly avisos = signal<Aviso[]>([]);

  exito(texto: string): void {
    this.mostrar('exito', texto);
  }

  info(texto: string): void {
    this.mostrar('info', texto);
  }

  error(err: unknown, porDefecto?: string): void {
    this.mostrar('error', typeof err === 'string' ? err : mensajeError(err, porDefecto), 7000);
  }

  cerrar(id: number): void {
    this.avisos.update((lista) => lista.filter((a) => a.id !== id));
  }

  private mostrar(tipo: TipoAviso, texto: string, duracion = 4000): void {
    const id = this.siguienteId++;
    this.avisos.update((lista) => [...lista, { id, tipo, texto }]);
    setTimeout(() => this.cerrar(id), duracion);
  }
}
