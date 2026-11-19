import { Component, input } from '@angular/core';

/** Mensaje para listas vacías, cargas y errores. */
@Component({
  selector: 'app-estado-vacio',
  template: `
    <div class="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      @if (cargando()) {
        <span class="material-symbols-outlined animate-spin text-3xl! text-primario">progress_activity</span>
        <p class="text-sm text-tenue">Cargando…</p>
      } @else {
        <span class="material-symbols-outlined text-4xl! text-borde">{{ icono() }}</span>
        <p class="font-semibold text-tinta-suave">{{ titulo() }}</p>
        @if (detalle()) {
          <p class="max-w-md text-sm text-tenue">{{ detalle() }}</p>
        }
        <ng-content />
      }
    </div>
  `,
})
export class EstadoVacio {
  readonly cargando = input(false);
  readonly icono = input('inbox');
  readonly titulo = input('Sin resultados');
  readonly detalle = input('');
}
