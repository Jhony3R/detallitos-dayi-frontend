import { Component, inject } from '@angular/core';
import { ToastService } from './toast.service';

@Component({
  selector: 'app-toast-container',
  template: `
    <div class="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
      @for (aviso of toast.avisos(); track aviso.id) {
        <div
          class="pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg"
          [class.border-exito]="aviso.tipo === 'exito'"
          [class.bg-exito-suave]="aviso.tipo === 'exito'"
          [class.border-peligro]="aviso.tipo === 'error'"
          [class.bg-peligro-suave]="aviso.tipo === 'error'"
          [class.border-azul]="aviso.tipo === 'info'"
          [class.bg-azul-suave]="aviso.tipo === 'info'"
          role="status"
        >
          <span class="material-symbols-outlined mt-0.5">
            {{ aviso.tipo === 'exito' ? 'check_circle' : aviso.tipo === 'error' ? 'error' : 'info' }}
          </span>
          <p class="flex-1 text-tinta">{{ aviso.texto }}</p>
          <button type="button" class="text-tenue hover:text-tinta" (click)="toast.cerrar(aviso.id)" aria-label="Cerrar aviso">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainer {
  protected readonly toast = inject(ToastService);
}
