import { Pipe, PipeTransform } from '@angular/core';

/** Formatea un monto en soles: 1234.5 → "S/ 1,234.50". */
@Pipe({ name: 'soles' })
export class SolesPipe implements PipeTransform {
  transform(valor: number | string | null | undefined): string {
    const n = typeof valor === 'string' ? Number(valor) : valor;
    if (n === null || n === undefined || Number.isNaN(n)) {
      return 'S/ 0.00';
    }
    return (
      'S/ ' +
      n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    );
  }
}
