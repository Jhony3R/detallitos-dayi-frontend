import { Directive, ElementRef, HostListener, Input, inject } from '@angular/core';

type FiltroCaracteres = 'nombre' | 'telefono' | 'documento';

@Directive({
  selector: 'input[filtroCaracteres]',
  standalone: true,
})
export class FiltroCaracteresDirective {
  private readonly input = inject(ElementRef<HTMLInputElement>).nativeElement;

  @Input({ required: true }) filtroCaracteres!: FiltroCaracteres;

  @HostListener('input')
  filtrar(): void {
    const original = this.input.value;
    const cursor = this.input.selectionStart ?? original.length;
    const filtrado = this.aplicarFiltro(original);
    if (filtrado === original) {
      return;
    }

    this.input.value = filtrado;
    this.input.dispatchEvent(new Event('input', { bubbles: true }));
    this.input.setSelectionRange(Math.min(cursor, filtrado.length), Math.min(cursor, filtrado.length));
  }

  private aplicarFiltro(valor: string): string {
    switch (this.filtroCaracteres) {
      case 'nombre':
        return valor.replace(/[^\p{L}\p{M}'’ -]/gu, '').replace(/\s{2,}/g, ' ');
      case 'telefono': {
        const digitos = valor.replace(/\D/g, '').slice(0, 11);
        return `${valor.trimStart().startsWith('+') ? '+' : ''}${digitos}`;
      }
      case 'documento':
        return valor.replace(/[^a-zA-Z0-9-]/g, '').slice(0, 20).toUpperCase();
    }
  }
}
