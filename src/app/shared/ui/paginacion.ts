import { Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-paginacion',
  template: `
    @if (total() > 0) {
      <nav class="flex flex-wrap items-center justify-between gap-3 border-t border-borde-suave px-4 py-3 text-sm" aria-label="Paginación">
        <span class="text-tenue">Mostrando {{ inicio() + 1 }}–{{ fin() }} de {{ total() }}</span>
        @if (totalPaginas() > 1) {
          <div class="flex gap-2">
            <button type="button" class="btn-secundario btn-sm" [disabled]="paginaActual() === 0" (click)="paginaChange.emit(paginaActual() - 1)">Anterior</button>
            <span class="self-center text-tenue">Página {{ paginaActual() + 1 }} de {{ totalPaginas() }}</span>
            <button type="button" class="btn-secundario btn-sm" [disabled]="paginaActual() + 1 >= totalPaginas()" (click)="paginaChange.emit(paginaActual() + 1)">Siguiente</button>
          </div>
        }
      </nav>
    }
  `,
})
export class Paginacion {
  readonly pagina = input.required<number>();
  readonly total = input.required<number>();
  readonly tamano = input(10);
  readonly paginaChange = output<number>();

  protected readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.total() / this.tamano())));
  protected readonly paginaActual = computed(() => Math.min(Math.max(0, this.pagina()), this.totalPaginas() - 1));
  protected readonly inicio = computed(() => this.paginaActual() * this.tamano());
  protected readonly fin = computed(() => Math.min(this.inicio() + this.tamano(), this.total()));
}

export function elementosPagina<T>(elementos: readonly T[], pagina: number, tamano = 10): T[] {
  const totalPaginas = Math.max(1, Math.ceil(elementos.length / tamano));
  const paginaActual = Math.min(Math.max(0, pagina), totalPaginas - 1);
  const inicio = paginaActual * tamano;
  return elementos.slice(inicio, inicio + tamano);
}
