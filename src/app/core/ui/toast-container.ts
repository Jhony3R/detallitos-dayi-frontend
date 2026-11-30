import { Component, inject } from '@angular/core';
import { ToastService } from './toast.service';
import { ActividadService } from './actividad.service';

@Component({
  selector: 'app-toast-container',
  template: `
    @if (actividad.enCurso()) {
      <div class="fixed inset-x-0 top-0 z-[70] h-1 overflow-hidden bg-primario/20" aria-hidden="true">
        <div class="h-full w-1/3 animate-[progreso_1.2s_ease-in-out_infinite] bg-oro"></div>
      </div>
      <div class="fixed top-3 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-2 rounded-full bg-noche px-4 py-2 text-sm text-white shadow-lg" role="status" aria-live="polite">
        <span class="material-symbols-outlined animate-spin text-base! text-oro">progress_activity</span>
        <span>Procesando solicitud…</span>
      </div>
    }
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
          [attr.role]="aviso.tipo === 'error' ? 'alert' : 'status'"
          [attr.aria-live]="aviso.tipo === 'error' ? 'assertive' : 'polite'"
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
  styles: [`@keyframes progreso { from { transform: translateX(-110%); } to { transform: translateX(330%); } }`],
})
export class ToastContainer {
  protected readonly toast = inject(ToastService);
  protected readonly actividad = inject(ActividadService);
}
