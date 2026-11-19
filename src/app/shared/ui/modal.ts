import { Component, input, output } from '@angular/core';

/**
 * Ventana modal simple. Se muestra mientras el padre la renderiza (@if).
 * Uso: <app-modal titulo="..." (cerrar)="..."> contenido </app-modal>
 */
@Component({
  selector: 'app-modal',
  template: `
    <div class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-noche/50 p-4 sm:items-center" (click)="cerrar.emit()">
      <div
        class="tarjeta my-8 w-full p-6"
        [class.max-w-lg]="ancho() === 'normal'"
        [class.max-w-3xl]="ancho() === 'amplio'"
        role="dialog"
        aria-modal="true"
        (click)="$event.stopPropagation()"
      >
        <div class="mb-5 flex items-start justify-between gap-4">
          <div>
            @if (sobretitulo()) {
              <p class="sobretitulo mb-1">{{ sobretitulo() }}</p>
            }
            <h2 class="text-2xl font-semibold">{{ titulo() }}</h2>
          </div>
          <button type="button" class="text-tenue hover:text-tinta" (click)="cerrar.emit()" aria-label="Cerrar">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>
        <ng-content />
      </div>
    </div>
  `,
})
export class Modal {
  readonly titulo = input.required<string>();
  readonly sobretitulo = input<string>('');
  readonly ancho = input<'normal' | 'amplio'>('normal');
  readonly cerrar = output<void>();
}
