import { Injectable, signal } from '@angular/core';

/** Estado compartido para mostrar actividad mientras la API procesa solicitudes. */
@Injectable({ providedIn: 'root' })
export class ActividadService {
  private pendientes = 0;
  private temporizador: ReturnType<typeof setTimeout> | null = null;
  readonly enCurso = signal(false);

  iniciar(): void {
    this.pendientes++;
    if (this.pendientes === 1) {
      this.temporizador = setTimeout(() => {
        if (this.pendientes > 0) this.enCurso.set(true);
      }, 150);
    }
  }

  terminar(): void {
    this.pendientes = Math.max(0, this.pendientes - 1);
    if (this.pendientes === 0) {
      if (this.temporizador) clearTimeout(this.temporizador);
      this.temporizador = null;
      this.enCurso.set(false);
    }
  }
}
